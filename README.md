# FP PPS Repair Management System — v1.1.0

Final Project PPS FR-22.6 Manajemen User (Menghapus User). 
Frontend React, backend Node.js HTTP native, SQLite dan REST API. 
Basis tampilan v1.1.0 dengan responsive web design. 
Bukan layanan resmi ITS dan bukan paket production.

## Menjalankan pada Windows CMD
1. Ekstrak ZIP ke folder latihan baru. Pastikan CMD berada di folder dengan `package.json`.
2. `node -v` (Node.js >=22.13).
3. `npm start` (React lokal sudah tersedia, tidak perlu npm install).
4. Buka http://localhost:3000. Login `admin@example.test` / `Demo12345!` (akun contoh lokal).
5. Port 3000: aplikasi/API; port 3001: Verify User Dependencies Service (proses Node.js terpisah). Biarkan CMD tetap terbuka. Jika port bentrok, hentikan server sebelumnya.

Database `data/rms.sqlite` otomatis diinisialisasi dengan data contoh saat pertama kali dijalankan. Tidak ada database aktual dalam ZIP. Jangan unggah database, cookie, atau password asli ke GitHub.

## Panduan
- [RMS.postman_collection.json](docs/RMS.postman_collection.json): import ke Postman Desktop; urutan 01–16 dari database contoh baru.
- [ENDPOINTS.md](docs/ENDPOINTS.md): kontrak 11 endpoint utama dan diagram orkestrasi.
- [UI-UX.md](docs/UI-UX.md): keterlacakan enam koreksi UI/UX tugas.

## Data awal
| ID | Nama contoh | Role | Keterikatan |
|---|---|---|---|
| ADM-001 | Khoirina Wulan Nurbianti | Administrator | akun login, tidak boleh dihapus sendiri |
| USR-001 | Muhammad Haidar Zamzam Rijaldi | Pelapor | 3 laporan |
| USR-002 | Nurul Fadilah | Admin Sarpras | 0 |
| USR-003 | Rofiq Azhari | Teknisi | 1 penugasan |
| USR-004 | Saad Ahyat Hasan | Pimpinan | 0 |

## Pengujian
`npm test` memakai database temporer dan port bebas, bukan database aplikasi. SQL trigger khusus di database pengujian menyebabkan delete, update dan audit gagal; skenario kegagalan verifikasi diuji dengan menghilangkan tabel assignment sementara pada database uji. Tidak ada API yang dapat mengaktifkan mekanisme tersebut. Hasil 12/12 lulus dengan Node.js 22.16.0. React juga diuji pada Chromium dengan jembatan HTTP ke Node.js asli (login, batal, hapus, audit, penolakan, nonaktif, proteksi akun sendiri, layout 390 px); bukan pengujian jaringan browser langsung. Postman Desktop dan Chrome Windows harus dicoba sendiri untuk bukti tugas.

## Batasan
React 16.0/ReactDOM 16.0.1 disertakan secara lokal untuk latihan offline. SQLite di Node 22 dapat mengeluarkan ExperimentalWarning. Server terikat localhost, session disimpan di memori, autentikasi berbasis role, password di-hash. 
