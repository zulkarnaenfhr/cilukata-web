# Hasil uji: Cilukata Web

Tiap tugas mencatat perintah dan hasil aslinya.

## T1 Kerangka (K: -)
Perintah: `npm run check` lalu `npm run build`.
Hasil: typecheck bersih; vitest 1 berkas, 3 tes lulus; `check:data` penanda (belum ada materi); build sukses (`dist/index.html` dan satu berkas js).
Catatan: vitest 5 dan jsdom 31 meminta Node 22, sedangkan mesin ini Node 20.20, jadi dipakai vitest 4.1 dan jsdom 27.

## T2 Salin dan periksa materi (K3)
Perintah: `npm run salin-materi`, `npm run check:data`, `npm test`.
Hasil: 10 berkas disalin dari commit 4cfdb87 (bersih di sumber); `check:data`: zh 6 bagian, 74 unit, 634 pelajaran, 6.907 soal; en 6/50/423/4.215; semua baik. Tes 2 berkas, 24 lulus, 0 gagal.
Bukti tambahan: key dari kode JS dibandingkan dengan program Swift (CryptoKit, rumus salinan `contentKey`) untuk semua 11.122 soal: identik. Salinan nyata dibandingkan dengan sumber iOS setelah kolom key dibuang: sama persis. Uji sabotase: satu jenis soal diubah di `course_en.json`, 4 tes gagal seperti seharusnya (lalu dikembalikan).
Catatan: kartu info boleh punya `body` kosong bila ada `examples` (35 kartu di zh); 806 key zh kembar karena soal isi sama (mis. semua kartu info punya key sama), sama seperti di iOS.

## T3 Model dan pemuat materi (K2, K3)
Perintah: `npm test` (lalu `npm run check` di akhir kelompok).
Hasil: 4 berkas tes, 55 tes lulus, 0 gagal. Yang dicakup: muat Mandarin (6/74/634/6.907, key zh) dan Inggris (6/50/423/4.215, tingkat CEFR, key en); id pelajaran unik dan awalan `en-`; cache sekali ambil; berkas gagal tidak masuk cache; bentuk materi salah ditolak; ganti nama (Hanzi, pinyin, kata Andi utuh, pembicara dialog, tanda kutip dan `$` di nama) tanpa mengubah materi asli di cache dan tanpa mengubah key; saringan dijalankan sebelum ganti nama; contoh nama dari tes iOS.
Perbedaan sengaja dari iOS: ganti nama satu kali jalan, jadi "Andi Putra" tidak menjadi "Andi Putra Putra" di baris Hanzi (di iOS terjadi karena penggantian berurutan).

## T4 Penyimpanan berversi (K7)
Perintah: `npm test`.
Hasil: 7 berkas tes, 83 tes lulus (28 baru untuk T4), 0 gagal. Yang dicakup: tulis-baca amplop `{v, data}`; migrasi v1 ke v3 dua langkah dan sebagian; migrasi yang melempar galat dianggap rusak; 13 jenis data rusak (bukan JSON, bukan objek, tanpa `v`, `v` salah, tanpa `data`, isi tak masuk akal, kosong) tiap-tiapnya disalin ke `.rusak` sebelum dipakai dan salinan tetap ada setelah menyimpan; salinan pertama tidak pernah ditimpa, data rusak berikutnya masuk `.terbaru`, isi sama tidak disalin dua kali; data dari versi lebih baru disalin dan tidak dibaca; ruang penuh dan penyimpanan terlarang tidak melempar galat; `localStorage` jsdom antar-instansi; `requestPersistence`.

## Akhir kelompok A (T1-T4)
Perintah: `npm run check` lalu `npm run build`.
Hasil: typecheck bersih; 7 berkas tes, 83 tes lulus, 0 gagal, 0 dilewati; `check:data` semua baik; build sukses.
Belum bisa diuji di sini (tanpa browser): tampilan, suara, pemasangan; layar belum ada. Persistensi `localStorage` di browser sungguhan baru diuji lewat jsdom.

