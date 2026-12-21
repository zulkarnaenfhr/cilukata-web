# Hasil uji: Cilukata Web

Tiap tugas mencatat perintah dan hasil aslinya.

Catatan: catatan T2 sampai T14 menyebut nama berkas tes lama (`tests/<nama>.test.ts`). Sejak T14b tes ada di sebelah berkas yang dites (`x.service.spec.ts`, `x.page.spec.tsx`); hanya tes isi materi yang tetap di `tests/data/`. Pemetaannya ada di `docs/techdoc.md`.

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

## T14 Suara bawaan, efek wav, tombol putar ulang (K5)
Perintah: `npm run check`, `npm run build`, dan sapuan penuh `SEMUA_PELAJARAN=1 npx vitest run`.
Hasil: 307 tes lulus (23 baru di `tests/suara.test.ts`), 0 gagal; typecheck dan check:data bersih; build sukses (css 19,8 kB, js 63,9 kB; `dist/sounds/` berisi empat wav); sapuan penuh 1.057 pelajaran juga lulus.
Dicakup: pemilihan suara (kode persis didahulukan, "zh_CN" Android, suara Kanton tidak dipakai untuk Mandarin, suara bawaan perangkat didahulukan); daftar suara dimuat belakangan (`voiceschanged`, batas waktu, daftar kosong dianggap "tidak diketahui" sehingga tidak menuduh); bacaan (suara terpilih, bahasa dari Hanzi, kecepatan normal/pelan, bacaan lama dibatalkan, urutan, galat mesin tidak keluar); `unlock()` hanya sekali dan pendengar ketukan pertama dilepas; efek wav (empat berkas, volume, mulai dari awal, mati bila pengaturan/"tidak bisa dengar", penolakan putar otomatis tidak keluar); peringatan di peta dan pelajaran (tanpa suara Mandarin, tanpa mesin suara; toast sekali per kunjungan); soal dengar diganti soal baca lewat `adapted`; urutan efek benar, salah, selesai saat pelajaran.
Tombol putar ulang: kartu materi (contoh Hanzi), kartu soal berisi audio, soal dengar (normal dan "Pelan" bertulisan), panduan unit, dan gelembung percakapan sudah punya tombol/ketukan; dicakup `tests/pelajaran.test.ts` dan `tests/peta.test.ts`.
Belum bisa diuji di sini: bunyi nyata (kualitas suara, `voiceschanged` di browser asli, kunci suara iOS Safari).

## T14b Pindah ke React dan struktur folder baru (K9)
Perintah: `npm run check`, `npm run build`, `SEMUA_PELAJARAN=1 npx vitest run`, dan `npm run dev -- --port 5199` (server dev dibuka lalu dimatikan sendiri untuk memeriksa alias dan lingkungan).
Hasil: 363 tes lulus (307 sebelumnya + tes komponen per tingkat, tes arsitektur, resolver, router), 0 gagal; typecheck dan check:data bersih; build sukses (css 20,1 kB, js 295 kB; React menambah ukuran); sapuan penuh 1.057 pelajaran dan Mode Anak juga lulus (sekitar 45 detik). Tidak ada peringatan `act` di keluaran tes.
Tahap 1 (penataan folder, commit tersendiri): hanya pindah berkas dan ganti impor; 307 tes lama lulus tanpa diubah isinya. Tahap 2 (React): semua layar ditulis ulang, tes layar ditulis ulang dengan Testing Library dengan cakupan yang sama (tiap halaman, tiap jenis soal, menggambar semua 11.122 soal, memainkan pelajaran dari awal sampai hasil lewat DOM).
Tes baru: tiap komponen punya `*.component.spec.tsx`; `src/base/components/arsitektur.spec.ts` menolak impor terbalik antar tingkat atomic design, impor antar komponen sejajar, impor komponen ke `src/main`, dan hook/service yang mengimpor komponen (sudah dicoba dengan pelanggaran buatan: terdeteksi). Tes CSS (`app.component.spec.tsx`, `tema.constants.spec.ts`) membaca semua berkas CSS; semua aturan CSS lama diperiksa masih ada (hanya `.pelajaran-layar` menjadi `.layar.pelajaran-layar` agar menang atas `.layar`).
Perubahan kecil yang disengaja: tombol Esc di kotak tanya hanya menutup kotak itu (tidak ikut menutup panel peta di belakangnya).
Temuan saat uji dev: Vite menolak nama mode `local`, jadi `npm run dev` memakai mode development yang dipetakan ke `environment.local.ts`.
Belum bisa diuji di sini: tampilan di browser sungguhan (daftar periksa di bawah masih berlaku, karena tampilan ditulis ulang).

