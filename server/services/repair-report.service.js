const {db}=require('../db');const {ensure}=require('../errors');
function getRepairReportDataByUser(userId){ensure(typeof userId==='string'&&userId.trim(),400,'userId wajib diisi');return db.prepare('SELECT reportId FROM repair_reports WHERE userId=?').all(userId).map(x=>x.reportId);}
module.exports={getRepairReportDataByUser};
