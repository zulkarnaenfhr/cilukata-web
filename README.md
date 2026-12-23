# Cilukata Web

**Situs:** https://cilukata-web.vercel.app (Vercel). Terbit ulang: `npx vercel pull --yes --environment=production`, `npx vercel build --prod`, lalu `npx vercel deploy --prebuilt --prod --yes`.

Versi web (PWA) dari aplikasi belajar Mandarin dan Inggris Cilukata, ditambah bahasa Jepang Dasar sampai N3, ditambah N2 dan N1 beta (hanya di web). Dibuat terpisah dari aplikasi iOS supaya bisa dibuka di iPhone, iPad, Android, dan laptop tanpa akun toko aplikasi.

Status: fase 3 (T29-T31, Video Call) selesai dibangun dan belum diterbitkan: tab Video Call dengan cerita panjang, topik unit, ngobrol bebas berpola (lebih sederhana daripada di iPhone, tanpa AI), dan latihan bercerita bahasa Inggris. Video Call bahasa Jepang (empat topik, furigana, penilaian ucapan ja-JP) juga sudah ada; sisa cek penutur asli. Fase 2 (T19-T28) selesai dibangun: kamus, latihan menulis Hanzi, kartu hafalan, buku kesalahan dan ujian, tes penempatan, ulangan kosakata, dan pengingat; T23-T28 belum diterbitkan. Fase 1 (belajar inti) selesai dibangun dan lulus semua tes otomatis; tinggal diuji di perangkat nyata (lihat panduan di docs/04-uji.md). Isinya: materi dua bahasa, aturan belajar, Mode Anak, peta belajar, panduan unit, semua jenis soal, suara, soal bicara, Profil, cadangan, dan PWA offline; dibangun dengan React + TypeScript. Profil (pengaturan, cadangan) dan PWA (offline, pembaruan, petunjuk pasang iOS) sudah ada.

## Akun (wajib masuk)

Aplikasi hanya terbuka sesudah masuk dengan Google, atau email dan kata sandi (Supabase, proyek yang sama dengan aplikasi iOS; SQL-nya di repo iOS, `supabase/simpan-online.sql`). Alamat proyek dan kunci publik ada di `src/environments/environment.ts`; lingkungan bawaan (tes) memakai `akun: null`.

- Untuk mematikan wajib masuk (mis. server akun bermasalah): `akun: null` di `environment.prod.ts`, lalu terbitkan ulang.
- Google (sudah disetel 23 Des 2026): di Google Cloud Console buat OAuth Client ID jenis "Web application" dengan redirect URI `https://mzmnxqntzgkccxsdgkve.supabase.co/auth/v1/callback`; di Supabase nyalakan Authentication → Providers → Google dengan Client ID dan Secret-nya; di Authentication → URL Configuration isi Site URL `https://cilukata-web.vercel.app` dan tambahkan `https://cilukata-web.vercel.app/**` ke Redirect URLs.
- Yang disimpan online: kemajuan belajar, kartu hafalan, dan latihan menulis. Nama dan pengaturan tidak dikirim.
- Kemajuan web dan iPhone belum digabung: isi akun dari aplikasi iPhone tidak ditimpa, dan web tidak menyimpan online untuk akun itu.
- Daftar dan lupa kata sandi butuh SMTP sendiri dan template email berisi `{{ .Token }}` di Supabase (langkahnya di `docs/simpan-online.md` repo iOS).

## Script
Butuh Node 20.19 atau lebih baru.

```
npm install           # pasang paket (sekali)
npm run dev           # server pengembangan (environment.local.ts), alamat http://localhost:5173
npm test              # semua tes (vitest + Testing Library)
npm run typecheck     # periksa tipe saja
npm run check         # typecheck + tes + periksa materi
npm run build         # bangun ke folder dist/ (environment.prod.ts)
npm run build:dev     # bangun dengan environment.dev.ts
npm run preview       # menjalankan hasil bangun
npm run uji:offline   # uji offline dan pembaruan di Chrome sungguhan (setelah npm run build)
npm run bangun-video  # buat video promosi dan tutorial ke promosi/ (lihat bagian Video; -- promosi atau -- tutorial untuk salah satu)
npm run bangun-ikon   # buat ulang ikon PNG dari public/icons/ikon.svg (Chrome dan sips)
npm run bangun-pinyin # buat ulang tabel pinyin dari repo iOS
npm run bangun-kamus  # buat ulang potongan kamus di public/data/kamus dari repo iOS (Python 3)
npm run bangun-jepang # bangun public/data/course_ja*.json dari konten/jepang/*.txt
npm run bangun-kamus-ja -- <jmdict.json> # bangun public/data/kamus_ja.json dari materi Jepang dan JMdict (tanpa -- <jalur> hanya memeriksa)
npm run bangun-goresan-ja -- <folder kanji KanjiVG> # bangun public/data/goresan_ja.json (kana dan kanji pelajaran; tanpa -- <folder> hanya memeriksa)
npm run salin-materi  # salin ulang materi dari repo iOS (hanya bila materi di iOS berubah)
npm run ekstrak-panggilan # buat ulang data Video Call dari kode Swift repo iOS (macOS, swiftc)
SEMUA_PELAJARAN=1 npx vitest run   # tes yang memainkan seluruh pelajaran (lebih lama)
```