## T15 Pengenalan ucapan, penilai ucapan, tabel pinyin (K3)
Perintah: `npm run check`, `npm run build`.
Hasil: 436 tes lulus (73 baru), 0 gagal; typecheck dan check:data bersih; build sukses (css 21,4 kB, js 303,6 kB; `pinyin.json` 41 KB dimuat hanya bila perlu).
Dicakup: `RecognitionService` dengan mesin palsu (mencari `SpeechRecognition` lalu `webkitSpeechRecognition`, tanpa mesin = tidak didukung, hasil dan alternatif disusun tanpa kembar, `no-speech`, galat jaringan, izin ditolak menandai "tidak tersedia" sepanjang sesi, `cancel` membuang hasil terlambat); `PinyinTable` dan pemuat (bentuk diperiksa, galat bila rusak, cache); tabel nyata (41 KB, 9.564 aksara, tiap aksara satu bacaan, semua aksara soal bicara Mandarin ada, `李明` jadi `lǐmíng`); `SpeechGrader` (Hanzi ke pinyin tanpa nada, angka, bunyi mirip 0,85, ambang 0,5 untuk kalimat pendek dan 0,6 untuk panjang, kata Inggris dengan singkatan dan angka dieja); layar soal bicara (tombol mik, teks sementara, "Terdengar", lulus/tidak, ulangi, tidak ada suara, galat boleh coba lagi, izin ditolak melewati soal dengan toast dan nilai tidak berkurang, mikrofon dimatikan saat pindah soal, tanpa jalur ketik); Mode Anak tidak pernah menampilkan soal bicara walau browser punya pengenalan; `Session` memuat tabel pinyin hanya bila perlu dan pinyin nama Mandarin memakainya.
Pencocokan Swift: `SpeechGrader.swift` ASLI dijalankan pada 4.386 pasangan [diucapkan, target] (Mandarin dan Inggris; keluarannya di `tests/data/acuan-ucapan.json`). Skor dan keputusan lulus identik pada semua pasangan yang dibandingkan. Sebanyak 82 pasangan (1,9 persen) dilewati karena memuat aksara langka yang bacaan pertamanya di kamus berbeda dari bacaan transformasi Apple; tes membatasi bagian itu di bawah 3 persen.
Perbedaan yang diketahui: iOS menurunkan pinyin dengan transformasi Apple (`mandarinToLatin`), web memakai tabel dari `hanzi.sqlite` (bacaan pertama tiap aksara; dibuat `npm run bangun-pinyin`). Aksara berbunyi ganda hanya dihitung satu bunyi (di iOS juga per aksara, tanpa konteks).
Belum bisa diuji di sini: pengenalan ucapan nyata dan izin mikrofon di browser sungguhan (daftar periksa di bawah, bagian T15).

