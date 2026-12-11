## Enam koreksi wajib (penerapan UX Law)

| ID | Jenis error | UX Law | Implementasi v1.1 |
|---|---|---|---|
| A1 | Perception | Jakob’s Law | Notifikasi pembatalan memakai simbol informasi (i) biru, bukan simbol larangan atau tanda error. |
| A2 | Perception | Serial Position Effect; Von Restorff Effect | Dialog gagal berurutan: apa yang gagal, pesan penyebab dari API, panel solusi berkontras jelas, tombol Tutup dan Coba Lagi. |
| B1 | Decision | Jakob’s Law; Von Restorff Effect | Dialog keterikatan menyebut jumlah data terkait dan konsekuensi nonaktif, tombol Batal dan Nonaktifkan; opsi nonaktif membuka form konfirmasi sebelum Simpan. |
| B2 | Decision | Tesler’s Law | Sistem mendeteksi akun yang sedang login; Hapus dinonaktifkan, alasan tampil saat hover/fokus, label Akun Anda tetap terlihat. Backend tetap menolak self-delete. |
| C1 | Execution | Fitts’s Law | Tombol aksi berlabel dan tinggi minimum 44 px, pemisah sebelum Hapus, merah untuk tindakan destruktif. Layar sangat sempit menggunakan jarak sebagai pemisah. |
| C2 | Execution | Fitts’s Law | Opsi status berupa kotak klik penuh dengan radio dan label, tinggi minimum 48 px, ukuran seimbang. Garis pemisah dan jarak untuk Batal dan Simpan. |

## Prinsip tambahan

- Jakob: sidebar, pencarian, ikon familier, navigasi Beranda.
- Hick dan Miller: empat modul inti, pengelompokan nama/email, filter role/status.
- Prägnanz, Occam: antarmuka sederhana, tidak menambahkan informasi yang tidak diperlukan.
- Proximity dan Common Region: kelompok filter, identitas akun, form dan tindakan terkait dalam satu area.
- Similarity: ukuran tombol, warna, bentuk kartu dan ikon konsisten.
- Von Restorff: warna merah khusus tindakan destruktif/error; status tetap memiliki teks dan ikon, bukan warna saja.
- Aesthetic-Usability: latar biru lembut, kartu putih, hierarki tipografi, spacing teratur.
- Peak-End dan feedback UI: hasil proses tetap terbaca dalam notifikasi yang dapat ditutup.
- Doherty: feedback loading/progress langsung, tanpa menambahkan delay artifisial. Tidak mengklaim pengukuran waktu respons 400 ms.
- Accessibility: label input, fokus keyboard, dialog dengan pengurungan fokus dasar, Escape untuk membatalkan dialog (kecuali operasi yang berlangsung), ukuran target, reduced motion. Belum merupakan audit kepatuhan WCAG menyeluruh.

## Rancangan responsif

Desktop: sidebar dan tabel data; <=1000px: daftar akun berbentuk kartu; <=760px: sidebar drawer melalui menu hamburger, form satu kolom. Log dan master data tetap tabel dengan scroll lokal apabila dibutuhkan. Palet terinspirasi screenshot myITS, bukan salinan design system resmi; logo myITS sesuai SVG yang diberikan dan ikon repair terpisah.

