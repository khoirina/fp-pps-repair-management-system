// Microservice: runs in a separate Node.js process, consumes Entity Service REST endpoints.
const http=require('node:http');const {AppError}=require('../errors');
async function verifyUserDependencies(userId,base,token){
 async function get(path){const response=await fetch(base+path,{headers:{'x-internal-token':token},signal:AbortSignal.timeout(3500)});if(!response.ok)throw new Error('Entity Service unavailable');return response.json();}
 try{const q=encodeURIComponent(userId);const [assignmentId,reportId]=await Promise.all([get('/api/v1/assignments?userId='+q),get('/api/v1/repair-reports?userId='+q)]);const jumlahDataTerikat=assignmentId.length+reportId.length;return {userId,assignmentId,reportId,hasDependencies:jumlahDataTerikat>0,jumlahDataTerikat};}catch{throw new AppError(503,'Layanan pemeriksaan keterikatan tidak tersedia');}
}
if(require.main===module){const token=process.env.INTERNAL_TOKEN;http.createServer(async(req,res)=>{res.setHeader('Content-Type','application/json');try{if(req.headers['x-internal-token']!==token)throw new AppError(403,'Forbidden');const m=new URL(req.url,'http://localhost').pathname.match(/^\/api\/v1\/users\/([^/]+)\/dependencies$/);if(req.method!=='GET'||!m)throw new AppError(404,'Not found');res.end(JSON.stringify(await verifyUserDependencies(decodeURIComponent(m[1]),process.env.ENTITY_BASE,token)));}catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({message:e.message}));}}).listen(Number(process.env.VERIFY_PORT),'127.0.0.1',()=>{if(process.send)process.send('ready');});}
module.exports={verifyUserDependencies};