## T16 Beranda, hasil, Profil, cadangan (K4, K7)
Perintah: `npm run check`, `npm run build`.
Hasil: 514 tes lulus (78 baru dibanding T15), 0 gagal; typecheck dan check:data bersih; build sukses (css 26,1 kB, js 328,5 kB).
Beranda adalah tab Belajar (peta): bilah statistik (cincin target harian, hari beruntun, XP), tombol Main untuk pelajaran sekarang beserta tombol "ke pelajaran saat ini" (kartu lanjut), dan layar hasil pelajaran; ketiganya sudah ada sejak T11-T12 dan kini ditambah navigasi bawah (Belajar, Profil) dan tesnya.
Dicakup:
- Navigasi bawah: dua tautan hash, butir aktif bertanda `aria-current`, pindah Profil ke Belajar dan kembali. Tinggi peta (layar dikurangi navigasi) dan lembar bawah yang menutupi navigasi adalah aturan CSS: belum bisa diuji di jsdom, masuk daftar periksa browser.
- Profil: nama (ubah, kosong tidak mengubah, Esc membatalkan), tingkat menurut jumlah pelajaran (batas sama dengan iOS, diuji untuk kedua bahasa), pilihan bahasa (radio, panah papan ketik), statistik, target harian, mode Anak/Dewasa (belum dipilih dianggap Anak dan diberi tahu; ke Dewasa ditanya dulu; kembali ke Anak tanpa tanya; jumlah pelajaran 580 dan 634 ikut berubah), keterangan privasi suara, nama di pelajaran (Hanzi disaring, maks 6, pratinjau pinyin, contoh kalimat; kursus Inggris hanya keterangan), mode bebas, efek suara, pinyin atau cara baca (tersimpan di `cilukata.progress.v1` sebagai kolom opsional, data lama dianggap menyala), latihan suara (1 jam lalu menyala sendiri, jam menyala ditampilkan; terkunci dengan alasan di Mode Anak, tanpa pengenal ucapan, dan tanpa suara), atur ulang (tanya dulu, nama/bahasa/pengaturan tetap), tentang dan atribusi CC-CEDICT dan Make Me a Hanzi (hanya kursus Mandarin, seperti iOS).
- Cadangan: ekspor berkas `cilukata-cadangan-<tanggal>.json` (isi kemajuan dan penanda), impor dengan pemeriksaan (bukan JSON, JSON lain, versi lebih baru, isi rusak termasuk angka negatif dan tanggal salah, terlalu besar > 2 MB, tidak terbaca) dengan pesan jelas tanpa mengubah kemajuan; berkas benar ditanya dulu (XP, jumlah pelajaran, tanggal), batal tidak mengubah; ekspor lalu impor di sesi lain menghasilkan kemajuan identik; cadangan dari versi lama yang kolomnya kurang dilengkapi nilai bawaan; pilihan Mode Anak/Dewasa sengaja tidak ikut cadangan.
- Penyimpanan: `navigator.storage.persist()` diminta sekali tiap pelajaran selesai (kemajuan pertama yang layak dijaga) dan lewat tombol di Profil; status `persisted()` ditampilkan; ditolak atau tidak didukung tidak melempar galat; peringatan bila ruang penyimpanan penuh.
Temuan saat uji: urutan pemeriksaan format cadangan (format 1,5 dibaca "lebih baru" sebelum diperbaiki); jsdom tidak punya `Blob.text()`, jadi berkas dibaca lewat `FileReader` (sekaligus berjalan di browser lama).
Belum bisa diuji di sini: unduhan berkas dan pemilih berkas di Safari iPhone, `persist()` di browser sungguhan (daftar periksa di bawah).

## T17 PWA: manifest, ikon, offline, pembaruan (K8)
Perintah: `npm run check`, `npm run build`, lalu `npm run uji:offline` (Chrome sungguhan tanpa tampilan).
Hasil: 573 tes lulus (59 baru dibanding T16), 0 gagal; typecheck dan check:data bersih; build sukses (css 26,5 kB, js 333,6 kB, `sw.js` memuat 16 berkas: kerangka, aset, ikon, 4 wav, `course.json`, `course_en.json`, `pinyin.json`, sekitar 4 MB). `npm run uji:offline`: 10 dari 10 pemeriksaan lulus.
Dicakup oleh tes (vitest):
- Service worker (`tests/pwa/sw.spec.ts`, dijalankan dengan `self`, `caches`, dan jaringan tiruan): semua berkas disimpan di cache bernama versi dengan `cache: 'reload'`; satu berkas gagal berarti pemasangan gagal; tidak ada `skipWaiting` otomatis; cache `cilukata-*` lama dibuang tetapi cache milik pihak lain tidak; hanya pesan `LEWATI_TUNGGU` yang mengaktifkan versi baru; berkas tersimpan dijawab dari cache saat jaringan putus (parameter alamat diabaikan); navigasi ke alamat apa pun dijawab `index.html`; bukan GET dan situs lain tidak disentuh; tidak ada di cache diambil dari jaringan atau galat jaringan; aplikasi di subfolder. Uji sabotase: menghapus `ignoreSearch` membuat 1 tes gagal (lalu dikembalikan).
- Plugin dan berkas (`pwa-plugin.spec.ts`, `pwa-berkas.spec.ts`): berkas mana yang disimpan offline, versi dari isi (sama untuk isi sama, berubah bila satu berkas atau nama berubah), `sw.js` hasil; manifest (nama, bahasa id, standalone, alamat relatif, warna sama dengan tema dan meta theme-color, ukuran PNG sama dengan yang tertulis, ikon maskable); `index.html` menautkan manifest, apple-touch-icon, dan meta iOS dengan berkas yang ada; setiap berkas di `public/` sudah diputuskan (disimpan offline atau sengaja tidak) dan semua materi yang dimuat aplikasi (kedua kursus dan tabel pinyin) ada di daftar offline.
- `PwaService` dengan service worker tiruan: tanpa dukungan browser, pemasangan pertama menjadi siap-offline (bukan "versi baru"), kunjungan berikutnya, gagal mendaftar, versi baru menunggu menjadi `pembaruan`, "Perbarui sekarang" mengirim pesan lalu memuat ulang HANYA setelah versi baru mengambil alih (pengambilalihan pertama tidak memuat ulang), pemeriksaan versi baru saat halaman kembali terlihat.
- Petunjuk "Tambah ke Layar Utama": iPhone dan iPad (iPadOS menyamar sebagai Mac) tampil, Android dan Mac tidak, mode aplikasi tidak, ditutup menghilang selamanya, data rusak aman. Layar: kartu "Versi baru tersedia" dan petunjuk di Peta, status offline dan kartu pembaruan di Profil, `buatSesiBrowser().mulaiPwa()` mendaftarkan `sw.js`, server pengembangan tidak (hanya `import.meta.env.PROD`).
Dicakup oleh `npm run uji:offline` (Chrome 1 proses terpisah, server kecil untuk `dist/`): service worker aktif dan 16 berkas tersimpan; manifest terbaca; server DIMATIKAN lalu halaman dibuka ulang: peta dengan ratusan pelajaran (materi dari cache), Profil menyatakan siap tanpa internet, efek suara ada, halaman pelajaran terbuka; `sw.js` versi baru di server: kartu "Versi baru tersedia" muncul, versi lama dan baru berdampingan sampai pelajar menekan tombolnya, sesudahnya hanya cache baru tersisa, halaman dimuat ulang dan kartu hilang.
Ikon: `public/icons/ikon.svg` (panda Xiongxiong di latar ungu tema, isi dalam 80% tengah) diubah menjadi PNG 512, 192, 180 (iOS), dan 32 oleh `npm run bangun-ikon` (Chrome tanpa tampilan dan `sips`, tanpa unduhan); PNG di-commit.
Temuan saat uji: Chrome menolak jendela di bawah sekitar 500 px sehingga ikon 192 tergambar terpotong; kini hanya 512 digambar Chrome dan ukuran lain dikecilkan dengan `sips`.
Belum bisa diuji di sini: Safari iPhone (pemasangan layar utama, batas penyimpanan, perilaku service worker iOS) dan Firefox (daftar periksa di bawah).

