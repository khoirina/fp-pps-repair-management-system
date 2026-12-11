const {db}=require('../db');const {ensure,AppError}=require('../errors');
function recordAuditLog(data){ensure(data.adminId&&data.targetUserId&&data.userDetails&&data.action&&data.timestamp,400,'Metadata audit tidak lengkap');db.prepare('INSERT INTO audit_logs(adminId,targetUserId,userDetails,action,timestamp) VALUES(?,?,?,?,?)').run(data.adminId,data.targetUserId,JSON.stringify(data.userDetails),data.action,data.timestamp);return {auditLogResult:true};}
function recordSystemErrorLog(data){ensure(data.errorCode&&data.errorMessage&&data.timestamp,400,'Metadata error tidak lengkap');db.prepare('INSERT INTO error_logs(errorCode,errorMessage,timestamp) VALUES(?,?,?)').run(data.errorCode,data.errorMessage,data.timestamp);return {message:'Error berhasil dicatat'};}
function listAuditLogs(){return db.prepare('SELECT * FROM audit_logs ORDER BY id DESC').all().map(x=>({...x,userDetails:JSON.parse(x.userDetails)}));}
function listErrorLogs(){return db.prepare('SELECT * FROM error_logs ORDER BY id DESC').all();}
module.exports={recordAuditLog,recordSystemErrorLog,listAuditLogs,listErrorLogs};
