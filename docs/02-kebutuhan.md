# Kebutuhan: Cilukata Web

Aturan belajar mengikuti aplikasi iOS (hanya dibaca, di folder `/Users/zulkarnaenfhr/Belajar/Mandarin`): `docs/techdoc.md`, `docs/lv-fitur.md`, `docs/fb-02-kebutuhan.md`, `docs/02-kebutuhan.md`. Bila web berbeda, tertulis di bagian "Perbedaan".

## Fase 1: kriteria selesai
1. Memilih bahasa (Mandarin atau Inggris) dan Mode Anak; pilihan tersimpan.
2. Peta belajar: bagian, unit, pelajaran; pelajaran terkunci sampai yang sebelumnya selesai; lompat ke pelajaran lewat aturan yang sama dengan iOS.
3. Semua jenis soal pada `course.json` dan `course_en.json` bisa dikerjakan: pilihan ganda, cocokkan, susun kalimat, ketik, dengar, dan lainnya yang ada di data. Soal bicara memakai pengenalan ucapan browser bila ada; bila tidak ada, soal diganti atau dilewati tanpa merugikan skor.
4. Skor: XP, hari beruntun (aturan iOS yang sudah diperbaiki), hasil pelajaran. Hati tidak berkurang (tak terbatas).
5. Suara: suara bawaan perangkat (zh-CN dan en-US); ada tombol putar ulang; pengaturan suara dimatikan.
6. Mode Anak memakai saringan materi yang sama dengan iOS (unit yang ditutup tetap tertutup).
7. Kemajuan disimpan di browser dan tahan ditutup; tombol atur ulang kemajuan.
8. Bisa dipasang ke layar utama dan dibuka tanpa internet setelah muat pertama.
9. Tata letak: nyaman di layar 360 px sampai layar lebar; tidak ada teks terpotong.

## Fase 2: kriteria selesai
Kamus (cari, detail Hanzi, urutan goresan), menulis Hanzi, kartu hafalan, buku kesalahan, latihan ujian, tes penempatan, ulangan kosakata sesuai `lv-fitur.md` dan `fb-02-kebutuhan.md`. Data kamus dimuat hemat (tidak 52 MB sekaligus di jalur pelajaran).

## Perbedaan yang disengaja
- Tanpa akun online dan sinkron.
- Tanpa Video Call (fase 3).
- Pengingat harian hanya bila browser mendukung; bila tidak, tidak ada.
- Suara dan pengenalan ucapan bergantung browser dan perangkat.
- Mode Anak: pengenalan ucapan browser bisa mengirim suara ke server pihak browser; tertulis di keterangan aplikasi.

## Pengujian
Tes otomatis untuk aturan (skor, hari beruntun, penguncian, saringan anak, penilaian jawaban), tes pada data materi, dan uji buka di browser nyata untuk alur pelajaran. Semua tes harus lulus sebelum tugas dianggap selesai.