## T5 Penilaian jawaban (K3)
Perintah: `npm test` (berkas `tests/grading.test.ts`).
Hasil: 17 tes lulus. Dicakup: aturan tiap jenis soal; semua 6.907 soal zh dan 4.215 soal en bisa dijawab (benar dinilai benar, opsi salah dinilai salah, susunan terbalik/kosong/tambahan salah, pasangan silang salah); `adapted` untuk dengar mati, bicara mati, dan keduanya (tiap pelajaran tetap bisa dimainkan).
Pencocokan Swift: program Swift kecil (salinan kode `correctAnswerText`, `canBecomeReading`, `adapted`, di luar repo) dijalankan pada materi yang sama; SHA-256 dari seluruh keluaran per soal identik dengan TypeScript. zh: 589 soal dengar diubah jadi baca, 819 dilewati, 529 soal bicara dilewati; en: 326, 403, 320. Uji sabotase: mengubah pemisah " · " membuat 2 tes gagal (lalu dikembalikan).
Catatan: penilaian ucapan memakai penilai palsu di tes; `SpeechGrader` nyata menyusul di T15.

## T6 ProgressStore (K2, K4)
Perintah: `npm test` (berkas `tests/progress-store.test.ts`).
Hasil: 28 tes lulus. Dicakup: penguncian berurutan sepanjang 634 pelajaran Mandarin (tepat satu terbuka tiap saat); mode bebas; lompat (20 pelajaran dilewati, tanpa XP, tujuan terbuka, setelahnya terkunci); status kartu; lompat hanya menandai pelajaran yang tampil saat materi disaring; selesai tetap terbuka walau saringan berubah; buku kesalahan (dua benar beruntun keluar, batas 200, yang baru masuk tidak terbuang); simpan dan buka ulang; data rusak disalin lalu mulai kosong; atur ulang menjaga nama dan bahasa; penyimpanan penuh tidak melempar galat; hari beruntun (sekali sehari, putus, pindah zona waktu Makassar/Jakarta/Jayapura, terbang mundur sehari).
Pencocokan Swift: salinan logika hari beruntun `ProgressStore.swift` dijalankan dalam program Swift kecil pada 300 kejadian acak (6 zona waktu, termasuk mundur hari); tiga angka per kejadian (tampil sebelum, streak, tampil sesudah) identik dengan TypeScript (`tests/data/acuan-swift.json`).

## T7 LessonRun (K3, K4)
Perintah: `npm test` (berkas `tests/lesson-run.test.ts`).
Hasil: 21 tes lulus. Dicakup: 20 jawaban salah tetap selesai (40 langkah, ketepatan 0, XP 10); soal salah kembali tepat sekali; aturan XP; simpan sekali; jenis sesi (latihan mengulang, pemanasan dan ujian tidak, hari beruntun); buku kesalahan dari sesi; soal dengar diubah jadi baca; ujian memakai cadangan; semua pelajaran nyata (634 zh dan 423 en) dijalankan dalam 48 skenario masing-masing (3 jenis sesi, 4 kombinasi dengar/bicara mati, 4 pola jawaban termasuk salah semua dan `skip` di tengah sesi): semuanya selesai dengan kemajuan penuh.
Pencocokan Swift: salinan `LessonRun` dan `Exercise.adapted` dijalankan dalam program Swift kecil dengan skenario yang sama; SHA-256 ringkasan tiap skenario (jejak jawaban, langkah, benar/salah, soal terlewat, ketepatan, XP, kemajuan, isi akhir antrean) identik untuk ke-96 kelompok. Uji sabotase: mengubah hitungan `baseCount` pada `skip` membuat 4 tes gagal (lalu dikembalikan).

