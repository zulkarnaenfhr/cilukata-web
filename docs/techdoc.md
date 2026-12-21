# Techdoc: Cilukata Web

Dokumen teknis untuk developer baru. Rancangan dan alasan ada di `03-rancangan.md`; di sini hanya apa yang sudah ada dan cara memakainya.

## Teknologi
React 19 + TypeScript + Vite. Tes dengan vitest, jsdom, dan Testing Library (jalan di Node, tanpa browser). Tanpa pustaka UI dan tanpa pengelola state besar: state aturan ada di kelas `ProgressStore`/`ModeStore`/`LibraryStore`/`LessonRun` dan dibaca komponen lewat hook kecil (`useSyncExternalStore`). Router `#/rute` kecil buatan sendiri. PWA memakai service worker buatan sendiri (tanpa pustaka tambahan), lihat bagian PWA.
Catatan versi: Node di mesin ini 20.20, jadi dipakai vite 8, vitest 4, jsdom 27, TypeScript 5.9, `@vitejs/plugin-react` 6 (butuh Node 20.19 atau lebih baru).

## Struktur folder
Gaya foldernya mengikuti proyek Angular milik owner (`acco_webview_web`), dengan komponen disusun menurut atomic design.
```
src/
  app/            App.component, app.routes (daftar rute), router, session.provider, pembatas-galat, main.tsx (titik masuk)
  base/           semua yang dipakai bersama (global)
    entity/         tipe dan model data: course.model.ts, app-language.model.ts, app-mode.model.ts, ...
    security/       penyimpanan: storage.service.ts (termasuk persist), versioned-store.service.ts, raw-backup.service.ts
    helper/
      constants/      tema.constants.ts (SATU-SATUNYA tempat warna dan huruf), ikon.constants.ts
      message/        id.message.ts (SEMUA teks layar), peringatan-suara.message.ts
      util/           fungsi kecil: rute, waktu, markdown, teks, css, unit, tingkat, unduh, berkas
      testing/        pembantu tes (sesi palsu, buka alamat, jawab soal); bukan bagian aplikasi
    hooks/          use-*.hook.ts: use-session, use-router, use-langganan, use-pemuat, use-halaman, use-tunda, use-tanya, use-pwa
    components/     atomic design: atoms/ molecules/ organisms/ templates/ (+ arsitektur.spec.ts)
  service/        aturan tanpa tampilan: *.service.ts (progress-store, lesson-run, content-filter, grading, speech, recognition, speech-grader, sound-fx, backup, pwa, petunjuk-pasang, session, ...)
  resolver/       *.resolver.ts: pemuat data sebelum halaman tampil (course, peta, panduan-unit, pelajaran, pinyin, profil, kamus, kata, huruf, menulis, kartu, panggilan, panggilan-data)
  main/           halaman, per alur: belajar/{peta, panduan-unit, pelajaran (+ sesi-soal, soal/), hasil}, kamus/{cari, kata, huruf}, menulis/{daftar, huruf, latihan}, kartu-hafalan/kartu, buku-kesalahan/buku, ujian/ujian, tes-penempatan/tes, ulangan-kosakata/ulangan, profil/profil, panggilan/{hub, layar}, error/{tidak-ada, galat}
  environments/   environment.ts (bawaan) dan environment.{local,dev,prod}.ts
  assets/         styles/app.css (hanya aturan global); tempat fonts/ icons/ image/ dibuat bila dipakai
public/           data/ (materi hasil salinan + ASAL.json + pinyin.json + kamus/ potongan kamus), sounds/ (4 efek wav), icons/ (ikon.svg + PNG), manifest.webmanifest, _headers
tests/data/       tes isi materi, tabel pinyin, dan acuan hasil Swift asli (*.json)
tests/pwa/        tes service worker, plugin PWA, manifest dan ikon
tools/            skrip Node: salin-materi, periksa-materi, kunci-soal, bangun-pinyin, bangun-ikon, pwa-plugin + sw.template.js, uji-offline, ekstrak-panggilan (+ panggilan/ekstrak.swift), bangun-jepang, bangun-kamus-ja (kamus Jepang dari JMdict), bangun-goresan-ja (goresan kana dan kanji dari KanjiVG); bangun-kamus.py (Python)
docs/             dokumen proyek
```
Aturan nama: berkas `kebab-case` dengan akhiran jenis (`x.model.ts`, `x.service.ts`, `x.resolver.ts`, `x.util.ts`, `x.constants.ts`, `x.message.ts`, `use-x.hook.ts`, `x.component.tsx`, `x.page.tsx`). Tes ada di sebelah berkasnya (`x.service.spec.ts`, `x.page.spec.tsx`); hanya tes isi materi yang di `tests/data/`.

Alias impor (tsconfig dan vite.config harus sama): `@app`, `@base`, `@service`, `@resolver`, `@main`, `@assets`, `@tests`, dan `@env/environment` (berkas lingkungan menurut mode Vite).

Aturan arah ketergantungan: halaman memakai komponen, hook, dan service; hook dan service tidak pernah mengimpor komponen atau halaman; komponen tidak mengimpor `src/main`, `src/app`, atau resolver. Teks layar hanya di `helper/message` (dipanggil `pesan('kunci', {param})`); hal global di `base`; pemuat awal di `resolver`.

## Komponen: atomic design
Letaknya `src/base/components/<tingkat>/<nama>/` berisi `nama.component.tsx`, `nama.component.css` (bila bergaya), `nama.component.spec.tsx`, dan `index.ts`. Tiap tingkat punya `index.ts` yang mengekspor semua isinya; halaman mengimpor lewat index tingkatnya (`@base/components/atoms`).

| Tingkat | Arti | Boleh mengimpor | Contoh nyata |
|---|---|---|---|
| atoms | satu elemen dasar, tanpa tahu materi | tidak ada komponen lain | `Tombol`, `Ikon`, `Panda`, `Lencana`, `BatangKemajuan`, `Toast`, `Kartu`, `TeksMarkdown`, `SaklarGeser` |
| molecules | gabungan beberapa atom untuk satu fungsi kecil | atoms | `TombolSuara`, `TombolMik`, `OpsiJawaban`, `KartuPelajaran`, `Sakelar`, `KotakTanya`, `GelembungPercakapan`, `BarisPengaturan`, `GrupPilihan`, `KotakAngka`, `KartuPemberitahuan` |
| organisms | bagian layar yang utuh | atoms, molecules | `DaftarUnit`, `PanelMulai`, `PanelUmpan`, `BilahStatistik`, `KartuSoal`, `BarisContoh`, `NavigasiBawah`, `PemberitahuanAplikasi` |
| templates | kerangka tata letak halaman, tanpa isi | atoms, molecules, organisms | `TataLetakBertab`, `TataLetakIndukRincian` (peta), `TataLetakPelajaran`, `TataLetakSatuKolom` |
| halaman (`src/main`) | menyusun template dengan data nyata | semuanya | `PetaPage`, `ProfilPage`, `PelajaranPage`, `PanduanUnitPage` |

Aturan: tidak ada impor terbalik (atom tidak boleh mengimpor molekul, dst.), tidak ada impor antar komponen sejajar di satu tingkat, dan komponen tidak mengimpor dari `src/main`. Aturan ini dijaga `src/base/components/arsitektur.spec.ts` (membaca berkas dan gagal bila ada pelanggaran). Komponen yang khusus satu halaman dan tidak dipakai ulang boleh tinggal di folder halaman itu (contoh: `pilih-bahasa.component.tsx` di folder peta, komponen soal di `pelajaran/soal/`).
Catatan klasifikasi: `BarisContoh` dan `KartuSoal` organisme (bukan molekul) karena memuat `TombolSuara` yang molekul; `Tombol` tidak punya prop ikon, ikon diberikan sebagai anak (`<Tombol><Ikon .../>Teks</Tombol>`) supaya atom tidak mengimpor atom.

### Membuat komponen baru
1. Tentukan tingkatnya dengan tabel di atas (pakai komponen lain? tingkatnya satu di atas yang tertinggi dipakai).
2. Buat folder `src/base/components/<tingkat>/<nama>/` dengan `<nama>.component.tsx` (komentar Indonesia per fungsi dan prop), `<nama>.component.css` (hanya `var(--nama)` untuk warna), `<nama>.component.spec.tsx`, dan `index.ts` (`export * from './<nama>.component'`).
3. Tambahkan satu baris ke `index.ts` tingkatnya.
4. Teks yang tampil masuk ke `helper/message/id.message.ts`, bukan ditulis di komponen.
5. Jalankan `npm test` (tes arsitektur akan menolak impor yang salah) dan `npm run typecheck`.

