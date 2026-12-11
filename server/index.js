const http=require('node:http');const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');const {fork}=require('node:child_process');
const {db,verifyPassword,transaction}=require('./db');const {AppError,ensure}=require('./errors');const users=require('./services/user.service');const assignments=require('./services/assignment.service');const reports=require('./services/repair-report.service');const logging=require('./services/logging.service');const removal=require('./services/remove-user.service');
const PORT=Number(process.env.PORT||3000),VERIFY_PORT=Number(process.env.VERIFY_PORT||3001);const internalToken=crypto.randomBytes(32).toString('hex');const verifyBase='http://127.0.0.1:'+VERIFY_PORT;const sessions=new Map();const attempts=new Map();
const client=path.join(__dirname,'../client');const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
function session(req){const id=(req.headers.cookie||'').match(/(?:^|;\s*)rms_session=([a-f0-9]+)/)?.[1];const s=sessions.get(id);if(!s||s.expires<Date.now()){sessions.delete(id);return null;}const user=db.prepare('SELECT userId,name,email,role,status FROM users WHERE userId=?').get(s.userId);return user&&user.status==='active'?user:null;}
function invalidate(id){for(const [token,s] of sessions)if(s.userId===id)sessions.delete(token);}
async function body(req){ensure((req.headers['content-type']||'').startsWith('application/json'),400,'Gunakan Content-Type application/json');let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>500000)throw new AppError(413,'Request terlalu besar');}try{const b=JSON.parse(raw||'{}');ensure(b&&typeof b==='object'&&!Array.isArray(b),400,'Body harus object');return b;}catch{throw new AppError(400,'JSON tidak valid');}}
function staticFile(req,res,p){
 const map={'/':'index.html','/app.js':'app.js','/style.css':'style.css','/vendor/react.js':'vendor/react.js','/vendor/react-dom.js':'vendor/react-dom.js','/favicon.ico':'favicon.ico','/favicon.svg':'favicon.svg'};
 if(!['GET','HEAD'].includes(req.method)||!Object.hasOwn(map,p))return false;
 const f=map[p];const types={'.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon'};
 const data=fs.readFileSync(path.join(client,f));
 res.writeHead(200,{'Content-Type':types[path.extname(f)],'Content-Length':data.length,'X-Content-Type-Options':'nosniff'});
 res.end(req.method==='HEAD'?undefined:data);return true;
}
const server=http.createServer(async(req,res)=>{try{
res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
const url=new URL(req.url,'http://localhost');const p=url.pathname;const m=req.method;const match=(pattern)=>p.match(pattern);let x;
if(staticFile(req,res,p))return;
if(p==='/health'&&m==='GET')return json(res,200,{status:'ok'});
if(!['GET','HEAD'].includes(m)&&req.headers.origin)ensure(req.headers.origin===(process.env.APP_ORIGIN||('http://'+req.headers.host)),403,'Origin tidak diizinkan');
if(p==='/api/v1/auth/login'&&m==='POST'){const b=await body(req);const key=req.socket.remoteAddress;const a=attempts.get(key)||{count:0,until:Date.now()+60000};if(a.until<Date.now()){a.count=0;a.until=Date.now()+60000;}ensure(a.count<12,429,'Terlalu banyak percobaan login');a.count++;attempts.set(key,a);ensure(typeof b.email==='string'&&typeof b.password==='string'&&b.password.length<=128,400,'Email dan password wajib diisi');const row=db.prepare('SELECT * FROM users WHERE email=?').get(b.email);ensure(row&&verifyPassword(b.password,row.passwordHash)&&row.status==='active',401,'Email/password salah atau akun nonaktif');const token=crypto.randomBytes(32).toString('hex');sessions.set(token,{userId:row.userId,expires:Date.now()+8*3600000});attempts.delete(key);res.setHeader('Set-Cookie',`rms_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);return json(res,200,{user:users.getUserDetails(row.userId)});}
if(p==='/api/v1/auth/logout'&&m==='POST'){const id=(req.headers.cookie||'').match(/rms_session=([a-f0-9]+)/)?.[1];sessions.delete(id);res.setHeader('Set-Cookie','rms_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return json(res,200,{message:'Logout berhasil'});}
const user=session(req);const internal=req.headers['x-internal-token']===internalToken;
if(p==='/api/v1/auth/me'&&m==='GET'){ensure(user,401,'Silakan login');return json(res,200,{user});}
ensure(internal||user,401,'Silakan login');ensure(internal||user.role==='Administrator',403,'Hak akses Administrator diperlukan');
const context={adminId:user?.userId||'SYSTEM',verifyBase,internalToken};
if(p==='/api/v1/users'&&m==='GET')return json(res,200,users.getUserList(url.searchParams.get('keyword')||''));
if(p==='/api/v1/users'&&m==='POST')return json(res,201,users.create(await body(req)));
if(p==='/api/v1/users/import'&&m==='POST'){const b=await body(req);ensure(Array.isArray(b.users)&&b.users.length&&b.users.length<=100,400,'Impor 1–100 user');const result=transaction(()=>b.users.map(u=>users.create(u)));return json(res,201,{count:result.length,message:'User berhasil diimpor'});}
if((x=match(/^\/api\/v1\/users\/([^/]+)\/status$/))&&m==='PATCH'){const id=decodeURIComponent(x[1]);const b=await body(req);const result=users.updateUserStatus(id,b.status,context.adminId);if(b.status==='inactive')invalidate(id);return json(res,200,result);}
if((x=match(/^\/api\/v1\/users\/([^/]+)\/reset-password$/))&&m==='POST'){const id=decodeURIComponent(x[1]);const b=await body(req);const result=users.resetPassword(id,b.password);invalidate(id);return json(res,200,result);}
if((x=match(/^\/api\/v1\/users\/([^/]+)\/dependencies$/))&&m==='GET')return json(res,200,await removal.checkDependencies(decodeURIComponent(x[1]),context));
if((x=match(/^\/api\/v1\/users\/([^/]+)$/))){const id=decodeURIComponent(x[1]);if(m==='GET')return json(res,200,users.getUserDetails(id));if(m==='PUT'){const result=users.edit(id,await body(req),context.adminId);if(result.status==='inactive')invalidate(id);return json(res,200,result);}if(m==='DELETE'){const result=await removal.startUserRemoval(id,context);invalidate(id);return json(res,200,{deleteResult:result.deleteResult,message:result.message});}}
if(p==='/api/v1/assignments'&&m==='GET')return json(res,200,assignments.getAssignmentDataByUser(url.searchParams.get('userId')));
if(p==='/api/v1/repair-reports'&&m==='GET')return json(res,200,reports.getRepairReportDataByUser(url.searchParams.get('userId')));
if(p==='/api/v1/audit-logs'&&m==='GET')return json(res,200,logging.listAuditLogs());
if(p==='/api/v1/error-logs'&&m==='GET')return json(res,200,logging.listErrorLogs());
if(p==='/api/v1/audit-logs'&&m==='POST'){ensure(internal,403,'Endpoint pencatatan hanya untuk internal service');return json(res,201,logging.recordAuditLog(await body(req)));}
if(p==='/api/v1/error-logs'&&m==='POST'){ensure(internal,403,'Endpoint pencatatan hanya untuk internal service');return json(res,201,logging.recordSystemErrorLog(await body(req)));}
if(p==='/api/v1/user-removals'&&m==='POST'){const b=await body(req);const result=await removal.startUserRemoval(b.userId,context);invalidate(b.userId);return json(res,200,result);}
if((x=match(/^\/api\/v1\/user-removals\/([^/]+)\/deactivation$/))&&m==='POST'){const id=decodeURIComponent(x[1]);const result=removal.processUserDeactivation(id,context);invalidate(id);return json(res,200,result);}
if(p==='/api/v1/master-data'&&m==='GET'){return json(res,200,db.prepare('SELECT * FROM master_data WHERE type=? ORDER BY name').all(url.searchParams.get('type')||''));}
if(p==='/api/v1/master-data'&&m==='POST'){const b=await body(req);ensure(['Lokasi','Kategori'].includes(b.type)&&typeof b.name==='string'&&b.name.trim(),400,'Nama dan tipe wajib diisi');const id=crypto.randomUUID();db.prepare('INSERT INTO master_data VALUES(?,?,?)').run(id,b.type,b.name.trim());return json(res,201,{message:'Data berhasil ditambah'});}
if((x=match(/^\/api\/v1\/master-data\/([^/]+)$/))&&m==='DELETE'){const id=decodeURIComponent(x[1]);const data=db.prepare('SELECT * FROM master_data WHERE id=?').get(id);ensure(data,404,'Data tidak ditemukan');transaction(()=>{db.prepare('DELETE FROM master_data WHERE id=?').run(id);logging.recordAuditLog({adminId:context.adminId,targetUserId:id,userDetails:data,action:'DELETE_'+data.type.toUpperCase(),timestamp:new Date().toISOString()});});return json(res,200,{message:'Data berhasil dihapus'});}
throw new AppError(404,'Endpoint tidak ditemukan');
}catch(e){if(e.status===500||!e.status)console.error(e.message);if(!res.headersSent)json(res,e.status||500,{statusProses:'failed',message:e.status?e.message:'Terjadi gangguan pada sistem. Silakan coba lagi.',...e.extra});else res.end();}});
const child=fork(path.join(__dirname,'services/verify-user-dependencies.service.js'),[],{env:{...process.env,INTERNAL_TOKEN:internalToken,ENTITY_BASE:'http://127.0.0.1:'+PORT,VERIFY_PORT:String(VERIFY_PORT)},stdio:['inherit','inherit','inherit','ipc']});
child.once('message',msg=>{if(msg==='ready')server.listen(PORT,process.env.HOST||'127.0.0.1',()=>console.log(`Repair Management System: http://localhost:${PORT} | Verify microservice: ${VERIFY_PORT}`));});
child.on('exit',()=>{console.error('Verify microservice berhenti');server.close();process.exit(1);});function stop(){child.kill();server.close(()=>process.exit(0));}process.on('SIGINT',stop);process.on('SIGTERM',stop);
