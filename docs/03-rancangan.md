# Rancangan: Cilukata Web

Rujukan aturan: `docs/02-kebutuhan.md` (K1-K9 = kriteria fase 1 nomor 1-9, K10 = fase 2). Repo iOS di `/Users/zulkarnaenfhr/Belajar/Mandarin` hanya dibaca.

## 1. Teknologi (sesedikit mungkin)
- **React + TypeScript + Vite** (keputusan owner, bagian 13). Halaman dan komponen berupa fungsi React; state aturan tetap di kelas `ProgressStore`/`ModeStore`/`LessonRun` dan dibaca lewat hook kecil (`useSyncExternalStore`). Router `#/rute` kecil buatan sendiri. Tanpa pustaka UI dan tanpa pengelola state besar.
- **vite-plugin-pwa** (dev-dependency) untuk service worker dan manifest. Alasan: pra-simpan berkas dengan versi dan alur pembaruan sudah teruji; menulis sendiri rawan salah. Tanpa pustaka di sisi pengguna.
- **vitest + jsdom + Testing Library** untuk tes (Testing Library untuk tes layar). Skrip tools memakai Node 20 (`.mjs`); satu skrip Python (`sqlite3` bawaan) hanya untuk memecah kamus.
- Aturan nama: berkas `kebab-case` dengan akhiran jenis (`.model.ts`, `.service.ts`, `.resolver.ts`, `.util.ts`, `.constants.ts`, `.message.ts`, `use-x.hook.ts`, `.component.tsx`, `.page.tsx`); tipe dan komponen `PascalCase`; fungsi `camelCase` memakai nama yang sama dengan Swift (`ProgressStore`, `LessonRun`, `ContentFilter`) supaya mudah dibandingkan. **Semua kode dan tes diberi komentar Indonesia** (per fungsi). Teks layar Indonesia santai dan hanya ditulis di `helper/message`. Kunci simpan `cilukata.<nama>.v<N>`.

## 2. Struktur folder
Mengikuti gaya proyek Angular milik owner (`acco_webview_web`), komponen disusun dengan atomic design.
```
src/app/          App.component, app.routes, router, session.provider, main.tsx
src/base/
  entity/         tipe dan model data (*.model.ts)
  security/       penyimpanan: storage, versioned-store, raw-backup (*.service.ts)
  helper/         constants/ (tema, ikon), message/ (semua teks layar), util/, testing/ (pembantu tes)
  hooks/          use-*.hook.ts
  components/     atoms/ molecules/ organisms/ templates/ (satu folder per komponen: .component.tsx, .css, .spec.tsx, index.ts)
src/service/      aturan tanpa tampilan: progress-store, lesson-run, content-filter, grading, speech, sound-fx, session, ...
src/resolver/     pemuat data sebelum halaman tampil (*.resolver.ts)
src/main/         halaman per alur: belajar/{peta, panduan-unit, pelajaran (+ soal/), hasil}, error/{tidak-ada, galat}
                  (fase 2 menambah: kamus, menulis, kartu-hafalan, buku-kesalahan, ujian, tes-penempatan, ulangan-kosakata)
src/environments/ environment.ts dan .local/.dev/.prod (dipilih lewat mode Vite, alias @env/environment)
src/assets/       styles/ (gaya global); fonts/ icons/ image/ dibuat bila dipakai
public/data/      materi hasil salinan + ASAL.json; public/data/kamus/ potongan kamus (fase 2)
public/sounds/    4 efek wav (tetap di sini: disalin skrip dan dibaca lewat alamat tetap); public/icons/
tests/data/       tes isi materi dan acuan Swift
tools/            salin-materi.mjs, periksa-materi.mjs, bangun-kamus.py
docs/             00-05, techdoc.md, ringkasan/
```
Tes ada di sebelah berkasnya (`x.service.spec.ts`, `x.page.spec.tsx`). Arah impor komponen: atoms tanpa impor komponen; molecules hanya atoms; organisms atoms dan molecules; templates atoms, molecules, organisms; halaman semuanya. Hook dan service tidak mengimpor komponen atau halaman. Aturan ini dijaga tes `src/base/components/arsitektur.spec.ts`. Penjelasan dan langkah membuat komponen atau halaman baru ada di `docs/techdoc.md`.

## 3. Materi dari repo iOS
`tools/salin-materi.mjs` menyalin `course.json`, `course_en.json`, `kamus_anak.json`, `cerita_vc.json` (disiapkan untuk fase 3, belum dipakai), dua daftar saring anak, dan 4 wav. Ia menulis `public/data/ASAL.json`: jalur sumber, commit repo iOS, SHA-256 dan ukuran tiap berkas, tanggal salin. Skrip hanya membaca repo iOS. Materi tidak diedit di sini; perubahan dibuat di iOS lalu disalin ulang.
Skrip yang sama menambahkan `key` tiap soal dengan rumus sama seperti `Exercise.contentKey` (SHA-256 dari tipe, prompt, question, audio, answer, opsi pertama; 8 byte pertama; awalan `zh:`/`en:`), dihitung sebelum nama diganti dan sebelum disaring. `tools/periksa-materi.mjs` (juga dijalankan tes): jumlah (zh: 6 bagian, 74 unit, 634 pelajaran, 6.907 soal; en: 6 bagian, 50 unit), id unik, tiap jenis soal punya kolom wajib, opsi pertama ada, hash cocok dengan `ASAL.json`.
Data dimuat per bahasa (3,6 MB dan 2 MB, sekitar 0,5 MB dan 0,25 MB terkompres), di-cache service worker.