## T18 Poles tata letak dan aksesibilitas, panduan uji perangkat nyata (K9)
Tata letak dilihat langsung di Chrome sungguhan (tangkapan layar dari hasil build, lebar 360, 820, dan 1280 px; Peta baru dan Peta dengan kemajuan, panel pelajaran, dan Profil utuh):
- 360 px: satu kolom, tidak ada gulir ke samping, kartu pelajaran, panel "Mulai" (muncul dari bawah), tombol "Main", dan navigasi bawah tidak saling menimpa; Profil berurutan (profil, bahasa, statistik, target, cadangan, pengaturan, latihan suara, tentang).
- 820 px (tablet berdiri): isi di tengah (maks 700 px), panel pelajaran tetap dari bawah.
- 1280 px: Peta dua kolom (daftar di kiri, rincian pelajaran di kanan) dan Profil dua kolom (profil, statistik, cadangan di kiri; pengaturan di kanan).
- Temuan: tidak ada tumpang tindih atau teks terpotong; tidak ada yang perlu diubah. Satu hal yang tampak di tangkapan layar penuh Profil (navigasi bawah muncul di tengah halaman) hanya karena alat memotret halaman utuh dengan bilah yang menempel di layar; di layar biasa bilah ada di dasar.
- Tes baru `src/app/aksesibilitas.spec.tsx` (4 tes): tiap halaman memiliki satu `h1` dan satu `main`, tanpa loncatan tingkat judul, semua tombol, tautan, saklar, dan radio bernama, semua isian berlabel, id unik, tanpa `tabindex` positif; kartu peta bernama lengkap dengan statusnya; navigasi bawah bernama "Menu utama" dengan satu `aria-current`; `index.html` berbahasa `id`, zoom tidak dikunci.
- Kontras warna, sasaran ketuk 44 px, fokus terlihat, dan gerak berkurang sudah dijaga tes CSS sejak T10 dan T16.

### Gerbang fase 1
Perintah dan hasil asli dicatat di bagian "Hasil gerbang fase 1" di bawah.