### Membuat halaman baru
1. Buat `src/main/<alur>/<nama>/<nama>.page.tsx`, `.page.css`, `.page.spec.tsx`.
2. Bila perlu data awal, buat `src/resolver/<nama>.resolver.ts` dan panggil lewat `usePemuat(() => resolveX(session), [...])`.
3. Di halaman, pakai `useHalaman(judul)` (judul tab dan fokus), `useSession()`, dan `useLangganan(progress)` bila perlu tampilan ikut kemajuan; susun dengan template.
4. Daftarkan rute di `src/app/app.routes.tsx`.
5. Tambahkan teks ke `id.message.ts`, tes lewat `bukaAlamat(sesi, '/rute')` (`main-soal.testing.tsx`), dan perbarui daftar halaman di README.

## Perintah
| Perintah | Fungsi |
|---|---|
| `npm run dev` | server pengembangan (mode development, memakai `environment.local.ts`) |
| `npm test` | semua tes vitest |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check:data` | periksa materi (`tools/periksa-materi.mjs`) |
| `npm run check` | typecheck + tes + periksa materi |
| `npm run build` | typecheck lalu bangun ke `dist/` (`--mode prod`, `environment.prod.ts`) |
| `npm run build:dev` | bangun dengan `environment.dev.ts` |
| `npm run preview` | menjalankan hasil bangun |
| `SEMUA_PELAJARAN=1 npx vitest run` | semua tes, memainkan seluruh pelajaran (lebih lama) |
| `npm run uji:offline` | uji offline dan pembaruan di Chrome sungguhan (setelah `npm run build`) |
| `npm run ekstrak-panggilan` | membuat ulang data Video Call dari kode Swift repo iOS (macOS dengan `swiftc`) |
| `npm run bangun-ikon` | membuat ulang ikon PNG dari `public/icons/ikon.svg` |
| `npm run bangun-pinyin` | membuat ulang `public/data/pinyin.json` dari repo iOS |
| `npm run bangun-kamus` | membuat ulang `public/data/kamus/` dari `hanzi.sqlite` repo iOS (Python 3 tanpa paket) |

## Aturan penulisan
Berkas `kebab-case`, tipe dan komponen `PascalCase`, fungsi `camelCase`. Semua kode dan tes memakai komentar Indonesia per fungsi. Kunci simpan `cilukata.<nama>.v<N>`.

## Materi (T2)
Materi tidak diedit di sini. Ubah di repo iOS (`/Users/zulkarnaenfhr/Belajar/Mandarin`), lalu jalankan `npm run salin-materi` (opsi `--sumber <folder>`). Skrip hanya membaca repo iOS.
- `tools/salin-materi.mjs` menyalin `course.json`, `course_en.json` (ditulis ringkas dan diberi kolom `key` tiap soal), `kamus_anak.json`, `cerita_vc.json` (fase 3), dua daftar saring (`05-`, `06-` di `public/data/`), dan 4 wav (`public/sounds/`). Ia menulis `public/data/ASAL.json`: commit iOS, tanggal, SHA-256 dan ukuran sumber serta salinan, dan penanda bila berkas sumber belum di-commit.
- `tools/kunci-soal.mjs` berisi rumus `key` (sama dengan `Exercise.contentKey`). Sudah dicocokkan dengan kode Swift untuk semua 11.122 soal; 22 contoh disimpan di `tests/data/kunci-swift.json` sebagai bukti.
- `tools/periksa-materi.mjs` (`npm run check:data`, juga dipanggil tes): jumlah (zh 6/74/634/6.907, en 6/50/423/4.215), id unik, kolom wajib tiap jenis soal, opsi pertama ada dan tidak ganda, key benar, hash cocok dengan `ASAL.json`, header wav.
- Tes: `tests/data/materi.spec.ts`.

## Model dan pemuat materi (T3)
- `src/base/entity/app-language.model.ts`: `AppLanguage` (`'mandarin' | 'english'`) dan `languageInfo()` (berkas kursus, awalan key, kode suara, label romanisasi).
- `src/base/entity/course.model.ts`: tipe `Course > CourseSection > CourseUnit > Lesson > Exercise` (mengikuti nama kolom JSON), `allLessons`, `isGraded`, `isRecorded`.
- `src/base/entity/learner-name.model.ts`: `makeLearnerName(nama, hanzi?, pinyinOf?)` dan `applyLearnerName`. Penggantian satu kali jalan lewat satu pola (Hanzi, pinyin, kata "Andi" utuh), jadi nama seperti "Andi Putra" tidak diganti dua kali. Pengubah Hanzi ke pinyin disuntikkan pemanggil; tabel pinyin dibuat di T15.
- `src/resolver/course.resolver.ts`: `loadCourse(bahasa, {learner, filter}, fetcher?)`. Alur: ambil `data/<berkas>.json` (cache per bahasa) lalu periksa bentuk, saring (hook `filter`, diisi `ContentFilter` di T8), lalu ganti nama. Materi asli di cache tidak pernah diubah; ganti nama membuat salinan baru. `key` soal sudah ada di berkas, jadi tidak berubah karena saringan atau nama.
- Tes: `course.resolver.spec.ts`, `learner-name.model.spec.ts` (memakai materi nyata lewat pengambil palsu, tanpa jaringan).

## Penyimpanan berversi (T4)
- `src/base/security/storage.service.ts`: antarmuka `KeyValueStore` (subset `Storage`), `MemoryStorage`, `defaultStorage()` (localStorage bila bisa ditulis, kalau tidak memori), `requestPersistence()` (`navigator.storage.persist()`, tidak pernah melempar galat).
- `src/base/security/raw-backup.service.ts`: `keepRawBackup(kunci, store)`. Salinan pertama `<kunci>.rusak` tidak pernah ditimpa; data rusak berikutnya yang berbeda masuk `<kunci>.rusak.terbaru`; isi yang sama tidak disalin dua kali (sama dengan `RawBackup` iOS).
- `src/base/security/versioned-store.service.ts`: `VersionedStore<T>({key, version, migrations, validate, storage})` dengan `load()`, `save()`, `clear()`. Bentuk simpan `{ "v": N, "data": ... }`; `migrations[n]` mengubah isi versi n ke n+1; `validate` melengkapi kolom baru (yang opsional) dan menolak isi tak masuk akal. `load()` melapor `status`: `kosong`, `ok`, `dimigrasi`, `rusak`, `lebih-baru`. Data rusak atau dari versi lebih baru disalin dulu, lalu pemanggil memakai nilai bawaan. Migrasi tidak menulis ulang sampai `save`. `save()` gagal (ruang penuh) mengembalikan false, tanpa galat.
- Nama kunci lewat `storageKey(nama)` = `cilukata.<nama>.v1`. Akhiran `.v1` adalah generasi amplop (naik hanya bila bentuk `{v, data}` berubah); versi isi ada di dalam amplop.
- Dipakai oleh `ProgressStore` (T6), pilihan mode dan bahasa (T9), `LibraryStore` (fase 2).
- Tes: `versioned-store.service.spec.ts`, `raw-backup.service.spec.ts`, `storage.service.spec.ts` (di sebelah berkasnya).
- Beberapa tab: `loadBerubah()` memberi isi terbaru bila tab lain sudah menulis. `ProgressStore`, `LibraryStore`, dan `ModeStore` punya `segarkan()`; **tiap fungsi yang mengubah data harus memanggilnya di awal**, supaya tidak menimpa tab lain. `Session.segarkan()` dipanggil saat peristiwa `storage` dan `pageshow` (`browser-session.service.ts`); bila mode menjadi dibatasi atau bahasa berganti, `nomorHalaman` naik dan router dibuat ulang.

## Penilaian jawaban (T5)
- `src/service/grading.service.ts`: fungsi murni padanan penilaian di `Course.swift`: `isCorrectChoice` (opsi pertama di data = benar), `isCorrectTiles` (spasi diabaikan, kosong salah), `isMatch`, `correctAnswerText`, `canBecomeReading`, dan `adapted(soal, listeningOff, speakingOff)`.
- `adapted`: soal bicara dilewati (`null`) saat bicara mati; soal dengar diubah menjadi soal pilihan "Apa arti kalimat ini?" bila memenuhi syarat `canBecomeReading`, kalau tidak dilewati. `key` tetap sama.
- Soal bicara dinilai lewat `isCorrectHeard(soal, hasilDengar, penilai)`. Penilai (`SpeechJudge`) disuntikkan; `SpeechGrader` yang sebenarnya dibuat di T15. Jawaban ketik untuk soal bicara (`TypedAnswer` iOS) tidak dibawa: di web soal bicara Mode Anak mati total, tanpa jalur ketik.
- Tes: `grading.service.spec.ts`, pembantu `src/base/helper/testing/materi.testing.ts`, angka acuan Swift di `tests/data/acuan-swift.json`.

## ProgressStore (T6)
- `src/service/progress-store.service.ts`: `ProgressStore`, `dayKey`, `dayNumber`, `validateProgress`. Disimpan di `cilukata.progress.v1` lewat `VersionedStore` (isi versi 1; kolom baru nanti harus opsional). Setiap perubahan langsung ditulis; bila penulisan gagal `saveOk` menjadi false dan aplikasi tetap jalan.
- Isi: pelajaran selesai (id -> kali), dilompati, XP, XP harian, hari beruntun, buku kesalahan (maks 200), nama (Latin dan Hanzi), bahasa, mode bebas, target harian. Kolom fase 2 (nilai ujian, pemanasan, tes penempatan, ulangan kosakata, pengingat) ada di bagian Fase 2; `callsDone` dan `stories` (Video Call, fase 3); hati tak terbatas (`hearts` selalu penuh).
- Penguncian: `configure(course)` memberi urutan pelajaran yang tampil (sesudah saringan mode). `isUnlocked`, `currentLesson`, `status` ('selesai', 'sekarang', 'terbuka', 'dilewati', 'terkunci'), `lessonsToSkip`, `jump` (hanya pelajaran yang tampil ditandai dilewati, tanpa XP). Pelajaran dikenali lewat `id`, jadi objek pelajaran boleh dibuat ulang.
- Hari beruntun: memakai tanggal "yyyy-MM-dd" menurut zona waktu perangkat (bukan jam), jadi pindah zona tidak memutus; terbang ke zona yang masih "kemarin" tidak menghitung hari dua kali. `recordStudy()` untuk kegiatan tanpa XP; `displayStreak` bernilai 0 bila kemarin tidak belajar.
- `clock` dan `timeZone` bisa diganti untuk tes. `subscribe(fn)` memberi tahu layar tiap ada perubahan.
- `resetAll()` menghapus semua data belajar di kemajuan beserta salinan data rusaknya; nama, bahasa, mode bebas, target harian, dan pengaturan (efek suara, pinyin, pengingat) tetap. Layar memanggilnya lewat `Session.resetBelajar()`, yang juga mengosongkan `LibraryStore`.
- Tes: `progress-store.service.spec.ts`.

## LessonRun (T7)
- `src/service/lesson-run.service.ts`: `LessonRun` (kelas, tanpa tampilan). Sesi: `lesson`, `review`, `warmup`, `exam`, `placement`; hanya `lesson` memberi XP dan menandai selesai (`save` hanya sekali).
- Alur: `answer(benar, progress?)` lalu `advance()`. Jawaban salah pada pelajaran dan latihan menambah satu ulangan di akhir antrean (tiap soal diulang sekali); pemanasan dan ujian tidak mengulang. Kartu materi dan percakapan tuntas lewat `advance()`.
- XP: 10 (5 bila pelajaran sudah pernah selesai) ditambah 5 bila tanpa salah; nilai ulangan dikunci saat sesi dibuka. `accuracy` dibulatkan, 100 bila belum ada jawaban. Tanpa hati: banyak salah tidak menghentikan sesi.
- Buku kesalahan: lewat `ProgressStore.noteAnswer` hanya untuk soal bernilai bukan pasangkan yang punya `key`; benar pada ulangan tidak dihitung; tes penempatan tidak menyentuh buku tetapi `missed` tetap mencatat.
- `skip(dengarMati, bicaraMati)` (tombol "tidak bisa dengar/bicara" saat sesi berjalan) mengubah atau melewati soal sekarang dan sisanya; ujian mengganti dari cadangan. Antrean awal memakai `adapted`; pelajaran yang semua soal dinilainya hilang memakai soal asli.
- `countsForStreak`: pemanggil (layar) memanggil `ProgressStore.recordStudy()` bila true saat sesi selesai.
- Tes: `lesson-run.service.spec.ts`.

## ContentFilter (T8)
- `src/service/content-filter.service.ts`: `ContentFilter.kids(course)` mengembalikan `{course, report}`; `ContentFilter.hasTrigger(teks)`; `ContentFilter.closedUnits` (11 unit: b18, b21, b26, b59, b60, en-b22, en-b29, en-b30, en-b34, en-b36, en-b41). Urutan pemeriksaan dan teks laporan sama dengan `ContentFilter.swift`.
- Dipakai lewat pemuat: `loadCourse(bahasa, { filter: (c) => ContentFilter.kids(c).course, learner })`. Saringan jalan sebelum nama diganti; materi asli di cache tidak berubah.
- Aturan: unit tertutup dibuang; pelajaran dengan percakapan bermasalah dibuang utuh; soal dengan kata pemicu dibuang; opsi salah, ubin pengecoh, dan pasangan bermasalah dibuang bila sisanya cukup (opsi dan pasangan minimal 2); baris dan contoh bermasalah di kartu dan panduan dibuang; kata pemicu di subjudul dibuang. Pola pemicu memakai `\p{L}` dan lookbehind (flag `iu`).
- Catatan: `public/data/05-daftar-saring-anak.txt` (salinan dokumen iOS) lebih tua dari kode Swift (belum memuat unit b59 dan b60), jadi bukan acuan angka; acuannya keluaran Swift asli di `tests/data/acuan-swift.json`.
- Tes: `content-filter.service.spec.ts`.

## Mode Anak (T9)
- `src/base/entity/app-mode.model.ts`: `AppMode` (`'belumDipilih' | 'anak' | 'dewasa'`), `isRestricted(mode)`: hanya Dewasa yang tidak dibatasi; belum dipilih diperlakukan sebagai Anak.
- `src/service/mode-store.service.ts`: `ModeStore` menyimpan pilihan di `cilukata.mode.v1` (`chooseKids()`, `chooseAdult()`, `mode`, `restricted`, `hasChosen`, `subscribe`). Data rusak atau tak dikenal disalin dulu, lalu mode menjadi belum dipilih (Anak). Tanpa PIN: mode bisa diganti bebas (keputusan proyek web). `filterForMode(mode)` memberi saringan untuk `loadCourse` (saringan anak, atau `undefined` untuk Dewasa).
- `src/service/speech-policy.service.ts`: `speakingOff(mode, adaPengenalan)`: di Mode Anak (dan belum dipilih) soal bicara selalu mati walau browser punya pengenalan ucapan, tanpa jalur ketik; di Dewasa mati hanya bila browser tidak mendukung. Hasilnya diberikan ke `LessonRun` dan `adapted`.
- Bahasa tersimpan di `ProgressStore` (`setLanguage`, `cilukata.progress.v1`), sama dengan iOS.
- Tes: `mode-store.service.spec.ts`.
- Pemakaian pertama: selama `hasChosen` salah, `App` hanya menampilkan `PilihModePage` (`src/main/mode/pilih/`), di alamat mana pun. Di tes, `sesiUji()` otomatis memilih Mode Anak; `sesiUji({ pengunjungBaru: true })` membiarkannya.

## Kerangka layar (T10, React sejak T14b)
- **React tanpa pustaka tambahan**: halaman dan komponen adalah fungsi React. Teks selalu masuk sebagai teks (React tidak menafsirkannya sebagai HTML); satu-satunya `dangerouslySetInnerHTML` ada di `Ikon` dan `Panda` untuk SVG tetap buatan sendiri (data tetap, bukan masukan pengguna).
- **Router** (`src/app/router.tsx`): alamat `#/rute`. `<Router rute bawaan win>` membaca hash lewat `useSyncExternalStore`; `go()` menulis hash lalu memberi tahu pendengar, jadi pindah halaman langsung tanpa menunggu `hashchange`. Sebuah rute `{pola, tampil(param)}` menggambar halaman; halaman lama dilepas (efeknya dibersihkan React) sebelum yang baru dipasang, dan hasil pemuatan yang terlambat dibuang (`usePemuat` membatalkan). Alamat tak dikenal punya `TidakAdaPage`; galat saat memuat atau menggambar ditangkap `PembatasGalat` dan ditampilkan `GalatPage` dengan tombol "Coba lagi" (`muatUlang()` membuat halaman dari awal). Fokus pindah ke `[data-fokus]` atau `h1` tiap halaman baru, judul tab ikut berganti (`useHalaman`).
- **Rute**: semua didaftar di `src/app/app.routes.tsx` (daftar lengkap di README).
- **Session** (`src/service/session.service.ts`, dibagikan lewat `SessionProvider` dan `useSession()`): pemilik `ProgressStore`, `ModeStore`, suara (`SpeechPort`), efek (`SoundPort`), pengacak, dan materi siap tampil (`course()`: saring menurut mode, ganti nama, `progress.configure`). `listeningOff` = pelajar menekan "tidak bisa dengar" ATAU perangkat tak punya suara bahasa itu; `speakingOff` mengikuti `speech-policy`. Tes memberi penyimpanan memori, pengambil data dari `public/data`, suara dan efek palsu (`sesi.testing.ts`). `src/service/browser-session.service.ts` menyusun sesi untuk browser.
- **Hook** (`src/base/hooks`): `useLangganan(store)` membuat komponen digambar ulang bila `ProgressStore`/`ModeStore` berubah; `usePemuat(muat, deps)` mengembalikan data atau `null` selama memuat dan melempar galatnya ke pembatas galat; `useHalaman(judul)`; `useTunda()` (pewaktu yang dibatalkan saat komponen dilepas); `useTanya()` (kotak tanya berbasis janji: hook mengembalikan `{tanya, dialog}` dan halaman menggambar `<KotakTanya {...dialog}/>`, karena hook tidak boleh mengimpor komponen).
- **Resolver** (`src/resolver`): `resolvePeta`, `resolvePanduanUnit`, `resolvePelajaran` memuat materi (dan menunggu suara siap bila perlu) sebelum halaman menggambar isinya; `course.resolver.ts` memuat berkas materi dan memakai `environment.folderData`.
- **Tema**: `src/base/helper/constants/tema.constants.ts` memuat semua warna (sama dengan `Theme.swift`), warna unit (empat warna bergilir), huruf, dan daftar pasangan kontras (WCAG AA, diuji). `pasangTema()` menulis semuanya sebagai variabel CSS di `<html>`; semua berkas CSS hanya memakai `var(--nama)` (tes menolak kode warna di CSS dan variabel yang tak ada di tema). Huruf bawaan perangkat (tanpa unduhan).
- **CSS**: `assets/styles/app.css` hanya aturan global (reset, fokus, judul, teks); gaya komponen ada di `*.component.css` dan halaman di `*.page.css`, dimuat oleh komponennya sendiri (urutan: tingkat rendah dimuat lebih dulu, jadi tingkat tinggi menimpa).
- **Tata letak**: mulai 360 px; isi maksimum 700 px di tengah; mulai 900 px peta jadi dua kolom (daftar 460 px, panel pelajaran di kanan) seperti iPad. Kartu bersudut terlipat dibuat dengan CSS (`Kartu`), ikon dan panda dengan SVG kecil di kode (tanpa gambar).
- Tes: `tema.constants.spec.ts`, `router.spec.tsx`, `rute.util.spec.ts`, `app.component.spec.tsx` (aturan CSS dari semua berkas CSS), `main.spec.tsx`, `komponen` per folder.