## 4. Kamus 52 MB (fase 2)
`hanzi.sqlite` berisi 125.264 kata, 9.574 huruf (13,7 MB goresan), 2.165 kalimat. `bangun-kamus.py` memecahnya: indeks ringkas (Hanzi, pinyin tanpa nada, arti) menjadi potongan sekitar 100-300 KB per awalan; 1 berkas per rentang huruf untuk detail dan goresan; kalimat satu berkas. Hanya dimuat saat kamus atau menulis dibuka, lalu disimpan di cache saat dipakai (opsi "Unduh kamus untuk offline"). Jalur pelajaran tidak menyentuhnya. Tabel pinyin per huruf (sekitar 100 KB) dibuat dari tabel `chars` untuk penilaian bicara, dipakai sejak fase 1. Mode Anak memakai daftar aman (`kamus_anak.json`, `06-daftar-saring-kamus.txt`).

## 5. Penyimpanan kemajuan
`localStorage`: `cilukata.progress.v1`, `.library.v1`, `.mode.v1`. Bentuk: `{ "v": 1, "data": {...} }`; daftar `migrations[v]` mengubah versi lama ke baru; kolom baru selalu opsional. Data yang gagal dibaca disalin dulu ke `*.rusak` sebelum diganti (seperti `RawBackup`). Meminta `navigator.storage.persist()`. Tombol **ekspor/impor berkas cadangan** (tambahan kecil, untuk menutup risiko data terhapus). Atur ulang menghapus semuanya.

## 6. Suara dan pengenalan ucapan
- `speechSynthesis`: pilih suara `zh-CN`/`en-US`, tunggu `voiceschanged`, mulai dari ketukan pengguna (aturan iOS Safari). Bila tak ada suara zh, tampil peringatan dan soal dengar diubah memakai `adapted` (sama dengan iOS).
- Pengenalan: `SpeechRecognition`/`webkitSpeechRecognition` bila ada. Penilaian memakai port `SpeechGrader` (bunyi pinyin tanpa nada, homofon dihitung benar). Bila tidak ada atau izin ditolak, soal bicara dilewati tanpa merugikan skor.
- **KEPUTUSAN** Mode Anak: soal bicara selalu mati (tanpa PIN), karena suara bisa dikirim ke server pihak browser. Mode Dewasa: menyala dengan keterangan itu.

## 7. Mode Anak
Port `ContentFilter.kids` (daftar pemicu dan `closedUnits` dari `05-daftar-saring-anak.txt`) disaring sebelum nama diganti. Mode belum dipilih diperlakukan sebagai Anak. Tes: tiap jumlah unit/soal tersaring dibandingkan dengan angka di dokumen uji iOS.

## 8. PWA offline
Manifest, ikon, `display: standalone`; pra-simpan kerangka, materi kedua bahasa, wav; kamus lewat cache saat dipakai; kartu "versi baru tersedia" saat berkas berganti. Petunjuk "Tambah ke Layar Utama" untuk iOS Safari.

## 9. Strategi tes
Semua tes otomatis jalan di Node (tanpa unduh browser): `npm test` (vitest + jsdom), `npm run typecheck`, `npm run check:data`, `npm run check` (ketiganya), `npm run build`, `npm run dev`, `npm run preview`. Layar dites sebatas struktur DOM dan alur di jsdom. Tampilan nyata, suara, mikrofon, dan pemasangan diperiksa pengguna/koordinator di browser sungguhan; setiap tugas layar mencatat daftar periksanya di `docs/04-uji.md`.

## 10. Urutan tugas
Perkiraan token kasar per tugas (tanpa uji penguji): fase 1 sekitar 3,9 juta, fase 2 sekitar 2,5 juta, total sekitar 6,4 juta.