## Panduan uji di perangkat nyata (fase 1)
Tujuan: hal yang tidak bisa dibuktikan tes otomatis (suara asli, mikrofon, sentuhan, Safari, pembaca layar). Siapkan alamat dari `npm run build` lalu `npm run preview` (komputer) atau tempat uji sementara di hosting (untuk iPhone dan Android; mikrofon, suara, dan pemasangan butuh https). Daftar periksa tiap area ada di bagian bernama T10 sampai T17 di atas; berikut urutan ringkas yang cukup untuk satu putaran:
1. **Komputer, Chrome**: buka, pilih Mode Dewasa di Profil, selesaikan satu pelajaran Bagian 1 sampai layar hasil; buka Profil, ubah nama menjadi nama Mandarin, buat cadangan, atur ulang kemajuan, pulihkan dari cadangan.
2. **Komputer, Safari dan Firefox**: pelajaran yang sama; catat bila suara Mandarin tidak ada (Profil menjelaskan cara memasang suara) dan bila soal bicara tidak tersedia (seharusnya hilang dengan sopan, bukan galat).
3. **iPhone Safari (ukuran 360 sampai 430 px)**: Mode Anak; suara terdengar saat tombol suara diketuk (iPhone butuh ketukan pertama); putar telepon ke samping (landscape) lalu kembali; keyboard layar tidak menutup tombol "Periksa"; pasang ke Layar Utama lalu buka dari sana.
4. **Android Chrome**: soal bicara dengan mikrofon (izin mikrofon diminta sekali; tolak izin, aplikasi tetap bisa lanjut); pemasangan lewat menu "Pasang aplikasi".
5. **Tanpa internet**: lihat daftar periksa T17.
6. **Pembaca layar (VoiceOver di iPhone atau Mac)**: buka Peta, geser antar kartu (setiap kartu menyebut judul dan statusnya), buka satu pelajaran, jawab soal pilihan (opsi dibaca sebagai pilihan, hasil benar atau salah dibacakan), pindah ke Profil lewat navigasi bawah (judul halaman dibacakan).
7. **Layar lebar dan zoom**: jendela 1280 px (dua kolom), zoom browser 200 persen (tidak ada yang terpotong atau menumpuk).
Catat untuk tiap kegagalan: perangkat, browser dan versi, langkah, hasil yang terlihat.

## Daftar periksa browser nyata (T10-T14)
Buka `npm run build` lalu `npm run preview` (alamat `http://localhost:4173`), atau pakai alamat preview yang sedang jalan. Periksa di Chrome desktop, Safari iPhone, dan Chrome Android.
1. Tampilan (T10): lebar 360 px nyaman tanpa gulir samping; layar >= 900 px peta dua kolom; sasaran ketuk tidak terlalu kecil; fokus papan ketik terlihat; Tab/Enter/Esc jalan; pengaturan "kurangi gerakan" dihormati.
2. Peta (T11): bilah statistik, kartu bagian/unit, spanduk unit menempel saat gulir; ketuk pelajaran membuka panel (lembar bawah di layar sempit, kolom kanan di layar lebar); pelajaran terkunci menawarkan "Lompat ke sini"; tombol Panduan; ganti bahasa Mandarin/Inggris.
3. Pelajaran (T12-T13): kartu materi terbaca; pilihan, dengar, susun, pasangkan, percakapan bisa dimainkan dengan jari; panel benar/salah dan hasil muncul; tombol x menanyakan "Keluar dulu?".
4. Suara (T14), ketuk tombol speaker tiap kali:
   - Soal dengar: bunyi otomatis sekitar 0,4 detik setelah soal muncul; tombol besar membaca ulang; tombol "Pelan" jelas lebih lambat.
   - Kartu materi, kartu soal, panduan unit, dan gelembung percakapan: tombol/ketukan membaca Hanzi (kursus Mandarin) atau kalimat (kursus Inggris).
   - Suara Mandarin terdengar Mandarin (bukan Kanton) dan suara Inggris terdengar Inggris.
   - iPhone Safari: muat ulang halaman, JANGAN mengetuk apa pun lalu masuk ke soal dengar lewat alamat; bunyi otomatis boleh belum keluar, tetapi sesudah ketukan pertama bacaan otomatis jalan. Tombol putar ulang selalu bunyi.
   - Efek: ada bunyi benar, salah, cocok (pasangkan), dan selesai; bunyi tidak terpotong dan tidak hilang di ketukan pertama.
   - Perangkat tanpa suara Mandarin (mis. Chrome Linux tanpa paket suara): tampil peringatan di peta dan toast sekali di pelajaran; soal dengar berubah menjadi "Apa arti kalimat ini?".
   - Mode senyap perangkat/volume nol: aplikasi tidak error.
5. Catat browser dan versi untuk tiap hal yang gagal.