## Peta belajar dan panduan unit (T11)
- `PetaPage` (`src/main/belajar/peta/peta.page.tsx`): bilah statistik (`BilahStatistik`: cincin target harian, hari beruntun, XP), pilihan bahasa (`pilih-bahasa.component.tsx`), sapaan panda untuk pelajar baru, `KartuBagian` tiap Bagian (kemajuan, tingkat CEFR, "Mulai dari bagian ini" untuk bagian bertingkat yang masih terkunci), `DaftarUnit` (spanduk unit yang menempel dengan `position: sticky`, `KartuPelajaran` berstatus Selesai/Sekarang/Terbuka/Dilewati/Terkunci, kata yang diintip), dan `BilahMain` di bawah. Peringatan bila perangkat tak punya suara bahasa belajar.
- Panel mulai (`PanelMulai`, organisme, bukan halaman sendiri): satu elemen `<aside>`; CSS menjadikannya lembar bawah di layar sempit (`role="dialog"`, Esc menutup, fokus kembali ke kartu) dan kolom kanan di layar >= 900 px. Pelajaran terkunci menawarkan "Lompat ke sini" dengan konfirmasi (`useTanya` + `KotakTanya`); lompat memakai `ProgressStore.jump` (pelajaran yang dilewati tanpa XP).
- Peta digambar ulang bila kemajuan berubah (`useLangganan`); daftar bagian di-`useMemo` supaya membuka panel tidak menggambar ulang ratusan kartu. Peta membuka di pelajaran "Sekarang" (kecuali pelajar baru). Mengganti bahasa memanggil `session.setLanguage` lalu `router.go('/peta')`.
- Tambahan fase 2 di peta: ajakan tes penempatan, kartu ujian akhir unit, tombol Buku kesalahan, dan tombol Ulangan kosakata (lihat bagian Fase 2).
- `PanduanUnitPage` (rute `/panduan/:unit`): spanduk berwarna unit, kartu panduan (markdown ringan) dan contoh dengan tombol suara. Unit yang tidak ada (mis. unit tertutup di Mode Anak) menampilkan keterangan. Pencarian unit di `src/base/helper/util/unit.util.ts` (`cariUnit`, `cariPelajaran`, `kataIntip`).
- Tes: `peta.page.spec.tsx`, `panduan-unit.page.spec.tsx`, `halaman.resolver.spec.ts`.