| T | Tugas dan hasil yang dites | Fase | K | Token |
|---|---|---|---|---|
| T1 | Kerangka Vite+TS+vitest, skrip npm, folder; tes contoh lulus, build jalan | 1 | - | 100k |
| T2 | `salin-materi` + `periksa-materi` + `ASAL.json` + `key`; jumlah dan hash cocok | 1 | K3 | 200k |
| T3 | Model dan pemuat materi, ganti nama pelajar; tes muat dua bahasa | 1 | K2,K3 | 200k |
| T4 | Penyimpanan berversi, migrasi, cadangan data rusak | 1 | K7 | 150k |
| T5 | Penilaian jawaban semua jenis soal dan `adapted` | 1 | K3 | 250k |
| T6 | `ProgressStore`: XP, hari beruntun, penguncian, lompat | 1 | K2,K4 | 250k |
| T7 | `LessonRun`: alur sesi, ulang soal salah, hasil | 1 | K3,K4 | 250k |
| T8 | Port `ContentFilter` dan tes angka saringan | 1 | K6 | 250k |
| T9 | Mode Anak (soal bicara mati), pilihan bahasa dan mode tersimpan | 1 | K1,K6 | 200k |
| T10 | Kerangka layar: router, tema, tata letak 360 px sampai lebar | 1 | K9 | 200k |
| T11 | Layar Peta belajar dan panduan unit | 1 | K2 | 200k |
| T12 | Layar soal: kartu materi, pilihan, dengar | 1 | K3 | 300k |
| T13 | Layar soal: susun, pasangkan, percakapan, umpan balik | 1 | K3 | 300k |
| T14 | Suara bawaan, efek wav, tombol putar ulang | 1 | K5 | 150k |
| T15 | Pengenalan ucapan, `SpeechGrader`, tabel pinyin, cadangan | 1 | K3 | 300k |
| T16 | Beranda, hasil, profil, atur ulang, ekspor/impor | 1 | K4,K7 | 250k |
| T17 | PWA: manifest, ikon, offline, pembaruan | 1 | K8 | 150k |
| T18 | Poles tata letak, `techdoc.md`, panduan uji browser; **gerbang fase 1** | 1 | K9 | 200k |
| T19 | `bangun-kamus.py` + potongan data + tes indeks | 2 | K10 | 250k |
| T20 | Pemuat kamus, cache, daftar aman anak, layar cari | 2 | K10 | 250k |
| T21 | Detail Hanzi dan urutan goresan | 2 | K10 | 250k |
| T22 | Menulis Hanzi (penilaian goresan) | 2 | K10 | 350k |
| T23 | Kartu hafalan (`LibraryStore`) | 2 | K10 | 200k |
| T24 | Buku kesalahan, pemanasan, ujian akhir unit | 2 | K10 | 400k |
| T25 | Tes penempatan | 2 | K10 | 250k |
| T26 | Ulangan kosakata | 2 | K10 | 250k |
| T27 | Pengingat sebisanya (hanya saat halaman terbuka) | 2 | K10 | 100k |
| T28 | Tes menyeluruh, `techdoc.md` akhir, panduan terbit | 2 | K10 | 150k |

## 11. Hosting dan risiko
- **Saran: Cloudflare Pages** (gratis, repo bisa privat, alamat `*.pages.dev`, HTTPS wajib untuk mikrofon dan PWA). Cadangan: GitHub Pages (gratis untuk repo publik). Tidak ada yang diterbitkan sebelum owner setuju.
- Risiko: suara dan mikrofon beda per browser; potongan kamus salah indeks (dijaga tes data); penyimpanan browser terhapus (ekspor/impor); materi dan data kamus menjadi bisa diunduh siapa pun saat terbit; pengingat tanpa server tidak andal; menulis Hanzi (T22) paling berisiko, bisa disederhanakan.

## 12. Keputusan koordinator (21 Des 2026)
- Tanpa PIN orang tua; soal bicara Mode Anak selalu mati.
- Ekspor/impor cadangan kemajuan tetap dibuat (menutup risiko data browser terhapus).
- Tugas dikerjakan berkelompok (A: T1-T4, B: T5-T9, C: T10-T14, D: T15-T18, lalu fase 2) supaya hemat kuota.
- Pertanyaan soal materi bisa diunduh siapa pun berlaku saat terbit; dibahas dengan owner sebelum menerbitkan.

## 13. Keputusan owner: pindah ke React (21 Des 2026)
Owner memilih React ("Pindah ke React"). Berlaku sejak setelah T14.
- **Tetap:** model (kini `src/base/entity`), service (kini `src/service` dan `src/base/security`), `tools/`, `public/data`, dan semua tes aturan (tidak menyentuh tampilan; hanya jalur impor yang berubah).
- **Diganti:** `src/views`, `src/ui`, `src/app` (router dan titik masuk) ditulis ulang sebagai komponen React + TypeScript dalam struktur folder bagian 2. Tema dan gaya (CSS) dipertahankan (dipecah per komponen).
- **Teknologi:** React dan react-dom, `@vitejs/plugin-react`, `@testing-library/react` (tes layar di jsdom). Router hash kecil sendiri atau pustaka router sangat kecil; tanpa pustaka UI atau pengelola state besar (state dari `ProgressStore`/`LessonRun` dibaca lewat hook kecil).
- **Tugas baru T14b:** pindahkan semua layar T10-T14 (peta, panduan, pelajaran, semua jenis soal, hasil, peringatan suara) ke React; tes layar ditulis ulang; perilaku dan teks layar tidak berubah. Tugas fase 1 berikutnya (T16 Beranda/Profil, T17 PWA) dan fase 2 langsung ditulis dengan React.
- Aturan komentar Indonesia, `npm run check`, dan struktur folder tetap.