## Daftar periksa browser nyata (T15, Mode Dewasa)
1. Chrome desktop atau Android (alamat HTTPS atau localhost): pilih Mode Dewasa di Profil, buka pelajaran yang punya soal bicara (mis. pelajaran awal Bagian 1). Ketuk tombol mikrofon, izinkan, ucapkan kalimat; teks sementara muncul, lalu "Terdengar: ..." dengan tanda lulus bila benar.
2. Ucapkan kalimat yang salah: tidak lulus, tombol berubah menjadi "Ulangi"; Periksa menghasilkan salah dan soal diulang.
3. Diam saja: muncul "Belum ada suara yang tertangkap".
4. Tolak izin mikrofon: soal dilewati dengan pemberitahuan dan nilai tidak berkurang; soal bicara berikutnya tidak muncul lagi di sesi itu.
5. Safari iPhone dan Firefox: bila browser tidak punya pengenalan ucapan, tidak ada soal bicara sama sekali.
6. Mode Anak: tidak pernah ada soal bicara maupun permintaan mikrofon.
7. Catat browser dan versi untuk tiap hal yang gagal.

## Daftar periksa browser nyata (T16)
1. Navigasi bawah selalu terlihat di Peta dan Profil, tidak menutupi tombol Main; di layar pendek isi Profil bisa digulir sampai tombol Atur ulang.
2. Profil: ubah nama, ganti bahasa, ganti mode (Dewasa meminta konfirmasi); nyalakan dan matikan tiap saklar lalu muat ulang halaman, pengaturan tetap.
3. Nama Mandarin: ketik pinyin atau Hanzi dengan papan ketik ponsel; hanya Hanzi yang masuk; pelajaran memakai nama baru.
4. Cadangan: simpan berkas (Chrome/Android: masuk Unduhan; Safari iPhone: berkas terunduh atau terbuka sebagai teks, catat yang terjadi); hapus kemajuan lewat Atur ulang; pulihkan dari berkas; coba berkas foto atau berkas teks sembarang (harus ada pesan galat).
5. Penyimpanan: selesaikan satu pelajaran, buka Profil; catat apakah browser "sudah berjanji menjaga data" (Chrome biasanya ya untuk situs yang sering dipakai, Firefox bertanya, Safari mungkin tidak).
6. Catat browser dan versi untuk tiap hal yang gagal.

## Daftar periksa browser nyata (T17, PWA)
Butuh alamat https (atau `localhost`) dari hasil build: `npm run build` lalu `npm run preview`, atau tempat uji sementara di hosting.
1. Chrome desktop/Android: buka sekali dengan internet, tunggu Profil menyebut "Sudah bisa dipakai tanpa internet"; matikan internet (mode pesawat) lalu buka ulang: peta, pelajaran, dan Profil jalan; suara bawaan perangkat tetap bunyi. Menu Chrome menawarkan "Pasang aplikasi" (ikon panda).
2. Safari iPhone: kartu "Pasang di layar utama" tampil; ikuti petunjuknya (Bagikan, Tambah ke Layar Utama); buka dari layar utama: tanpa bilah alamat, ikon panda, kartu petunjuk tidak muncul lagi; mode pesawat lalu buka ulang: tetap jalan. Catat bila iOS menghapus data setelah beberapa minggu tidak dipakai (cadangan di Profil mengatasinya).
3. Versi baru: terbitkan versi lain (mis. ubah satu teks lalu build ulang di tempat uji), buka aplikasi yang sudah terpasang: kartu "Versi baru tersedia" muncul di Belajar dan Profil; "Perbarui sekarang" memuat ulang dan kemajuan tetap ada.
4. Firefox: buka sekali dengan internet, lalu offline; catat bila meminta izin penyimpanan.
5. Pastikan hosting menyajikan `sw.js` dan `index.html` tanpa cache (lihat `public/_headers` untuk Cloudflare Pages).
6. Catat browser dan versi untuk tiap hal yang gagal.


## Hasil gerbang fase 1 (21 Des 2026)
- `npm run check` (typecheck, vitest, periksa-materi): typecheck bersih; 84 berkas, 577 tes lulus, 0 gagal; `periksa-materi: semua baik`.
- `npm run build`: sukses (js 333,6 kB, css sekitar 26 kB); `sw.js: versi 5ab98f874762, 16 berkas disimpan offline`.
- `SEMUA_PELAJARAN=1 npx vitest run`: 84 berkas, 577 tes lulus, 0 gagal (seluruh pelajaran kedua bahasa dimainkan; jumlah tes sama karena mode ini hanya memperluas isi tes yang sudah ada).
- `npm run uji:offline` (Chrome sungguhan): 10 dari 10 pemeriksaan lulus.
Belum diuji (butuh perangkat nyata): Safari iPhone, VoiceOver, mikrofon dan suara Mandarin di perangkat pelajar, Firefox. Panduan ada di bagian "Panduan uji di perangkat nyata".