## Halaman pelajaran dan soal: kartu materi, pilihan, dengar (T12)
- `PelajaranPage` (`src/main/belajar/pelajaran/pelajaran.page.tsx`, rute `/pelajaran/:id`): memuat pelajaran, menjalankan pemanasan bila perlu, lalu `SesiSoal` (`sesi-soal.component.tsx`, dipakai juga latihan, ujian, dan tes penempatan) yang memegang satu `LessonRun` (dibuat sekali lewat `useState`). Alur: tampil soal -> (soal bernilai) Periksa -> `PanelUmpan` benar/salah -> Lanjut -> ... -> `HasilPage` (`src/main/belajar/hasil`). Pasangkan, kartu materi, dan percakapan memakai tombol "Lanjut" langsung (pasangkan dihitung benar, seperti iOS). Pelajaran tak ada atau masih terkunci memberi keterangan dengan tombol ke peta. Tombol x menanyakan "Keluar dulu?". Tombol "Lagi tidak bisa dengar/bicara" memanggil `LessonRun.skip` dan menyalakan `session.userListeningOff/userSpeakingOff` selama 1 jam (sama dengan iOS; bisa dinyalakan lagi di Profil).
- Kemajuan (XP, selesai, hari beruntun) disimpan saat layar hasil muncul, bukan saat "Lanjut" ditekan (iOS menyimpan di "Lanjut"), supaya tidak hilang bila peramban ditutup di layar hasil. `LessonRun.save` tetap hanya sekali.
- Komponen soal: satu berkas per jenis di `src/main/belajar/pelajaran/soal/` (`info-soal`, `pilihan-soal` untuk pilihan dan dengar, `susun-soal`, `pasangkan-soal`, `percakapan-soal`, `bicara-soal`), dipilih `SoalView` (`soal-view.component.tsx`). Semua menerima `PropsSoal {soal, session, ubahDraf, diperiksa}` (`soal.model.ts`) dan melapor jawabannya lewat `ubahDraf({siap, benar, jawabanBenar})` (`useLaporDraf`). Halaman memasang soal dengan `key={langkah}`, jadi tiap soal dibuat baru (acak dan keadaannya mulai dari awal). Jenis soal tanpa tampilan tidak lolos typecheck (`PEMBUAT` bertipe `Record<ExerciseType, ...>`); tes memeriksa semua jenis di materi.
- Pilihan: opsi pertama di data benar, urutan diacak sekali; empat opsi pendek (<= 6 huruf) dua kolom. Sesudah Periksa: benar hijau bertanda centang, pilihan salah merah bertanda silang, sisanya nonaktif; teks "Benar"/"Salah" tersembunyi untuk pembaca layar. Fokus pindah ke judul panel umpan balik.
- Dengar: dua tombol suara (normal, pelan), dibacakan otomatis 0,4 detik setelah muncul. Bila perangkat tak punya suara bahasa belajar, `Session.listeningOff` benar dan `LessonRun` memakai `adapted` (soal dengar menjadi "Apa arti kalimat ini?" atau dilewati).
- Tes: `pelajaran.page.spec.tsx` dengan pembantu `main-soal.testing.tsx` (`bukaAlamat`, `sesiKecil` untuk kursus buatan, `jawab` memainkan satu soal lewat DOM, `ketuk`, `majuWaktu` untuk pewaktu palsu).
- Keluar di tengah sesi: `useRouter().jaga(cegah)` menahan tombol kembali atau alamat lain (alamat dikembalikan lalu ditanya "Keluar dulu?") dan memasang peringatan `beforeunload`. `router.go()` tidak ditahan.