## Video
`npm run bangun-video` (butuh macOS, Google Chrome, swift; tidak mengunduh apa pun) membuat dua berkas di `promosi/` (tidak masuk repositori). Tambah `-- --rekam` untuk merekam ulang situs terbit; tanpa itu rekaman di folder sementara (`VIDEO_TMP`) dipakai lagi.

| Video | Bentuk | Berkas pembuat di `tools/video/` |
|---|---|---|
| `cilukata-promosi.mp4` | lanskap 1920x1080, sekitar 1 menit, bingkai HP/tablet/laptop generik, lagu latar buatan sendiri | `naskah.mjs` (teks dan urutan), `rekam-iklan.mjs`, `iklan.html` (letak), `iklan.mjs`, `musik.mjs` |
| `cilukata-tutorial.mp4` | tegak 1080x1920, sekitar 3,5 menit, 11 langkah bernomor, layar HP dengan sorotan tombol, lagu latar pelan | `naskah.mjs`, `rekam-tutorial.mjs` (alat rekam di `rekam.mjs`), `panggung.html`, `susun.mjs` |

**Video anak (versi 3, bahasa Inggris)**: `node --experimental-websocket tools/video/buat-anak.mjs` membuat `promosi/versi-3/cilukata-kids-promo.mp4` dan `cilukata-kids-tutorial.mp4` (tegak 1080x1920). Berkasnya `naskah-anak.mjs`, `narasi-anak.json`, `rekam-anak.mjs` (merekam situs terbit dengan tampilan bahasa Inggris), `panggung-anak.html`, `gambar-anak.js`, `susun-anak.mjs`, `musik-anak.mjs`, `buat-suara.mjs`, dan `suara-anak.mjs`. Suara narasi dibuat lebih dulu dengan `node tools/video/buat-suara.mjs` (Kokoro yang sudah terpasang di komputer, lihat `docs/08-naskah-anak-inggris.md`); tanpa berkas WAV videonya tanpa narasi.

Keduanya dirakit `rakit.swift`; `intip.swift` mengeluarkan bingkai dari MP4 untuk diperiksa. Klaim di teks video (pasang ke layar utama, offline, Mode Anak, Video Call) harus tetap cocok dengan aplikasi. Saat merekam tutorial, hanya mesin pengenal suara browser yang ditiru (Chrome tanpa tampilan tidak punya mikrofon).

## Struktur
```
src/app/          titik masuk, rute, router, sesi
src/base/         entity, security, helper (constants, message, util), hooks, components (atomic design)
src/service/      aturan tanpa tampilan (*.service.ts)
src/resolver/     pemuat data sebelum halaman tampil (*.resolver.ts)
src/main/         halaman per alur: belajar/{peta, panduan-unit, pelajaran, hasil}, kamus/{cari, kata, huruf}, menulis/{daftar, huruf, latihan}, kartu-hafalan/, buku-kesalahan/, ujian/, tes-penempatan/, ulangan-kosakata/, profil/profil, panggilan/{hub, layar}, error/
src/environments/ pengaturan per lingkungan (local, dev, prod)
src/assets/       gaya global (styles/)
public/           materi (data/) dan efek suara (sounds/)
konten/jepang/    naskah materi bahasa Jepang (format di docs/06-jepang.md)
tests/data/       tes isi materi
```
Penjelasan lengkap, arti tiap tingkat komponen, dan langkah membuat komponen atau halaman baru ada di [docs/techdoc.md](docs/techdoc.md).