## T19 Potongan kamus (K10)
- Perintah: `npm run bangun-kamus` (Python bawaan, membaca `hanzi.sqlite` dan `kamus_anak.json` repo iOS tanpa mengubahnya). Hasil: 451 berkas, sekitar 56 MB di `public/data/kamus/`, asal dicatat di `ASAL.json`.
- Tes: `tests/data/kamus.spec.ts` (jumlah 125.264 kata, 9.574 huruf, 2.165 kalimat; batas ukuran; indeks menunjuk kata yang benar; tanda Mode Anak sama dengan `kamus_anak.json`), `pinyin-cari.util.spec.ts`, `kamus.model.spec.ts`.
- Ukuran `dist/` dengan kamus sekitar 62 MB. Batas unggah Vercel Hobby yang dipakai sebagai acuan: 100 MB (tidak diverifikasi ulang ke dokumentasi Vercel).

## T20 Pemuat kamus, cache, dan layar cari (K10)
- `resolver/kamus.resolver.ts` (potongan diambil saat dipakai, `?v=versi`), `service/hanzi-db.service.ts` (port `HanziDB.swift`), service worker menyimpan potongan yang pernah dibuka di cache `kamus-cilukata` (tidak ikut pra-simpan).
- Layar: `/kamus` (cari Hanzi/pinyin/Indonesia/Inggris; kursus Inggris memakai kosakata materi), `/kamus/kata/:kata/:id`, tab Kamus. Mode Anak memakai daftar aman.
- Perkiraan unduhan satu pencarian (diukur di tes, sebelum kompresi): 0,5 sampai 2,6 MB, lalu tersimpan.
- Belum dibawa dari iOS: tulisan tangan, pembaca teks, riwayat, simpan ke kartu hafalan (T23), tombol "unduh seluruh kamus".
- `npm run check`: 650 tes lulus.

## T21 Detail aksara dan urutan goresan (K10)
- `/kamus/huruf/:ch`: animasi SVG dari data Make Me a Hanzi (`AnimasiGoresan`), pinyin, arti, radikal, komponen, asal-usul, dan kata yang memuatnya.
- Tes: `animasi-goresan.component.spec.tsx` (urutan goresan dan putar ulang), `huruf.page.spec.tsx`, `goresan.util.spec.ts`.

## T22 Latihan menulis Hanzi (K10)
- `/menulis` (aksara per unit, lanjutkan, latih dari Hanzi ketikan), `/menulis/huruf/:ch` (Lihat, Jiplak, Dari ingatan), `/menulis/latihan/:huruf` (sesi terpandu). Tab Menulis hanya di kursus Mandarin.
- Penilaian goresan adalah port `StrokeMatcher` iOS dengan angka yang sama (tidak disederhanakan). Catatan latihan di `cilukata.library.v1`, ikut berkas cadangan, tidak dihapus oleh "Atur ulang kemajuan" (sama dengan iOS).
- Tes: `stroke-matcher`, `library-store`, `writing-curriculum`, `papan-tulis`, dan tiga halaman menulis. jsdom tidak menghitung ukuran, jadi goresan tes memakai kotak tiruan 1024 px; rasa menggores dengan jari perlu diuji di perangkat nyata.

## Hasil setelah kelompok E (T19-T22, 21 Des 2026)
- `npm run check`: typecheck bersih, 111 berkas, 681 tes lulus, 0 gagal; `periksa-materi: semua baik`.
- `SEMUA_PELAJARAN=1 npx vitest run`: 111 berkas, 681 tes lulus, 0 gagal.
- `npm run build`: sukses (js 374 kB, css 36 kB, 16 berkas pra-simpan). `dist/` 61 MB, 55 MB di antaranya kamus.
- `npm run uji:offline` (Chrome sungguhan): 14 dari 14 lulus, termasuk kamus: potongan tidak ikut pra-simpan, yang pernah dibuka tetap tampil tanpa server, dan tidak terbuang saat versi berganti.
- Dilihat di Chrome headless 360 px: cari "xuesheng", detail kata, animasi goresan, tab Menulis, dan menjiplak 人 dengan sentuhan tiruan sampai "Tepat semua."; tanpa galat konsol dan tanpa gulir samping.
Belum diuji di perangkat nyata: menggores dengan jari di iPhone/Android (periksa halaman tidak ikut bergulir), suara aksara, dan pemakaian kuota saat mencari.