## Soal: susun, pasangkan, percakapan, umpan balik (T13)
- `susun-soal`: bank ubin (jawaban + pengecoh, diacak) dan area susunan. Ketuk ubin bank memasukkannya (ubin bank menjadi "hantu": tak terlihat dan nonaktif, tetapi tempatnya tetap), ketuk ubin di susunan mengeluarkannya. Ubin kembar tetap dua objek berbeda (dibedakan nomornya). Penilaian lewat `isCorrectTiles` (spasi diabaikan). Sesudah Periksa ubin terkunci (hijau/merah) dan jawaban benar dibacakan 0,55 detik kemudian (Hanzi, atau kalimat di kursus Inggris). Area susunan `aria-live="polite"`.
- `pasangkan-soal`: dua kolom acak; satu pilihan per kolom; cocok = hijau bertanda centang, terkunci, lalu redup setelah 0,5 detik, bunyi `match`; salah = merah bertanda silang 0,5 detik, bunyi `wrong`; pesan di wilayah `role="status"` untuk pembaca layar. Tidak ada langkah Periksa: Lanjut aktif setelah semua berpasangan, lalu dicatat benar (`LessonRun.answer(true)` + bunyi `correct`), tanpa ulangan dan tanpa buku kesalahan.
- `percakapan-soal`: baris muncul satu per satu ("Baris berikutnya (n/m)", dibacakan), "Putar semua" membuka semuanya dan membacakan berurutan, `Sakelar` Pinyin/Cara baca dan Arti, tiap `GelembungPercakapan` bisa diketuk untuk didengar. Tokoh utama (`session.speaker`, ikut nama pelajar) di kanan; bila ia tidak ikut bicara, pembicara pertama di kiri dan lainnya di kanan. Warna avatar tetap per nama (`warnaAvatar`, enam warna di `tema.constants.ts` dan lolos kontras).
- `bicara-soal`: soal bicara sementara (penilaian ucapan di T15). Di Mode Anak dan di browser tanpa pengenalan ucapan soal ini dibuang `adapted`, jadi hampir tak pernah tampil; bila tetap tampil (pelajaran yang semua soal nilainya hilang) hanya bacaan keras tanpa nilai, jawabannya dicatat benar. Tombol "Lagi tidak bisa bicara" sudah ada.
- Panel umpan balik (`PanelUmpan`): benar = pujian acak ("Nah, ketahuan!", "Kena!", "Tepat.", "Pas."; dipilih sekali per panel), salah = "Hampir. Nanti kita coba lagi." (akan diulang) atau "Belum kena. Ini jawabannya." (sudah ulangan), jawaban benar, penjelasan (markdown), panda senang/berpikir, fokus ke judul, teks "Benar."/"Salah." tersembunyi untuk pembaca layar. Teksnya di `id.message.ts`.
- Tes: `soal.spec.tsx`, termasuk menggambar semua 11.122 soal (komponen `SoalView` langsung, tanpa halaman), dan memainkan pelajaran lewat DOM (tiap 5 pelajaran di Dewasa, tiap 7 pelajaran di Mode Anak tanpa suara). `SEMUA_PELAJARAN=1 npx vitest run` memainkan seluruh 1.057 pelajaran dan 580 pelajaran Mode Anak (sekitar 45 detik).

## Suara bawaan, efek wav, tombol putar ulang (T14)
- `src/service/speech.service.ts` (`SpeechService`, mengikuti `SpeechPort` di `src/base/entity/speech-port.model.ts`): memakai `speechSynthesis` perangkat (tanpa unduhan, tanpa server). `pilihSuara(daftar, bahasa)` memilih suara: kode persis (zh-CN/en-US) didahulukan, "zh_CN" Android dikenali, suara Kanton (zh-HK, yue) tidak pernah dipakai untuk Mandarin, suara bawaan perangkat sedikit didahulukan. Kecepatan normal 0,9 dan pelan 0,55. Bahasa bacaan: teks berHanzi selalu `zh-CN`, selain itu bahasa yang sedang dipelajari.
- Daftar suara dimuat belakangan di banyak browser: `ready()` selesai saat daftar ada, saat `voiceschanged`, atau setelah batas 1,5 detik. Sebelum siap `hasVoice` menjawab "ada" (jangan menuduh dulu); daftar yang sama sekali kosong juga dianggap ada karena sebagian browser tetap bisa bicara. Hanya daftar yang berisi tetapi tanpa bahasa itu yang dianggap "tidak ada suara".
- Aturan ketukan pengguna (iOS Safari): `unlock()` membunyikan ucapan senyap sekali; `buatSesiBrowser().pasangPembukaSuara()` (dipanggil `main.tsx`) memasangnya pada ketukan/tombol pertama (`pointerdown`, `keydown`, `touchend`, fase tangkap) dan melepasnya sesudahnya. Tombol putar ulang selalu dari ketukan, jadi selalu boleh bunyi; bacaan otomatis saat soal muncul bisa belum bunyi sebelum ketukan pertama.
- `src/service/sound-fx.service.ts` (`SoundFX`): empat efek (`correct`, `wrong`, `match`, `complete`) dari `public/sounds/*.wav`, dimuat di awal, volume sama dengan iOS. Tidak bunyi bila `session.soundEffectsOn` mati atau pelajar tidak bisa mendengar; galat putar otomatis diabaikan.
- Tanpa suara Mandarin: `Session.voiceMissing` benar, `listeningOff` benar, `LessonRun` memakai `adapted`. Peta menampilkan `Peringatan` setelah `speech.ready()` (halaman digambar ulang setelah suara siap); halaman pelajaran menampilkan `Toast` sekali per kunjungan (`Session.voiceWarningShown`). Teks di `src/base/helper/message/peringatan-suara.message.ts` (ada teks khusus bila browser tak punya mesin suara: `SpeechPort.supported`).
- Tombol putar ulang: `TombolSuara` (molekul; ukuran, `pelan` bertulisan "Pelan" bila cukup besar). Ada di `BarisContoh` (kartu materi dan panduan; Hanzi saja di kursus Mandarin), `KartuSoal` berisi audio, soal dengar (normal dan pelan, `pilihan-soal`), dan gelembung percakapan (ketuk). Pengaturan efek suara dan jenis suara di Profil dikerjakan di T16.
- Tes: `speech.service.spec.ts` (mesin suara dan pemutar palsu; berkas wav dicek ada).

## Pengenalan ucapan dan penilai ucapan (T15)
- `src/service/recognition.service.ts` (`RecognitionService`, mengikuti `RecognitionPort` di `speech-port.model.ts`): memakai `SpeechRecognition` atau `webkitSpeechRecognition` bila ada. `listen(bahasa, onSementara)` mengembalikan `SesiDengar {stop, cancel, hasil}`; `hasil` tidak pernah gagal, tetapi berstatus `ok` (dengan daftar transkripsi, terbaik di depan), `tidakAda`, `ditolak`, `galat`, atau `batal`. Izin mikrofon ditolak (`not-allowed`, `service-not-allowed`, `audio-capture`) menandai `available` salah selama sesi. Di Chrome dan Safari suara dikirim ke server browser, jadi Mode Anak tidak pernah memakainya.
- `src/service/speech-grader.service.ts` (`SpeechGrader`): port `SpeechGrader.swift`. Menilai kemiripan bunyi (pinyin tanpa nada; bunyi mirip zh/z, ch/c, sh/s, -ng/-n, ü/u bernilai 0,85; ambang 0,6 dan 0,5 untuk kalimat sampai 3 suku kata). Kursus Inggris dinilai per kata (singkatan diurai, angka dieja, akhiran -s/-es/-ed/-d longgar). `judge` cocok dengan `SpeechJudge` yang dipakai `isCorrectHeard`.
- `src/base/entity/pinyin-table.model.ts` (`PinyinTable`) dan `src/resolver/pinyin.resolver.ts`: tabel aksara ke bacaan dari `public/data/pinyin.json` (41 KB, dibuat `npm run bangun-pinyin` dari `hanzi.sqlite` repo iOS, hanya dibaca). `Session.loadPinyin()` memuatnya sekali, hanya bila ada soal bicara atau nama Mandarin; gagal memuat tidak menghentikan apa pun (aksara dipakai apa adanya).
- Layar: `BicaraSoal` memilih `BicaraDinilai` (tombol `TombolMik`, teks sementara, "Terdengar", privasi suara) atau `BicaraBacaan` (tanpa penilaian) sekali saat soal muncul menurut `session.speakingOff`. Izin ditolak memanggil `lewatiBicara` di `SesiSoal`: toast, lalu `LessonRun.skip` melewati soal tanpa mengurangi nilai. Tidak ada tombol "Pakai ketik".
- Tes: `recognition.service.spec.ts`, `speech-grader.service.spec.ts` (termasuk 4.386 pasangan acuan Swift di `tests/data/acuan-ucapan.json`), `pinyin-table.model.spec.ts`, `pinyin.resolver.spec.ts`, `tests/data/pinyin.spec.ts`, `tombol-mik.component.spec.tsx`, `soal.spec.tsx`.

