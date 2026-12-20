# Cilukata versi web

## Ide owner
"aku gamau bayar" (akun App Store US$99/tahun) → "apakah bisa gas revamp di web based?" → "hajar saja sampe 80%" (meter mingguan, 21 Des 2026).

## Tujuan
Cilukata bisa dibuka lewat browser di iPhone, iPad, Android, dan laptop tanpa biaya akun toko aplikasi. Aplikasi iOS yang sudah ada tetap dipertahankan (commit 4cfdb87).

## Pengguna
Sama dengan aplikasi iOS: pelajar Mandarin/Inggris, termasuk anak 11-13 tahun (Mode Anak).

## Pendekatan yang disarankan
**PWA** (halaman web yang bisa ditaruh di layar utama dan jalan tanpa internet), hosting statis gratis. Alasan: tanpa server dan tanpa biaya, satu kode untuk semua perangkat, materi (`course.json`, `course_en.json`, cerita Video Call, kamus anak) bisa dipakai apa adanya.
- Kode baru di folder `web/`, terpisah dari `MandarinApp/`.
- Kemajuan disimpan di browser (tanpa akun). Akun online ditunda.
- Suara memakai suara bawaan perangkat (berbeda-beda per HP); jawab dengan suara memakai pengenalan ucapan browser bila ada, bila tidak ada latihan dijawab dengan cara lain.

## Fase
1. **Ringan**: Beranda dan peta belajar, semua jenis soal pelajaran, suara, hari beruntun, XP, kemajuan di browser, Mode Anak, Mandarin dan Inggris, bisa dipasang dan offline.
2. **Menengah**: kamus (data Hanzi besar, 52 MB di iOS), menulis Hanzi, kartu hafalan, buku kesalahan, latihan ujian, tes penempatan, ulangan kosakata, pengingat sebisanya.
3. **Belakangan, bila kuota cukup**: Video Call (mesin percakapan di perangkat), akun online.

## Tidak dibuat
Akun online dan sinkron antar perangkat (fase 1-2), pengingat push yang andal di iPhone, janji "suara diproses di HP saja" untuk Mode Anak.

## Biaya dan akun
Tanpa biaya. Menerbitkan ke internet (hosting, alamat web) hanya setelah owner bilang boleh.

## Risiko
- Suara dan pengenalan ucapan web lebih tidak seragam dibanding iOS.
- Data kamus besar; perlu cara muat yang hemat.
- Kuota: perkiraan 5-8 juta token untuk fase 1-2.
- Penyimpanan browser bisa terhapus bila pengguna membersihkan data situs.

## Kesepakatan
Owner sudah memberi kuota sampai 80% dan meminta jalan ("hajar saja"). Tahap produk dan kebutuhan dilewati karena aturan aplikasinya sudah tertulis di `docs/techdoc.md`, `docs/lv-fitur.md`, dan `docs/fb-*`; web mengikuti aturan yang sama.