## T23-T28 Kelompok F: fase 2 selesai (K10, 21 Des 2026)
Aturan jadwal kartu, buku kesalahan, pemanasan, ujian, tes penempatan, dan ulangan kosakata dicocokkan dengan keluaran program Swift yang memakai berkas iOS asli (`tests/data/acuan-fase2.json`). Cara kerja ada di `techdoc.md` bagian Fase 2.
- T23 kartu hafalan, T24 buku kesalahan, pemanasan, ujian, T25 tes penempatan, T26 ulangan kosakata, T27 pengingat, T28 tes menyeluruh (cadangan bolak-balik, "Atur ulang", data fase 1 tetap terbaca, aksesibilitas halaman baru).
- `SEMUA_PELAJARAN=1 npx vitest run` dan `npm run check` pada salinan bersih kode yang di-commit: 128 berkas, 754 tes lulus, 0 gagal; `periksa-materi: semua baik`.
- Di folder kerja: 753 lulus, 1 gagal (`pwa-berkas.spec.ts`) karena `public/licenses/` yang belum di-commit dan bukan bagian kelompok ini belum diputuskan disimpan offline atau tidak.
- `npm run build` sukses (js 405 kB, css 40 kB, 16 berkas pra-simpan). `npm run uji:offline`: 14 dari 14 lulus.
- Chrome headless 360 x 740 pada hasil bangun: peta, buku kesalahan, ujian, tes penempatan, ulangan, kartu, pengingat, dan pemanasan tampil; tanpa gulir samping dan tanpa galat konsol.
- Temuan yang diperbaiki: pesan singkat "tidak bisa dengar/bicara" menyebut "sampai halaman ini ditutup", padahal berlaku 1 jam.

### Daftar periksa browser nyata (fase 2)
1. Pengingat: di Profil nyalakan, izinkan notifikasi, pilih jam 2 menit lagi, biarkan tab terbuka di belakang; notifikasi harus muncul (Chrome desktop dan Android; di iPhone hanya bila dipasang di layar utama).
2. Kartu hafalan dan ulangan kosakata: tombol suara berbunyi.
3. Ekspor cadangan, "Atur ulang kemajuan", lalu pulihkan: buku kesalahan, nilai ujian, dan kartu kembali.

## T29-T31 Fase 3: Video Call (21 Des 2026)
- T29: data diekstrak dari kode Swift (`npm run ekstrak-panggilan`); mesin web cocok dengan keluaran iOS pada 564 jalannya naskah (dibandingkan lewat hash), baris cerita panjang, penilaian jawaban, obrolan bebas, pinyin ketikan, dan latihan bercerita.
- T30: tab Video Call dan layar telepon. T31: offline, fokus, dokumentasi.
- `npm run check`: typecheck bersih, 137 berkas, 817 tes lulus, 0 gagal; `periksa-materi: semua baik`.
- `SEMUA_PELAJARAN=1 npx vitest run`: 137 berkas, 817 tes lulus, 0 gagal.
- `npm run build` sukses (js 446 kB, css 48 kB, 20 berkas pra-simpan). `npm run uji:offline`: 16 dari 16 lulus, termasuk membuka Video Call dan memulai panggilan tanpa server.
- Data tambahan yang pra-simpan: `panggilan.json` 90 kB (28 kB gzip) dan `cerita_vc.json` 42 kB (12 kB gzip).
- Chrome headless pada hasil bangun, 320 dan 360 x 740: hub, dering, dan giliran bicara tanpa gulir samping, tanpa sasaran sentuh di bawah 44 px, tanpa galat.
- Ditemukan dan diperbaiki saat uji: contoh jawaban giliran lama tetap terbuka bila suara selesai seketika; fokus hilang saat panggilan tersambung.

Belum diuji: perangkat nyata, suara tokoh yang benar-benar terdengar, mikrofon nyata, VoiceOver/TalkBack, dan Safari.

### Daftar periksa browser nyata (fase 3)
1. iPhone Safari: buka Video Call, telepon satu topik; suara tokoh harus terdengar sejak kalimat pertama, mulut bergerak, lalu giliran pindah sesudah suara selesai.
2. Mode Dewasa di Chrome Android dan Safari: jawab lewat mikrofon; tolak izin mikrofon dan pastikan bisa mengetik.
3. Mode Anak: tidak ada tombol mikrofon dan tidak ada "Obrolan bebas".
4. Cerita panjang: selesaikan satu babak, "Berhenti dulu", lalu buka lagi dan pilih "Lanjut babak 2".
5. Mode pesawat sesudah aplikasi terpasang: telepon satu cerita.