## Navigasi bawah, Profil, dan cadangan (T16)
- **Beranda = tab Belajar** (`PetaPage`). Layar utama ada dua: Belajar (`/peta`) dan Profil (`/profil`). Keduanya dibungkus template `TataLetakBertab` (isi di atas, organisme `NavigasiBawah` di bawah, tautan hash biasa). Template membagikan variabel CSS `--tinggi-isi` (layar dikurangi navigasi 64 px dan area aman); `.peta` dan `.layar` memakainya. Pelajaran dan panduan tidak memakai template ini, jadi layarnya penuh.
- Komponen baru: atom `SaklarGeser` (`role="switch"`), molekul `BarisPengaturan`, `GrupPilihan` (`radiogroup` dengan panah papan ketik), `KotakAngka`, organisme `NavigasiBawah`, template `TataLetakBertab`. Bagian khusus Profil tinggal di `src/main/profil/profil/`: `kepala-profil`, `kartu-nama`, `bagian-suara`, `bagian-cadangan`.
- `ProfilPage`: materi dimuat lewat `resolveProfil` (materi dan tabel pinyin). Saat bahasa atau mode berganti halaman tetap memakai materi lama sampai yang baru siap (tidak berkedip). Mode Dewasa ditanya dulu (`useTanya`) karena soal bicara memakai mikrofon dan server browser; Mode Anak tanpa tanya. Tanpa PIN.
- Pengaturan tersimpan di `ProgressStore` sebagai kolom opsional `soundEffects` dan `showPinyin` (`cilukata.progress.v1`; data lama tanpa kolom dianggap menyala). `Session.showPinyin` dan `Session.soundEffectsOn` kini penerus ke `ProgressStore`. `Session.userListeningOff/userSpeakingOff` bukan lagi penanda tetap: berlaku 1 jam (`JAM_MATI`, sama dengan iOS) lalu menyala sendiri; `listeningOffEnds/speakingOffEnds` memberi jam menyala lagi untuk Profil. Ganti bahasa menyalakan keduanya.
- Cadangan (`src/service/backup.service.ts`): `buatCadangan`, `teksCadangan`, `periksaCadangan(teks, ukuran)` yang mengembalikan `{ok:true, cadangan}` atau `{ok:false, alasan}` (`terlalu-besar`, `bukan-json`, `bukan-cadangan`, `lebih-baru`, `rusak`; teksnya di `cadangan.galat.*`). Bentuk berkas: `{aplikasi: "cilukata-web", format: 1, dibuat, kemajuan}`; `kemajuan` diperiksa `validateProgress` yang sama dengan data tersimpan. Pilihan mode tidak ikut. Pemulihan lewat `ProgressStore.replaceAll`; ekspor lewat `snapshot()` (salinan). Unduhan `unduh.util.ts` (Blob + tautan `download`), pembaca berkas `berkas.util.ts` (`FileReader`).
- Penyimpanan: `Session.requestPersistence()` dan `isPersisted()` membungkus `navigator.storage` (`storage.service.ts`; tidak pernah melempar galat). Diminta tiap pelajaran selesai dan lewat tombol di Profil (Firefox bertanya kepada pengguna, jadi tidak diminta saat pertama dibuka).
- Tes: `profil.page.spec.tsx`, `backup.service.spec.ts`, `session.service.spec.ts`, `progress-store.service.spec.ts`, spec tiap komponen baru, `tingkat.util.spec.ts`, `unduh.util.spec.ts`, `berkas.util.spec.ts`, `waktu.util.spec.ts`.

## PWA: offline, pembaruan, dan pemasangan (T17)
Memilih service worker sendiri (bukan `vite-plugin-pwa`) karena kebutuhannya kecil, tanpa dependensi tambahan, dan seluruh aturannya bisa dites.
- **Berkas**: `public/manifest.webmanifest` (nama, `display: standalone`, alamat relatif `./`, warna sama dengan tema), `public/icons/` (`ikon.svg` sumber; PNG 512/192/180/32 hasil `npm run bangun-ikon`), `index.html` (manifest, apple-touch-icon, meta iOS, theme-color), `public/_headers` (aturan `no-cache` untuk `sw.js` dan `index.html` di Cloudflare Pages).
- **Service worker**: `tools/sw.template.js` (kerangka) diisi `tools/pwa-plugin.mjs` saat `vite build` (`closeBundle`), menghasilkan `dist/sw.js`. Plugin memilih berkas yang disimpan (`perluOffline`): `index.html`, manifest, `assets/`, `icons/`, `sounds/`, dan `DATA_OFFLINE` (`course.json`, `course_en.json`, `course_ja.json`, `pinyin.json`, `panggilan.json`, `panggilan_ja.json`, `cerita_vc.json`). **Berkas materi baru di `public/data/` harus ditambahkan ke `DATA_OFFLINE`**; potongan kamus sengaja tidak (lihat bagian Kamus); tes `pwa-berkas.spec.ts` gagal bila ada berkas di `public/` yang belum diputuskan. Versi = hash isi semua berkas itu, jadi `sw.js` berubah bila satu berkas saja berubah.
- **Aturan service worker**: pasang = simpan semua berkas ke cache `cilukata-<versi>` (gagal satu = gagal semua, versi lama tetap); versi baru MENUNGGU sampai halaman mengirim `LEWATI_TUNGGU` (pelajaran yang sedang jalan tidak berubah di tengah jalan; pemasangan pertama langsung aktif); saat aktif cache lama dibuang dan halaman diambil alih; GET same-origin dijawab dari cache dulu, navigasi selalu `index.html`.
- **Sisi halaman**: `PwaService` (`src/service/pwa.service.ts`, mengikuti `PwaPort` di `src/base/entity/pwa-port.model.ts`) mendaftarkan `./sw.js` hanya pada hasil bangun (`import.meta.env.PROD` di `main.tsx`; server pengembangan tidak), memantau status (`tidak-aktif`, `mendaftar`, `siap-offline`, `pembaruan`), memeriksa versi baru tiap halaman kembali terlihat, dan memuat ulang halaman hanya setelah pelajar menekan "Perbarui sekarang" dan versi baru benar-benar mengambil alih. Hook `usePwa()`; organisme `PemberitahuanAplikasi` (molekul `KartuPemberitahuan`) tampil di Peta dan Profil; Profil menyebut status offline.
- **Petunjuk pasang iOS**: `PetunjukPasang` (`src/service/petunjuk-pasang.service.ts`) tampil di iPhone/iPad yang membuka lewat browser (bukan dari layar utama) sampai ditutup (tersimpan di `cilukata.petunjuk-pasang.v1`).
- **Tes**: vitest (`tests/pwa/`, spec service dan komponen) dan uji Chrome sungguhan `npm run uji:offline` (setelah `npm run build`; butuh Chrome terpasang; menguji offline setelah server dimatikan dan seluruh alur pembaruan).

## Tata letak dan aksesibilitas (T18)
- **Lebar**: dirancang mulai 360 px. Isi maksimum 700 px di tengah; dari 900 px Peta menjadi dua kolom (daftar 460 px, panel pelajaran di kanan) dan Profil dua kolom (profil, statistik, cadangan di kiri; pengaturan di kanan). Navigasi bawah (64 px, aman terhadap area bawah iPhone) ada di Peta dan Profil. Sudah dilihat di Chrome pada 360, 820, dan 1280 px (tangkapan layar sementara saat T18).
- **Aksesibilitas yang dijaga tes**: `src/app/aksesibilitas.spec.tsx` memeriksa tiap halaman (Peta, Profil, Panduan, Pelajaran, tidak ketemu): satu `h1`, satu `main`, tanpa loncatan tingkat judul, semua tombol dan tautan dan saklar dan radio punya nama, semua isian berlabel, id unik, tanpa `tabindex` positif; `index.html` berbahasa `id` dan tidak mengunci zoom. Tes CSS memeriksa kontras warna (WCAG AA), sasaran ketuk 44 px, fokus terlihat, dan `prefers-reduced-motion`. Pembaca layar: judul halaman menerima fokus tiap pindah halaman, hasil jawaban dan pesan penting memakai `role="status"` atau `alert`, kartu pelajaran bernama lengkap dengan statusnya, ikon hanya hiasan (`aria-hidden`).
- **Yang belum bisa diuji otomatis**: pengalaman dengan VoiceOver dan TalkBack, dan tampilan di Safari. Lihat panduan uji browser nyata di `docs/04-uji.md`.

