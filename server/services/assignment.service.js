const {db}=require('../db');const {ensure}=require('../errors');
function getAssignmentDataByUser(userId){ensure(typeof userId==='string'&&userId.trim(),400,'userId wajib diisi');return db.prepare('SELECT assignmentId FROM assignments WHERE userId=?').all(userId).map(x=>x.assignmentId);}
module.exports={getAssignmentDataByUser};
