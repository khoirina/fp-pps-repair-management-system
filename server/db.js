const {DatabaseSync}=require('node:sqlite');
const path=require('node:path'); const fs=require('node:fs'); const crypto=require('node:crypto');
const demoAdminPassword =
    process.env.DEMO_ADMIN_PASSWORD || 'Demo12345!';

const demoUserPassword =
    process.env.DEMO_USER_PASSWORD || 'Demo12345!';

if (process.env.HOST === '0.0.0.0') {
    if (!process.env.DEMO_ADMIN_PASSWORD ||
        !process.env.DEMO_USER_PASSWORD ||
        demoAdminPassword.length < 16 ||
        demoUserPassword.length < 16 ||
        demoAdminPassword === demoUserPassword ||
        demoAdminPassword === 'Demo12345!' ||
        demoUserPassword === 'Demo12345!') {
        throw new Error('Konfigurasi password hosting belum aman');
    }
}
const dbPath=process.env.DB_PATH||path.join(__dirname,'../data/rms.sqlite');
fs.mkdirSync(path.dirname(dbPath),{recursive:true});
const db=new DatabaseSync(dbPath);
db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(userId TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE COLLATE NOCASE,role TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('active','inactive')),passwordHash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS assignments(assignmentId TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES users(userId) ON DELETE RESTRICT);
CREATE TABLE IF NOT EXISTS repair_reports(reportId TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES users(userId) ON DELETE RESTRICT);
CREATE TABLE IF NOT EXISTS audit_logs(id INTEGER PRIMARY KEY AUTOINCREMENT,adminId TEXT NOT NULL,targetUserId TEXT NOT NULL,userDetails TEXT NOT NULL,action TEXT NOT NULL,timestamp TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS error_logs(id INTEGER PRIMARY KEY AUTOINCREMENT,errorCode TEXT NOT NULL,errorMessage TEXT NOT NULL,timestamp TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS master_data(id TEXT PRIMARY KEY,type TEXT NOT NULL,name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);`);
function hashPassword(password){const salt=crypto.randomBytes(16).toString('hex');return salt+':'+crypto.scryptSync(password,salt,64).toString('hex');}
function verifyPassword(password,hash){const [salt,key]=hash.split(':');return crypto.timingSafeEqual(Buffer.from(key,'hex'),crypto.scryptSync(password,salt,64));}
function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
function seed(){transaction(()=>{db.exec('DELETE FROM assignments;DELETE FROM repair_reports;DELETE FROM users;DELETE FROM audit_logs;DELETE FROM error_logs;DELETE FROM master_data;');const insert=db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?)');
for(const [id,name,email,role] of [['USR-001','Muhammad Haidar Zamzam Rijaldi','haidar@example.test','Pelapor'],['USR-002','Nurul Fadilah','nurul@example.test','Admin Sarpras'],['USR-003','Rofiq Azhari','rofiq@example.test','Teknisi'],['USR-004','Saad Ahyat Hasan','saad@example.test','Pimpinan'],['ADM-001','Khoirina Wulan Nurbianti','admin@example.test','Administrator']])insert.run(id,name,email,role,'active',hashPassword(role === 'Administrator'
    ? demoAdminPassword
    : demoUserPassword));
for(let i=1;i<=3;i++)db.prepare('INSERT INTO repair_reports VALUES(?,?)').run('RPT-00'+i,'USR-001');db.prepare('INSERT INTO assignments VALUES(?,?)').run('ASN-001','USR-003');
for(const [id,type,name] of [['LOC-001','Lokasi','Gedung A'],['LOC-002','Lokasi','Laboratorium'],['CAT-001','Kategori','Elektronik'],['CAT-002','Kategori','Fasilitas']])db.prepare('INSERT INTO master_data VALUES(?,?,?)').run(id,type,name);
db.prepare("INSERT OR REPLACE INTO settings VALUES('seeded','1')").run();});}
if(!db.prepare("SELECT value FROM settings WHERE key='seeded'").get())seed();
module.exports={db,transaction,seed,hashPassword,verifyPassword};