## Kamus (T19-T21)
- **Data** (`public/data/kamus/`, sekitar 56 MB, dibuat `tools/bangun-kamus.py`, jangan diedit): `indeks.json` (versi dan batas tiap potongan), `py/` (kata terurut pinyin tanpa nada), `awal.json` (huruf pertama ke potongan `py`), `baris/` (500 kata per berkas menurut id; id = urutan peringkat), `id.json` (kata berarti Indonesia), `en/` (kata Inggris ke id), `isi/` (aksara ke semua kata yang memuatnya), `huruf/` (detail dan goresan per rentang kode), `daftar-huruf.json`, `kalimat.json`, `ASAL.json`. Bentuk baris ada di `entity/kamus.model.ts`; harus sama dengan skripnya (dijaga `tests/data/kamus.spec.ts`).
- **Pemuat**: `PemuatKamus` (`resolver/kamus.resolver.ts`) mengambil potongan saat dipakai dengan `?v=<versi>` dan mengingatnya di memori; kegagalan tidak diingat. `HanziDB` (`service/hanzi-db.service.ts`, port `HanziDB.swift`) diperoleh lewat `session.kamus`, sudah mengikuti Mode Anak. Jalur pelajaran tidak memakainya.
- **Cache**: service worker menyimpan potongan yang pernah diambil di `kamus-cilukata` (tidak ikut pra-simpan, tidak dibuang saat versi aplikasi berganti). `indeks.json` diambil dari jaringan dulu; bila versinya baru, potongan versi lama dibuang.
- **Hemat unduhan**: satu daftar hasil membaca paling banyak 24 potongan `baris/` (`MAKS_POTONGAN`), hasil pencarian Inggris paling banyak 40.
- **Kamus Jepang** (`public/data/kamus_ja.json`, sekitar 2,5 MB, dibangun `tools/bangun-kamus-ja.mjs`): satu berkas dimuat `PemuatKamusJepang` (`resolver/kamus-jepang.resolver.ts`) saat tab dibuka. Pencarian di `base/helper/util/kamus-jepang.util.ts` (`cariKataJepang`, paling banyak 50 hasil); Mode Anak lewat `service/kamus-jepang.service.ts`. Komponen `main/kamus/cari/kamus-jepang.component.tsx`. Keputusan dan sumber ada di `06-jepang.md`. Tes: `tests/data/kamus-ja.spec.ts`, `kamus-jepang.util.spec.ts`, `kamus-jepang.service.spec.ts`, `kamus-jepang.resolver.spec.ts`, bagian Kamus Jepang di `cari.page.spec.tsx`, dan `tests/pwa/sw.spec.ts`.

## Latihan menulis (T22)
- `service/stroke-matcher.service.ts` menilai satu goresan (port `StrokeMatcher`, angka sama). Koordinat kotak 1024 dengan y ke bawah; bentuk goresan data asli y ke atas dan dibalik dengan `TRANSFORM_GORESAN`.
- `LibraryStore` (`session.library`, kunci `cilukata.library.v1`, juga menyimpan kartu hafalan) mencatat latihan per aksara; "dikuasai" = pernah ditulis dari ingatan dengan paling banyak 1 kesalahan. Ikut berkas cadangan sebagai kolom opsional `pustaka`.
- `writing-curriculum.service.ts` menyusun aksara tiap unit (urutan kemunculan, tanpa pengulangan antar unit).
- Komponen: atom `KisiHanzi`, `GoresanJalan`; molekul `AnimasiGoresan`, `PapanTulis` (peristiwa penunjuk, `touch-action: none`), `HasilTulis`. Tes menggores memakai `helper/testing/gores.testing.ts`.
- **Jepang** (`06-jepang.md`, bagian Latihan menulis): data `public/data/goresan_ja.json` (dibangun `tools/bangun-goresan-ja.mjs` dari KanjiVG) dimuat `PemuatGoresanJepang` (`resolver/goresan-ja.resolver.ts`) dan dibaca `GoresanJepang` (`service/goresan-jepang.service.ts`, lewat `session.goresanJepang()`), yang memberi `DataGoresan` dengan bentuk dari `pathPita` (`goresan.util.ts`). `resolver/menulis.resolver.ts` memilih sumbernya menurut bahasa; `daftarUnitTulis` dan `bisaDilatih` menerima fungsi `ada` (Hanzi atau `adaAksara` untuk kana dan kanji). Halaman tidak menulis teks bahasa di komponen: `tulis.kepalaJepang`, `tulis.tanpaData`, dan seterusnya ada di `id.message.ts`.

## Fase 2 (T23-T28)
Semua aturan di bawah mengikuti berkas Swift di repo iOS dan dicocokkan dengan keluaran program Swift yang memakai berkas iOS asli (`tests/data/acuan-fase2.json`). Program acuan itu dibuat di luar repo; bila aturan di iOS berubah, buat lagi keluarannya.

### Sesi soal bersama
`main/belajar/pelajaran/sesi-soal.component.tsx` menjalankan satu `LessonRun` untuk lima jenis sesi: `lesson`, `review` (latihan buku), `warmup`, `exam`, `placement`. Layar hasil hanya untuk `lesson` dan `review` (tanpa XP); jenis lain memanggil `onSelesai(run)` dan halaman pemiliknya yang menampilkan hasil. Pemanasan memakai judul kecil dan "Lewati" sebagai ganti tombol tutup. Halaman baru yang butuh soal cukup menyiapkan daftar soalnya lalu memasang `SesiSoal` dengan `key` baru tiap percobaan.

### Kartu hafalan (T23)
- `service/jadwal.service.ts`: `jadwalBerikut(kotak, 'lupa'|'sulit'|'ingat', sekarang)`; jeda kotak 0, 1, 3, 7, 16, 35, 90 hari. Dipakai kartu dan ulangan kosakata.
- `LibraryStore`: `cards` per `"kata|cara baca"` (`toggleSave`, `remove`, `review`). Kata disimpan dari detail kata kamus (`asal: 'kamus'`) atau dari contoh berupa kata di kartu materi dan panduan (`asal: 'materi'`, hook `useSimpanKata`; `helper/util/kata.util.ts`). Simpan dari materi adalah tambahan web (iOS hanya dari kamus).
- `resolver/kartu.resolver.ts` menyaring kartu menurut mode: di Mode Anak kartu kamus harus ada di daftar aman dan kartu materi harus ada di materi tersaring.
- Halaman `/kartu`, tautannya di layar Kamus.

### Buku kesalahan, pemanasan, ujian (T24)
- `service/review.service.ts`: urutan buku (paling sering salah, lalu paling baru), latihan 10 soal, pemanasan 5 soal tanpa soal bicara, sekali sehari, hanya sebelum pelajaran yang belum selesai.
- `service/exam.service.ts`: 10 soal dibagi rata antar pelajaran unit, tanpa soal bicara dan pasangkan, lulus 80%, nilai terbaik di `ProgressData.examBest`. Terbuka bila semua pelajaran unit benar-benar selesai.
- Halaman `/buku` dan `/ujian/:unit`; molekul `KartuUjian` di `DaftarUnit`; tombol buku di `BilahMain`.

### Tes penempatan (T25)
`service/placement.service.ts`: 6 soal per bagian mulai Bagian 2, lanjut bila salah paling banyak 1; "Mulai di sini" memakai `ProgressStore.jump`. Ajakan di peta hilang setelah ditutup (`placementDismissed`) atau ada pelajaran selesai; tombol tetap ada di Profil. Halaman `/tes-penempatan`.

### Ulangan kosakata (T26)
`service/vocab-review.service.ts` mengambil kata dari contoh di pelajaran yang selesai; jadwal di `ProgressData.vocab` (`vocabWaiting`, `reviewVocab`): yang jatuh tempo dulu, lalu paling banyak 10 kata baru per hari; satu sesi 15 kartu; tanpa XP. Halaman `/ulangan`, tombolnya di `BilahMain`.

### Pengingat harian (T27)
- Web tidak bisa menjadwalkan notifikasi tanpa server (push butuh server). `service/reminder.service.ts` (`Pengingat`, dipasang `main.tsx` lewat `mulaiPengingat()`) memeriksa tiap 30 detik dan saat tab dilihat lagi; mengirim hanya bila jam yang dipilih terlewati selagi halaman terbuka, sekali sehari, dan bila target harian belum tercapai. Keterangan ini ditulis apa adanya di Profil.
- Tidak menulis data kemajuan dari latar: hari terakhir terkirim disimpan di `cilukata.pengingat.v1`, supaya tab lama tidak menimpa hasil tab lain.
- Antarmuka `NotifPort` (`base/entity/notif-port.model.ts`); tes memberi tiruan lewat `sesiUji({ notif })`.
- Pengingat jam acak milik iOS tidak dibawa.

### Data dan cadangan
Kolom baru di `ProgressData` semuanya opsional saat dibaca: `examBest`, `warmupDay`, `placementDismissed`, `vocab`, `reminderOn`, `reminderMinutes`; di `LibraryData`: `cards`. Semuanya ikut berkas cadangan; cadangan lama tanpa `cards` tidak menghapus kartu yang ada. "Atur ulang kemajuan" menghapus semuanya termasuk catatan menulis dan kartu (beda dengan iOS, yang mempertahankan pustaka). Tes menyeluruh: `src/app/fase2.spec.tsx`.

