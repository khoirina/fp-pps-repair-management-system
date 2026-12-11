# Pemetaan Final Endpoint Table (yy(5).pdf halaman 19–20)

Base URL: http://localhost:3000. Prefix semua path `/api/v1`. Login dahulu untuk mendapatkan cookie session administrator. Request JSON (`Content-Type: application/json`). `adminId` diperoleh dari session, bukan input frontend. Timestamp server UTC (ditampilkan Asia/Jakarta). Tidak ada endpoint reset maupun header simulasi. Reset hanya via CMD pada database latihan.

| No | Service / Operation | Method & path | Input | Output sukses | Status |
|---|---|---|---|---|---|
|1|User / Get User List|GET /users|query keyword opsional|array userId,name,status,email,role|200|
|2|User / Get User Details|GET /users/:userId|path userId|userDetails|200,404|
|3|User / Update User Status|PATCH /users/:userId/status|path userId, body status|updateResult,message|200,400,404,409,500|
|4|User / Delete User Data|DELETE /users/:userId|path userId|deleteResult,message|200,404,409,500,503|
|5|Assignment / Get Assignment Data by User|GET /assignments?userId=...|query userId|assignmentId[]|200,400|
|6|Repair Report / Get Repair Report Data by User|GET /repair-reports?userId=...|query userId|reportId[]|200,400|
|7|Logging / Record Audit Log|POST /audit-logs|adminId,targetUserId,userDetails,action,timestamp|auditLogResult|201,400,403,500|
|8|Logging / Record System Error Log|POST /error-logs|errorCode,errorMessage,timestamp|message|201,400,403,500|
|9|Verify User Dependencies / Verify User Dependencies|GET /users/:userId/dependencies|path userId|userId,hasDependencies,jumlahDataTerikat,assignmentId[],reportId[]|200,404,503|
|10|Remove User / Start User Removal|POST /user-removals|body userId|statusProses,message,deactivationRequired,deleteResult|200,400,404,409,500,503|
|11|Remove User / Process User Deactivation|POST /user-removals/:userId/deactivation|path userId|statusProses,message,updateResult|200,400,404,409,500|

401/403 berlaku untuk endpoint terlindungi. Penambahan 409 pada PATCH (proteksi akun sendiri) dan 503 pada DELETE (melalui orkestrasi) adalah keputusan implementasi. Endpoint logging POST hanya untuk internal service token yang dibangkitkan setiap start; task menggunakan fungsi logging langsung sehingga UI/Postman tidak dapat membuat audit palsu. GET audit/error log ditambahkan untuk membaca log. Endpoint tambahan auth, CRUD, impor JSON, reset password, data master bukan bagian dari 11 endpoint spesifikasi.

## Orchestration

```mermaid
flowchart TD
  A[React: klik Konfirmasi Hapus] --> B[Remove User Service: POST user-removals]
  B --> C[User Service: cek user dan proteksi akun]
  C --> D[Verify User Dependencies Service]
  D --> E[Assignment Service + Repair Report Service]
  E --> F{Data terikat?}
  F -- Ya --> G[409: deactivationRequired]
  G --> H{Administrator menyetujui?}
  H -- Tidak --> I[Tidak ada perubahan]
  H -- Ya --> J[Remove User Service: Process User Deactivation]
  J --> K[User Service: UPDATE dalam transaksi]
  K --> L{Update sukses?}
  L -- Ya --> M[200: status inactive]
  L -- Tidak --> N[Rollback, 500]
  F -- Tidak --> O[User Service: simpan snapshot dan DELETE dalam transaksi]
  O --> P{Delete sukses?}
  P -- Tidak --> Q[Rollback, 500]
  P -- Ya --> R[Logging Service: Record Audit Log]
  R --> S{Audit sukses?}
  S -- Ya --> T[200: User berhasil dihapus]
  S -- Tidak --> U[Logging Service: Record System Error Log]
  U --> T
```

Batal pada dialog penghapusan tidak mengirim request mutasi. Gagal verifikasi memberi 503 sebelum delete. FK RESTRICT dan pemeriksaan ulang di transaksi mencegah keterikatan baru dihapus tanpa validasi. Snapshot audit tidak menyimpan password/hash. Audit dan penghapusan tidak satu transaksi karena spesifikasi 6.1 mengharuskan penghapusan tetap sukses jika audit gagal.