## T8 ContentFilter dan saringan anak (K6)
Perintah: `npm test` (berkas `tests/content-filter.test.ts`).
Hasil: 19 tes lulus. Angka acuan dari tes iOS: Mandarin 634 -> 580 pelajaran, Inggris 423 -> 364; yang hilang hanya unit tertutup dan 6 pelajaran percakapan terdaftar, urutan, id, dan judul unit tetap; unit HSK 4 (b37-b58) tidak tersaring sama sekali; kata terlarang dan kata yang diizinkan (daftar tes iOS); pemeriksa terpisah yang lebih longgar tidak menemukan teks terlarang di materi anak (dan menemukan lebih dari 20 di materi dewasa); soal yang tersisa tetap bisa dijawab; cadangan saat suara mati tetap tersaring; nama "Bir" tidak menghilangkan materi; urutan, lompat, dan hitungan selesai saat pindah mode Anak dan Dewasa; saringan di bawah 500 md.
Pencocokan Swift: `ContentFilter.swift` dan `Course.swift` ASLI dikompilasi dengan program Swift kecil (hanya `SpeechGrader` dan `LearnerName` diganti kerangka kosong) dan dijalankan pada materi yang sama. Angka identik: zh 6 bagian, 69 unit, 580 pelajaran, 6.316 soal, 96 catatan laporan; en 6 bagian, 44 unit, 364 pelajaran, 3.640 soal, 38 catatan. SHA-256 JSON kursus tersaring (kunci diurutkan) dan SHA-256 seluruh laporan (jenis | tempat | teks) identik untuk kedua bahasa. Uji sabotase: menghapus `.trim()` pada penyaringan baris membuat 1 tes gagal (lalu dikembalikan).
Temuan: dokumen `docs/05-daftar-saring-anak.txt` di repo iOS sudah tertinggal dari kode (zh tertulis 3 unit tertutup dan 94 catatan, kode kini 5 unit dan 96 catatan karena b59/b60), jadi acuan dipakai dari keluaran kode asli.

## T9 Mode Anak (K1, K6)
Perintah: `npm test` (berkas `tests/mode-anak.test.ts`).
Hasil: 12 tes lulus. Dicakup: belum dipilih dibatasi seperti Anak; soal bicara tidak ada di satu pun sesi pelajaran Mode Anak maupun belum dipilih (semua pelajaran kedua bahasa, walau pengenalan ucapan dinyatakan ada), setiap sesi tetap punya soal bernilai; Dewasa menyalakan soal bicara hanya bila browser mendukung; tidak ada jalur PIN; saringan sesuai mode (580 Mandarin dan 364 Inggris untuk Anak dan belum dipilih, 634 untuk Dewasa); mode dan bahasa tersimpan dan terbaca setelah dibuka ulang; empat jenis data mode rusak disalin lalu dianggap belum dipilih; penyimpanan penuh tidak melempar galat.

## Akhir kelompok B (T5-T9)
Perintah: `npm run check` lalu `npm run build`.
Hasil: typecheck bersih; 12 berkas tes, 180 tes lulus, 0 gagal; `check:data` semua baik; build sukses.
Pemeriksaan dengan Swift (program kecil di luar repo, angka disimpan di `tests/data/acuan-swift.json`): penilaian dan `adapted` (semua 11.122 soal), hari beruntun (300 kejadian di 6 zona waktu), `LessonRun` (96 kelompok skenario), dan `ContentFilter` asli (kursus tersaring dan laporan, SHA-256 identik).
Belum bisa diuji di sini: `SpeechGrader` dan pengenalan ucapan nyata (T15), tampilan dan suara (T10-T14).

## T10 Kerangka layar (K9)
Perintah: `npm run check` lalu `npm run build`.
Hasil: 16 berkas tes, 212 tes lulus (32 baru), 0 gagal; build sukses (css 19 kB, js 22 kB). Dicakup: pencocokan rute dan parameter, pemasangan dan pembersihan layar, balapan pindah alamat, layar tak ditemukan dan galat dengan "Coba lagi", fokus pindah ke judul; kontras semua pasangan warna tema (AA); CSS tanpa kode warna sendiri; markdown ringan aman dari tag HTML; semua ikon pelajaran di materi punya padanan; aturan CSS tata letak (700 px, dua kolom 900 px, sasaran ketuk 44 px, fokus terlihat, kurangi gerakan).