## Video Call (T29-T31, fase 3)
Latihan bicara satu lawan satu dengan tokoh, tanpa kamera, tanpa server, dan tanpa AI. Tab kelima di navigasi bawah.

### Data
- `npm run ekstrak-panggilan` (`tools/ekstrak-panggilan.mjs` + `tools/panggilan/ekstrak.swift`): meng-compile berkas Swift asli repo iOS (hanya dibaca) dengan `swiftc`, lalu menulis `public/data/panggilan.json` (tokoh, naskah, obrolan bebas, latihan bercerita, daftar kata penilai; 90 KB, sekitar 28 KB gzip) dan `tests/data/acuan-panggilan.json` (keluaran mesin iOS untuk dicocokkan). Isi tidak diketik ulang; commit dan SHA-256 sumber dicatat di `asal`. Jalankan lagi bila naskah di iOS berubah, lalu jalankan tes.
- `public/data/cerita_vc.json` (lima cerita panjang, 42 KB, sekitar 12 KB gzip) disalin oleh `salin-materi`.
- Kedua berkas ikut pra-simpan service worker, jadi Video Call bisa dipakai tanpa internet sejak pemasangan.
- `public/data/panggilan_ja.json` (Jepang, 7,6 KB, ditulis tangan; tidak ada di iOS dan tidak dibangun ulang oleh `ekstrak-panggilan`). Berisi empat tokoh, kalimat penggerak, kata minta ulang, dan empat topik. Ikut pra-simpan (kecil). `loadPanggilan` memuat ketiga berkas sekali dan `periksaPanggilan(dasar, jepang)` menggabungkannya menjadi satu `DataPanggilan`.
- Adegan (`adegan`) ikut terekstrak tetapi belum dipakai: di iOS pun hanya dipakai obrolan AI.

### Mesin (`src/service`, tanpa tampilan)
- `panggilan.service.ts`: daftar topik (unit yang punya dialog, obrolan bebas, bercerita), XP (3 per jawaban, maks 30), dan `buatMesin` yang memilih mesin.
- `naskah-percakapan.service.ts` (topik unit dan cerita panjang), `obrolan-bebas.service.ts`, `bercerita.service.ts`, `cerita-panjang.service.ts` (lima babak), `teks-panggilan.service.ts` (aturan teks: jawaban kosong, minta ulang, pinyin ketikan).
- Semua mesin memenuhi `MesinPercakapan` (`mulai()`, `balas(teks)`). `panggilan-acuan.service.spec.ts` mencocokkan giliran demi giliran dengan keluaran iOS.
- Kemajuan di `ProgressStore`: `finishCall`, `finishStoryChapter`, `isCallUnlocked` (berurutan, atau sudah lulus 1 pelajaran unit itu), `isStoryUnlocked`.

### Layar
- `/panggilan` (`main/panggilan/hub`): pilih tokoh dan topik; cerita dengan babak tersimpan menawarkan lanjut atau dari awal.
- `/panggilan/:tokoh/:topik` dan `.../:babak` (`main/panggilan/layar`): alamat diperiksa sekali saat masuk (tokoh sesuai bahasa, topik ada dan terbuka, babak hanya 1 atau yang tersimpan). Jalannya panggilan ada di `telepon.hook.ts`: berdering, bicara, giliranmu, jeda babak, selesai.
- Suara tokoh: `SpeechPort.speak(teks, {bahasa, nada, selesai})`. Bila browser tidak memberi tahu selesai, giliran pindah sesudah perkiraan lama bacaan; bila suara dimatikan, teks dan arti selalu tampil.
- Mikrofon hanya bila `session.speakingOff` false (tidak pernah di Mode Anak). Obrolan bebas hanya di Mode Dewasa.
- Gambar tokoh: atom `TokohPanggilan` (SVG dan CSS buatan sendiri; diam bila perangkat minta gerakan dikurangi).

### Beda dengan iOS
- Tidak ada model AI: "Ngobrol dengan AI" tidak dibawa, ngobrol bebas memakai kalimat yang sudah disiapkan (ditulis di layar).
- Tidak ada panel penerjemah dan arti jawaban pelajar.
- Bunyi saat menilai ucapan memakai tabel pinyin per aksara (`pinyin.json`), bukan pinyin sistem.
- Tambahan web: tombol "Pakai" untuk menjawab dengan contoh.

### Video Call Jepang
- Topik: `ja-perkenalan` (unit `ja-b11`), `ja-belanja` (`ja-b13`), `ja-sekolah` (`ja-b14`), `ja-keluarga` (`ja-b16`). Satu percakapan per topik, 6 sampai 8 giliran, pelajar bernama Andi (diganti nama dari Profil lewat `applyLearnerName`). Tidak ada obrolan bebas dan bercerita untuk Jepang.
- Kanji ditulis dengan furigana `漢字[かな]` (format materi Jepang). `util/furigana.util.ts` memecahnya: tulisan (tanpa bacaan) untuk menilai dan tombol "Pakai"; bacaan kana untuk dibacakan suara; bagian berfurigana untuk atom `TeksFurigana` (`<ruby>`).
- Penilaian (`japanese-grader.service.ts`, `cocokJepang`): penilai ucapan Jepang (`nilaiJepang`) harus lulus, dan kemiripan dua arah dengan tulisan atau kana sasaran minimal 0,8. Jawaban boleh kanji, kana, atau romaji (Mode Anak mengetik). Jawaban dari giliran lain ditolak (diuji di `tests/data/panggilan-ja.spec.ts`).
- Mikrofon memakai `RecognitionService` dengan `ja-JP` (lihat `layar-mikrofon-jepang.page.spec.tsx`, `MesinSafari`). Suara tokoh membacakan bacaan kana.

## Bahasa Jepang (Tahap 1)
Bahasa ketiga, hanya di web. Silabus dan format naskah di `06-jepang.md`.

- **Materi**: `konten/jepang/*.txt` dibangun `tools/bangun-jepang.mjs` (`npm run bangun-jepang`) menjadi `public/data/course_ja*.json` dengan skema kursus yang sama; soal dibuat otomatis. `npm run check` menolak berkas yang belum dibangun ulang, soal dengan dua jawaban benar, dan romaji yang tidak cocok dengan tabel `base/helper/util/kana.util.mjs` (dipakai bersama aplikasi dan alat). `salin-materi` tidak menyentuh berkas ini.
- **Berkas per tingkat**: `course_ja.json` berisi Dasar dan N5 serta daftar `lanjutan: [{berkas, versi}]`; tiap tingkat lain satu berkas (`course_ja_n4.json`, nanti `_n3` dst.). Pemuat (`course.resolver.ts`) mengambil semuanya saat materi Jepang dibuka dan menggabungkannya menjadi satu `Course`, jadi peta, kunci pelajaran, ujian, tes penempatan, ulangan, buku kesalahan, dan kemajuan lama tidak berubah. Muat per tingkat saat diklik tidak dipakai: hampir semua layar butuh daftar pelajaran lengkap, sedangkan seluruh N4 hanya puluhan KB setelah dikompres.
- **Offline**: hanya `course_ja.json` yang dipra-simpan. Berkas lanjutan disimpan service worker saat diambil (cache `materi-cilukata`, alamat `?v=<hash isi>`, versi lama dipakai bila putus, tidak dibuang saat aplikasi berganti versi). Bila belum pernah diambil lalu putus, peta hanya menampilkan sampai tingkat sebelumnya (kemajuan tetap tersimpan) dan dicoba lagi pada pemuatan berikutnya. Pada kunjungan paling pertama, berkas yang diambil sebelum service worker aktif baru tersimpan saat materi Jepang dibuka lagi.
- **Bahasa**: `AppLanguage` punya `japanese` (id pelajaran `ja-`). `LanguageInfo.tanpaTab` menyembunyikan tab yang belum ada untuk bahasa itu (hanya Inggris: Menulis); Video Call Jepang ada, lihat bagian Video Call. Kamus Jepang berisi daftar kata yang bisa dicari (lihat `06-jepang.md`, bagian Kamus Jepang).
- **Jenis soal** `write` (ketik bacaan, hanya materi Jepang): `KetikSoal`, dinilai `cocokKetikan`.
- **Suara**: kana selalu `ja-JP`; kanji saja mengikuti bahasa belajar. Soal bicara dinilai `service/japanese-grader.service.ts` (per bunyi kana). Kanji di luar tulisan sasaran dan kolom `accept` tidak bisa dibaca.
- **Huruf**: `<html data-bahasa>` (dipasang `app.component.tsx`) membuat `.hanzi` memakai huruf Jepang.