## Catatan
- Hal yang dipakai bersama (global) ada di `base`; pemuat data awal di `resolver`; **teks dan label layar hanya di `base/helper/message`** (dipanggil lewat `pesan('kunci')`), jangan menulis teks layar langsung di komponen.
- Tampilan punya dua bahasa: Indonesia (`id.message.ts`, bawaan) dan Inggris (`en.message.ts`, kunci wajib sama). Label dari data materi (nama bagian/unit, petunjuk soal, tokoh dan topik Video Call) diterjemahkan saat tampil lewat `label()` (`label-en.message.ts`). Judul pelajaran dan kartu percakapan Jepang ada di `label-en-jepang.message.ts`, potongan terpisah yang dimuat bersama kursus Jepang. Arti kata, penjelasan (termasuk judul kartu Panduan), dan naskah percakapan tetap Indonesia. Pilihan pemakai disimpan di `localStorage` kunci `cilukata.tampilan.v1` (`{"v":1,"data":{"bahasa":"id"}}`) dan ikut cadangan.
- Komponen mengikuti atomic design: `atoms` -> `molecules` -> `organisms` -> `templates` -> halaman di `src/main`. Impor hanya boleh ke tingkat di bawahnya, tidak boleh terbalik, dan komponen tidak mengimpor dari `src/main`. Aturan ini dijaga tes `src/base/components/arsitektur.spec.ts`.
- Satu komponen = satu folder: `nama.component.tsx`, `nama.component.css`, `nama.component.spec.tsx`, `index.ts`. Satu halaman = satu folder: `nama.page.tsx`, `nama.page.css`, `nama.page.spec.tsx`.
- Hook dan service tidak mengimpor komponen atau halaman. Warna hanya lewat variabel tema (`tema.constants.ts`), tidak ada kode warna di CSS.
- Alias impor: `@app`, `@base`, `@service`, `@resolver`, `@main`, `@assets`, `@tests`, `@env/environment`.
- Semua kode dan tes diberi komentar Indonesia.

## Halaman dan rute
| Rute | Halaman | Berkas |
|---|---|---|
| `/peta` (bawaan) | Peta belajar | `src/main/belajar/peta/peta.page.tsx` |
| `/panduan/:unit` | Panduan unit | `src/main/belajar/panduan-unit/panduan-unit.page.tsx` |
| `/profil` | Profil: bahasa, mode Anak/Dewasa, pengaturan, cadangan, tentang | `src/main/profil/profil/profil.page.tsx` |
| `/pelajaran/:id` | Pelajaran (soal, umpan balik, lalu hasil) | `src/main/belajar/pelajaran/pelajaran.page.tsx`, hasil di `hasil/hasil.page.tsx` |
| `/kamus` | Cari kata (Hanzi, pinyin, Indonesia, Inggris; kursus Inggris dan Jepang punya daftar sendiri) | `src/main/kamus/cari/cari.page.tsx` |
| `/kamus/kata/:kata/:id` | Detail kata | `src/main/kamus/kata/kata.page.tsx` |
| `/kamus/huruf/:ch` | Detail aksara dan urutan goresan | `src/main/kamus/huruf/huruf.page.tsx` |
| `/menulis` | Aksara per unit dan penguasaannya (kursus Mandarin) | `src/main/menulis/daftar/daftar.page.tsx` |
| `/menulis/huruf/:ch` | Latihan satu aksara | `src/main/menulis/huruf/huruf.page.tsx` |
| `/menulis/latihan/:huruf` | Sesi terpandu beberapa aksara | `src/main/menulis/latihan/latihan.page.tsx` |
| `/kartu` | Kartu hafalan | `src/main/kartu-hafalan/kartu/kartu.page.tsx` |
| `/buku` | Buku kesalahan dan latihan | `src/main/buku-kesalahan/buku/buku.page.tsx` |
| `/ujian/:unit` | Ujian akhir unit | `src/main/ujian/ujian/ujian.page.tsx` |
| `/tes-penempatan` | Tes penempatan | `src/main/tes-penempatan/tes/tes.page.tsx` |
| `/ulangan` | Ulangan kosakata | `src/main/ulangan-kosakata/ulangan/ulangan.page.tsx` |
| `/panggilan` | Video Call: pilih teman bicara dan topik | `src/main/panggilan/hub/hub.page.tsx` |
| `/panggilan/:tokoh/:topik` dan `/:babak` | Layar telepon (tanpa kamera) | `src/main/panggilan/layar/layar.page.tsx` |
| alamat lain | Tidak ketemu / galat | `src/main/error/` |

## Dokumen
- [docs/00-ide.md](docs/00-ide.md) ide dan kesepakatan
- [docs/02-kebutuhan.md](docs/02-kebutuhan.md) kebutuhan
- [docs/03-rancangan.md](docs/03-rancangan.md) rancangan dan urutan tugas
- [docs/04-uji.md](docs/04-uji.md) hasil uji tiap tugas
- [docs/06-jepang.md](docs/06-jepang.md) silabus dan format naskah bahasa Jepang
- [docs/techdoc.md](docs/techdoc.md) struktur kode dan cara kerja