## T11 Peta belajar dan panduan unit (K2)
Perintah: `npm run check`.
Hasil: tes baru 20 (peta, panduan, kotak tanya), semuanya lulus. Dicakup: Mode Anak 6 bagian, 69 unit, 580 kartu dan Dewasa 74 unit, 634 kartu; status kartu dan nama untuk pembaca layar; tombol Main; panel mulai (soal, XP, Ulangi); pelajaran terkunci, Esc, fokus kembali; lompat (Batal tidak mengubah, Ya membuka tanpa XP); tombol Panduan hanya di unit yang punya panduan; ganti bahasa (364 kartu Inggris, tingkat CEFR); "Mulai dari bagian ini"; semua selesai; peringatan tak ada suara zh/en; panduan (kartu, contoh, tombol suara, pinyin mati, unit tertutup di Mode Anak); kotak tanya (Esc, fokus berputar).
Temuan saat uji: `aria-pressed="false"` ikut terhapus oleh pembantu `el` (false = hapus atribut); pilihan bahasa kini menulis teks "false".

## T12 Layar soal: kartu materi, pilihan, dengar (K3)
Perintah: `npm run check`.
Hasil: 257 tes lulus (25 baru di `tests/pelajaran.test.ts`), 0 gagal; typecheck dan check:data bersih. Dicakup: pelajaran tak ada/terkunci, tombol tutup dan konfirmasi keluar, kartu materi (markdown, contoh bersuara hanya Hanzi di kursus Mandarin, pinyin mati), pilihan (acak tetap, dua kolom, memilih/memindah, audio opsi, benar/salah/ulang, pesan "Hampir"/"Belum kena", buku kesalahan, kunci sesudah periksa), dengar (tombol suara, baca otomatis 0,4 detik dibatalkan saat pindah, tanpa suara diganti soal baca, catatan bila tak bisa diganti, "Lagi tidak bisa dengar", toast hilang), hasil (XP 15/10/5+5, akurasi, waktu, tersimpan sekali, Lanjut ke peta), dan beberapa pelajaran nyata Mandarin dan Inggris diselesaikan dari awal sampai hasil lewat DOM.
Bug yang ketahuan oleh tes: (1) pesan toast tidak pernah hilang karena pewaktunya ikut dibatalkan saat soal berganti (kini pewaktu sendiri); (2) `hashchange` sisa membuat layar dibuat dua kali (kini diabaikan bila alamat sama); (3) materi buatan tes bocor lewat cache pemuat (tes membersihkannya).

## T13 Layar soal: susun, pasangkan, percakapan, umpan balik (K3)
Perintah: `npm run check`; sapuan penuh: `SEMUA_PELAJARAN=1 npx vitest run tests/soal.test.ts`.
Hasil: 284 tes lulus (26 baru di `tests/soal.test.ts`), 0 gagal. Dicakup: susun (ubin masuk/keluar, hantu di bank, ubin kembar, benar/salah, Hanzi tanpa spasi dan Inggris dengan spasi, jawaban dibacakan setelah 0,55 detik, ulang di akhir), pasangkan (cocok/keliru/kedip 0,5 detik, ganti pilihan, Lanjut hanya setelah semua, dihitung benar tanpa ulangan, kursus Inggris), percakapan (baris bertahap, putar semua, sakelar, kiri/kanan, ganti nama pelajar, satu baris), soal bicara (bacaan, "Lagi tidak bisa bicara"), semua jenis soal di materi punya tampilan, semua 6.907 + 4.215 soal bisa digambar dengan draf awal yang benar, dan pelajaran dimainkan sampai hasil lewat DOM.
Sapuan penuh: seluruh 634 pelajaran Mandarin dan 423 Inggris (Dewasa, soal bicara mati) selesai sampai layar hasil; seluruh 580 pelajaran Mode Anak tanpa suara (soal dengar diganti) juga selesai.
