# Techdoc: Cilukata Web

Dokumen teknis untuk developer baru. Rancangan dan alasan ada di `03-rancangan.md`; di sini hanya apa yang sudah ada dan cara memakainya.

## Teknologi
TypeScript + Vite tanpa framework. Tes dengan vitest dan jsdom (jalan di Node, tanpa browser). PWA (`vite-plugin-pwa`) dipasang di tugas T17.
Catatan versi: Node di mesin ini 20.20, jadi dipakai vite 8, vitest 4, jsdom 27, TypeScript 5.9 (versi yang lebih baru meminta Node 22).

## Struktur folder
```
src/app/        main.ts (titik masuk), sesi-browser.ts (sesi untuk browser), app.ts (daftar rute), router.ts, session.ts (pemilik data)
src/models/     tipe materi dan pemuat materi
src/services/   aturan tanpa tampilan (penyimpanan, kemajuan, suara speech.ts, efek sound-fx.ts, ...)
src/views/      layar (peta, panduan, pelajaran) dan src/views/soal/ (satu berkas per jenis soal)
src/ui/         dom.ts, ikon.ts, markdown-ringan.ts, panda.ts, komponen.ts (tanpa pengetahuan materi)
src/styles/     tema.ts (SATU-SATUNYA tempat warna dan huruf) dan app.css (hanya var(--nama))
public/data/    materi hasil salinan + ASAL.json
public/sounds/  efek suara wav
tests/          <nama>.test.ts dan tests/data/
tools/          skrip Node: salin-materi.mjs, periksa-materi.mjs
docs/           dokumen proyek
```

## Perintah
| Perintah | Fungsi |
|---|---|
| `npm run dev` | server pengembangan |
| `npm test` | semua tes vitest |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check:data` | periksa materi (`tools/periksa-materi.mjs`) |
| `npm run check` | typecheck + tes + periksa materi |
| `npm run build` | typecheck lalu bangun ke `dist/` |
| `npm run preview` | menjalankan hasil bangun |

## Aturan penulisan
Berkas `kebab-case.ts`, tipe `PascalCase`, fungsi `camelCase`. Semua kode dan tes memakai komentar Indonesia per fungsi. Kunci simpan `cilukata.<nama>.v<N>`.

## Materi (T2)
Materi tidak diedit di sini. Ubah di repo iOS (`/Users/zulkarnaenfhr/Belajar/Mandarin`), lalu jalankan `npm run salin-materi` (opsi `--sumber <folder>`). Skrip hanya membaca repo iOS.
- `tools/salin-materi.mjs` menyalin `course.json`, `course_en.json` (ditulis ringkas dan diberi kolom `key` tiap soal), `kamus_anak.json`, `cerita_vc.json` (fase 3), dua daftar saring (`05-`, `06-` di `public/data/`), dan 4 wav (`public/sounds/`). Ia menulis `public/data/ASAL.json`: commit iOS, tanggal, SHA-256 dan ukuran sumber serta salinan, dan penanda bila berkas sumber belum di-commit.
- `tools/kunci-soal.mjs` berisi rumus `key` (sama dengan `Exercise.contentKey`). Sudah dicocokkan dengan kode Swift untuk semua 11.122 soal; 22 contoh disimpan di `tests/data/kunci-swift.json` sebagai bukti.
- `tools/periksa-materi.mjs` (`npm run check:data`, juga dipanggil tes): jumlah (zh 6/74/634/6.907, en 6/50/423/4.215), id unik, kolom wajib tiap jenis soal, opsi pertama ada dan tidak ganda, key benar, hash cocok dengan `ASAL.json`, header wav.
- Tes: `tests/data/materi.test.ts`.

## Model dan pemuat materi (T3)
- `src/models/app-language.ts`: `AppLanguage` (`'mandarin' | 'english'`) dan `languageInfo()` (berkas kursus, awalan key, kode suara, label romanisasi).
- `src/models/course.ts`: tipe `Course > CourseSection > CourseUnit > Lesson > Exercise` (mengikuti nama kolom JSON), `allLessons`, `isGraded`, `isRecorded`.
- `src/models/learner-name.ts`: `makeLearnerName(nama, hanzi?, pinyinOf?)` dan `applyLearnerName`. Penggantian satu kali jalan lewat satu pola (Hanzi, pinyin, kata "Andi" utuh), jadi nama seperti "Andi Putra" tidak diganti dua kali. Pengubah Hanzi ke pinyin disuntikkan pemanggil; tabel pinyin dibuat di T15.
- `src/services/course-loader.ts`: `loadCourse(bahasa, {learner, filter}, fetcher?)`. Alur: ambil `data/<berkas>.json` (cache per bahasa) lalu periksa bentuk, saring (hook `filter`, diisi `ContentFilter` di T8), lalu ganti nama. Materi asli di cache tidak pernah diubah; ganti nama membuat salinan baru. `key` soal sudah ada di berkas, jadi tidak berubah karena saringan atau nama.
- Tes: `tests/course-loader.test.ts`, `tests/learner-name.test.ts` (memakai materi nyata lewat pengambil palsu, tanpa jaringan).

## Penyimpanan berversi (T4)
- `src/services/key-value-store.ts`: antarmuka `KeyValueStore` (subset `Storage`), `MemoryStorage`, `defaultStorage()` (localStorage bila bisa ditulis, kalau tidak memori), `requestPersistence()` (`navigator.storage.persist()`, tidak pernah melempar galat).
- `src/services/raw-backup.ts`: `keepRawBackup(kunci, store)`. Salinan pertama `<kunci>.rusak` tidak pernah ditimpa; data rusak berikutnya yang berbeda masuk `<kunci>.rusak.terbaru`; isi yang sama tidak disalin dua kali (sama dengan `RawBackup` iOS).
- `src/services/versioned-store.ts`: `VersionedStore<T>({key, version, migrations, validate, storage})` dengan `load()`, `save()`, `clear()`. Bentuk simpan `{ "v": N, "data": ... }`; `migrations[n]` mengubah isi versi n ke n+1; `validate` melengkapi kolom baru (yang opsional) dan menolak isi tak masuk akal. `load()` melapor `status`: `kosong`, `ok`, `dimigrasi`, `rusak`, `lebih-baru`. Data rusak atau dari versi lebih baru disalin dulu, lalu pemanggil memakai nilai bawaan. Migrasi tidak menulis ulang sampai `save`. `save()` gagal (ruang penuh) mengembalikan false, tanpa galat.
- Nama kunci lewat `storageKey(nama)` = `cilukata.<nama>.v1`. Akhiran `.v1` adalah generasi amplop (naik hanya bila bentuk `{v, data}` berubah); versi isi ada di dalam amplop.
- Dipakai oleh `ProgressStore` (T6), pilihan mode dan bahasa (T9), `LibraryStore` (fase 2).
- Tes: `tests/versioned-store.test.ts`, `tests/raw-backup.test.ts`, `tests/key-value-store.test.ts`.

## Penilaian jawaban (T5)
- `src/services/grading.ts`: fungsi murni padanan penilaian di `Course.swift`: `isCorrectChoice` (opsi pertama di data = benar), `isCorrectTiles` (spasi diabaikan, kosong salah), `isMatch`, `correctAnswerText`, `canBecomeReading`, dan `adapted(soal, listeningOff, speakingOff)`.
- `adapted`: soal bicara dilewati (`null`) saat bicara mati; soal dengar diubah menjadi soal pilihan "Apa arti kalimat ini?" bila memenuhi syarat `canBecomeReading`, kalau tidak dilewati. `key` tetap sama.
- Soal bicara dinilai lewat `isCorrectHeard(soal, hasilDengar, penilai)`. Penilai (`SpeechJudge`) disuntikkan; `SpeechGrader` yang sebenarnya dibuat di T15. Jawaban ketik untuk soal bicara (`TypedAnswer` iOS) tidak dibawa: di web soal bicara Mode Anak mati total, tanpa jalur ketik.
- Tes: `tests/grading.test.ts`, pembantu `tests/helpers/materi.ts`, angka acuan Swift di `tests/data/acuan-swift.json`.

## ProgressStore (T6)
- `src/services/progress-store.ts`: `ProgressStore`, `dayKey`, `dayNumber`, `validateProgress`. Disimpan di `cilukata.progress.v1` lewat `VersionedStore` (isi versi 1; kolom baru nanti harus opsional). Setiap perubahan langsung ditulis; bila penulisan gagal `saveOk` menjadi false dan aplikasi tetap jalan.
- Isi: pelajaran selesai (id -> kali), dilompati, XP, XP harian, hari beruntun, buku kesalahan (maks 200), nama (Latin dan Hanzi), bahasa, mode bebas, target harian. Ujian, ulangan kosakata, dan video call (fase 2/3) belum ada; hati tak terbatas (`hearts` selalu penuh).
- Penguncian: `configure(course)` memberi urutan pelajaran yang tampil (sesudah saringan mode). `isUnlocked`, `currentLesson`, `status` ('selesai', 'sekarang', 'terbuka', 'dilewati', 'terkunci'), `lessonsToSkip`, `jump` (hanya pelajaran yang tampil ditandai dilewati, tanpa XP). Pelajaran dikenali lewat `id`, jadi objek pelajaran boleh dibuat ulang.
- Hari beruntun: memakai tanggal "yyyy-MM-dd" menurut zona waktu perangkat (bukan jam), jadi pindah zona tidak memutus; terbang ke zona yang masih "kemarin" tidak menghitung hari dua kali. `recordStudy()` untuk kegiatan tanpa XP; `displayStreak` bernilai 0 bila kemarin tidak belajar.
- `clock` dan `timeZone` bisa diganti untuk tes. `subscribe(fn)` memberi tahu layar tiap ada perubahan.
- `resetAll()` menghapus kemajuan; nama, bahasa, mode bebas, dan target harian tetap (sama dengan iOS).
- Tes: `tests/progress-store.test.ts`.

## LessonRun (T7)
- `src/services/lesson-run.ts`: `LessonRun` (kelas, tanpa tampilan). Sesi: `lesson`, `review`, `warmup`, `exam`, `placement`; hanya `lesson` memberi XP dan menandai selesai (`save` hanya sekali).
- Alur: `answer(benar, progress?)` lalu `advance()`. Jawaban salah pada pelajaran dan latihan menambah satu ulangan di akhir antrean (tiap soal diulang sekali); pemanasan dan ujian tidak mengulang. Kartu materi dan percakapan tuntas lewat `advance()`.
- XP: 10 (5 bila pelajaran sudah pernah selesai) ditambah 5 bila tanpa salah; nilai ulangan dikunci saat sesi dibuka. `accuracy` dibulatkan, 100 bila belum ada jawaban. Tanpa hati: banyak salah tidak menghentikan sesi.
- Buku kesalahan: lewat `ProgressStore.noteAnswer` hanya untuk soal bernilai bukan pasangkan yang punya `key`; benar pada ulangan tidak dihitung; tes penempatan tidak menyentuh buku tetapi `missed` tetap mencatat.
- `skip(dengarMati, bicaraMati)` (tombol "tidak bisa dengar/bicara" saat sesi berjalan) mengubah atau melewati soal sekarang dan sisanya; ujian mengganti dari cadangan. Antrean awal memakai `adapted`; pelajaran yang semua soal dinilainya hilang memakai soal asli.
- `countsForStreak`: pemanggil (layar) memanggil `ProgressStore.recordStudy()` bila true saat sesi selesai.
- Tes: `tests/lesson-run.test.ts`.

## ContentFilter (T8)
- `src/services/content-filter.ts`: `ContentFilter.kids(course)` mengembalikan `{course, report}`; `ContentFilter.hasTrigger(teks)`; `ContentFilter.closedUnits` (11 unit: b18, b21, b26, b59, b60, en-b22, en-b29, en-b30, en-b34, en-b36, en-b41). Urutan pemeriksaan dan teks laporan sama dengan `ContentFilter.swift`.
- Dipakai lewat pemuat: `loadCourse(bahasa, { filter: (c) => ContentFilter.kids(c).course, learner })`. Saringan jalan sebelum nama diganti; materi asli di cache tidak berubah.
- Aturan: unit tertutup dibuang; pelajaran dengan percakapan bermasalah dibuang utuh; soal dengan kata pemicu dibuang; opsi salah, ubin pengecoh, dan pasangan bermasalah dibuang bila sisanya cukup (opsi dan pasangan minimal 2); baris dan contoh bermasalah di kartu dan panduan dibuang; kata pemicu di subjudul dibuang. Pola pemicu memakai `\p{L}` dan lookbehind (flag `iu`).
- Catatan: `public/data/05-daftar-saring-anak.txt` (salinan dokumen iOS) lebih tua dari kode Swift (belum memuat unit b59 dan b60), jadi bukan acuan angka; acuannya keluaran Swift asli di `tests/data/acuan-swift.json`.
- Tes: `tests/content-filter.test.ts`.

## Mode Anak (T9)
- `src/models/app-mode.ts`: `AppMode` (`'belumDipilih' | 'anak' | 'dewasa'`), `isRestricted(mode)`: hanya Dewasa yang tidak dibatasi; belum dipilih diperlakukan sebagai Anak.
- `src/services/mode-store.ts`: `ModeStore` menyimpan pilihan di `cilukata.mode.v1` (`chooseKids()`, `chooseAdult()`, `mode`, `restricted`, `hasChosen`, `subscribe`). Data rusak atau tak dikenal disalin dulu, lalu mode menjadi belum dipilih (Anak). Tanpa PIN: mode bisa diganti bebas (keputusan proyek web). `filterForMode(mode)` memberi saringan untuk `loadCourse` (saringan anak, atau `undefined` untuk Dewasa).
- `src/services/speech-policy.ts`: `speakingOff(mode, adaPengenalan)`: di Mode Anak (dan belum dipilih) soal bicara selalu mati walau browser punya pengenalan ucapan, tanpa jalur ketik; di Dewasa mati hanya bila browser tidak mendukung. Hasilnya diberikan ke `LessonRun` dan `adapted`.
- Bahasa tersimpan di `ProgressStore` (`setLanguage`, `cilukata.progress.v1`), sama dengan iOS.
- Tes: `tests/mode-anak.test.ts`.

## Kerangka layar (T10)
- **Tanpa framework**: layar = fungsi yang menyusun DOM dengan `el()` (`src/ui/dom.ts`). Teks selalu masuk sebagai teks (bukan HTML); satu-satunya `innerHTML` ada di `ikon.ts` dan `panda.ts` untuk SVG tetap buatan sendiri.
- **Router** (`src/app/router.ts`): alamat `#/rute`. `Router(akar, rute, bawaan, win)`; `start()`, `stop()`, `go('/peta')`, `ready` (promise layar terakhir terpasang). Sebuah rute membuat `Layar { el, judul?, destroy? }` (boleh async). Layar lama selalu `destroy()` sebelum yang baru dipasang; pindah alamat saat pemuatan membuang layar yang terlambat. Alamat tak dikenal dan galat punya layar sendiri (dengan tombol "Coba lagi"). Fokus pindah ke `h1` (atau elemen `data-fokus`) setiap layar baru; judul tab ikut berganti.
- **Rute**: `/peta`, `/panduan/:unit`, `/pelajaran/:id` (didaftar di `src/app/app.ts`).
- **Session** (`src/app/session.ts`): pemilik `ProgressStore`, `ModeStore`, suara (`SpeechPort`), efek (`SoundPort`), pengacak, dan materi siap tampil (`course()`: saring menurut mode, ganti nama, `progress.configure`). `listeningOff` = pelajar menekan "tidak bisa dengar" ATAU perangkat tak punya suara bahasa itu; `speakingOff` mengikuti `speech-policy`. Tes memberi penyimpanan memori, pengambil data dari `public/data`, suara dan efek palsu (`tests/helpers/sesi.ts`).
- **Tema**: `src/styles/tema.ts` memuat semua warna (sama dengan `Theme.swift`), warna unit (empat warna bergilir), huruf, dan daftar pasangan kontras (WCAG AA, diuji). `pasangTema()` menulis semuanya sebagai variabel CSS di `<html>`; `app.css` hanya memakai `var(--nama)` (tes menolak kode warna di CSS dan variabel yang tak ada di tema). Huruf bawaan perangkat (tanpa unduhan).
- **Tata letak**: mulai 360 px; isi maksimum 700 px di tengah; mulai 900 px peta jadi dua kolom (daftar 460 px, panel pelajaran di kanan) seperti iPad. Kartu bersudut terlipat dibuat dengan CSS (`.kartu`), ikon dan panda dengan SVG kecil di kode (tanpa gambar).
- Tes: `tests/tema.test.ts`, `tests/router.test.ts`, `tests/ui-dasar.test.ts`, `tests/tata-letak.test.ts`.

## Peta belajar dan panduan unit (T11)
- `src/views/peta.ts` (`petaLayar`): bilah statistik (cincin target harian, hari beruntun, XP), pilihan bahasa, sapaan panda untuk pelajar baru, kartu tiap Bagian (kemajuan, tingkat CEFR, "Mulai dari bagian ini" untuk bagian bertingkat yang masih terkunci), spanduk unit yang menempel (`position: sticky`), kartu pelajaran (status Selesai/Sekarang/Terbuka/Dilewati/Terkunci, kata yang diintip), dan bilah "Main" di bawah. Peringatan bila perangkat tak punya suara bahasa belajar.
- Panel mulai (`src/views/mulai-pelajaran.ts`): satu elemen `<aside>`; CSS menjadikannya lembar bawah di layar sempit (`role="dialog"`, Esc menutup, fokus kembali ke kartu) dan kolom kanan di layar >= 900 px. Pelajaran terkunci menawarkan "Lompat ke sini" dengan konfirmasi (`src/ui/dialog.ts`, `tanya()`); lompat memakai `ProgressStore.jump` (pelajaran yang dilewati tanpa XP).
- Peta dibuat ulang bila kemajuan berubah (`progress.subscribe`), gulir dipertahankan. Peta membuka di pelajaran "Sekarang" (kecuali pelajar baru). Mengganti bahasa memanggil `session.setLanguage` lalu memuat ulang rute.
- Yang belum ada di peta karena fase 2: kartu tes penempatan, ujian akhir unit, tombol buku kesalahan, ulangan kosakata.
- `src/views/panduan.ts` (`panduanLayar`, rute `/panduan/:unit`): spanduk berwarna unit, kartu panduan (markdown ringan) dan contoh dengan tombol suara. Unit yang tidak ada (mis. unit tertutup di Mode Anak) menampilkan keterangan.
- `src/views/bantu-unit.ts`: `cariUnit`, `cariPelajaran`, `kataIntip`. Tes: `tests/peta.test.ts`.

## Layar soal: kartu materi, pilihan, dengar (T12)
- `src/views/pelajaran.ts` (`pelajaranLayar`, rute `/pelajaran/:id`): memegang satu `LessonRun` untuk satu pelajaran. Alur: tampil soal -> (soal bernilai) Periksa -> panel benar/salah (`umpan-balik.ts`) -> Lanjut -> ... -> `hasil.ts`. Pasangkan, kartu materi, dan percakapan memakai tombol "Lanjut" langsung (pasangkan dihitung benar, seperti iOS). Pelajaran tak ada atau masih terkunci memberi layar keterangan dengan tombol ke peta. Tombol x menanyakan "Keluar dulu?" (`tanya`). Tombol "Lagi tidak bisa dengar/bicara" memanggil `LessonRun.skip` dan menyalakan `session.userListeningOff/userSpeakingOff` selama halaman terbuka (iOS: 1 jam; pengaturan tetap di Profil, T16).
- Kemajuan (XP, selesai, hari beruntun) disimpan saat layar hasil muncul, bukan saat "Lanjut" ditekan (iOS menyimpan di "Lanjut"), supaya tidak hilang bila peramban ditutup di layar hasil. `LessonRun.save` tetap hanya sekali.
- Tampilan soal: satu berkas per jenis di `src/views/soal/` (`info.ts`, `pilihan.ts` untuk pilihan dan dengar, ...), dipilih `buatTampilanSoal` (`index.ts`). Antarmuka bersama di `soal/tipe.ts`: `TampilanSoal { el, periksa(), destroy() }`; soal melapor jawabannya lewat `ctx.ubahDraf({siap, benar, jawabanBenar})`, memakai `ctx.tunda` (pewaktu yang dibatalkan saat soal berganti) dan `ctx.acak` (pengacak sesi). Jenis soal tanpa tampilan melempar galat jelas; tes memeriksa semua jenis di materi.
- Pilihan: opsi pertama di data benar, urutan diacak; empat opsi pendek (<= 6 huruf) dua kolom. Sesudah Periksa: benar hijau bertanda centang, pilihan salah merah bertanda silang, sisanya nonaktif; teks "Benar"/"Salah" tersembunyi untuk pembaca layar. Fokus pindah ke judul panel umpan balik.
- Dengar: dua tombol suara (normal, pelan), dibacakan otomatis 0,4 detik setelah muncul. Bila perangkat tak punya suara bahasa belajar, `Session.listeningOff` benar dan `LessonRun` memakai `adapted` (soal dengar menjadi "Apa arti kalimat ini?" atau dilewati).
- Tes: `tests/pelajaran.test.ts` dengan pembantu `tests/helpers/main-soal.ts` (membuka alamat, `sesiKecil` untuk kursus buatan, `jawab` memainkan satu soal lewat DOM).
- Router: `hashchange` untuk alamat yang sama dengan layar sekarang diabaikan; `muatUlang()` memaksa membuat ulang.

## Layar soal: susun, pasangkan, percakapan, umpan balik (T13)
- `soal/susun.ts`: bank ubin (jawaban + pengecoh, diacak) dan area susunan. Ketuk ubin bank memasukkannya (ubin bank menjadi "hantu": tak terlihat dan nonaktif, tetapi tempatnya tetap), ketuk ubin di susunan mengeluarkannya. Ubin kembar tetap dua objek berbeda. Penilaian lewat `isCorrectTiles` (spasi diabaikan). Sesudah Periksa ubin terkunci (hijau/merah) dan jawaban benar dibacakan 0,55 detik kemudian (Hanzi, atau kalimat di kursus Inggris). Area susunan `aria-live="polite"`.
- `soal/pasangkan.ts`: dua kolom acak; satu pilihan per kolom; cocok = hijau bertanda centang, terkunci, lalu redup setelah 0,5 detik, bunyi `match`; salah = merah bertanda silang 0,5 detik, bunyi `wrong`; pesan di wilayah `role="status"` untuk pembaca layar. Tidak ada langkah Periksa: Lanjut aktif setelah semua berpasangan, lalu dicatat benar (`LessonRun.answer(true)` + bunyi `correct`), tanpa ulangan dan tanpa buku kesalahan.
- `soal/percakapan.ts`: baris muncul satu per satu ("Baris berikutnya (n/m)", dibacakan), "Putar semua" membuka semuanya dan membacakan berurutan, sakelar Pinyin/Cara baca dan Arti, tiap gelembung bisa diketuk untuk didengar. Tokoh utama (`session.speaker`, ikut nama pelajar) di kanan; bila ia tidak ikut bicara, pembicara pertama di kiri dan lainnya di kanan. Warna avatar tetap per nama (`warnaAvatar`, enam warna di `tema.ts` dan lolos kontras).
- `soal/bicara.ts`: soal bicara sementara (penilaian ucapan di T15). Di Mode Anak dan di browser tanpa pengenalan ucapan soal ini dibuang `adapted`, jadi hampir tak pernah tampil; bila tetap tampil (pelajaran yang semua soal nilainya hilang) hanya bacaan keras tanpa nilai, jawabannya dicatat benar. Tombol "Lagi tidak bisa bicara" sudah ada.
- `soal/index.ts`: `PEMBUAT` bertipe `Record<ExerciseType, ...>`, jadi jenis soal baru tanpa tampilan tidak lolos typecheck; tes juga membandingkan dengan jenis di materi (info, choice, listen, build, match, dialog, speak).
- Panel umpan balik (`umpan-balik.ts`): benar = pujian acak ("Nah, ketahuan!", "Kena!", "Tepat.", "Pas."), salah = "Hampir. Nanti kita coba lagi." (akan diulang) atau "Belum kena. Ini jawabannya." (sudah ulangan), jawaban benar, penjelasan (markdown), panda senang/berpikir, fokus ke judul, teks "Benar."/"Salah." tersembunyi untuk pembaca layar.
- Tes: `tests/soal.test.ts`, termasuk menggambar semua 11.122 soal, dan memainkan pelajaran lewat DOM (tiap 5 pelajaran di Dewasa, tiap 7 pelajaran di Mode Anak tanpa suara). `SEMUA_PELAJARAN=1 npm test` memainkan seluruh 1.057 pelajaran dan 580 pelajaran Mode Anak (sekitar 12 detik).

## Suara bawaan, efek wav, tombol putar ulang (T14)
- `src/services/speech.ts` (`SpeechService`, mengikuti `SpeechPort`): memakai `speechSynthesis` perangkat (tanpa unduhan, tanpa server). `pilihSuara(daftar, bahasa)` memilih suara: kode persis (zh-CN/en-US) didahulukan, "zh_CN" Android dikenali, suara Kanton (zh-HK, yue) tidak pernah dipakai untuk Mandarin, suara bawaan perangkat sedikit didahulukan. Kecepatan normal 0,9 dan pelan 0,55. Bahasa bacaan: teks berHanzi selalu `zh-CN`, selain itu bahasa yang sedang dipelajari.
- Daftar suara dimuat belakangan di banyak browser: `ready()` selesai saat daftar ada, saat `voiceschanged`, atau setelah batas 1,5 detik. Sebelum siap `hasVoice` menjawab "ada" (jangan menuduh dulu); daftar yang sama sekali kosong juga dianggap ada karena sebagian browser tetap bisa bicara. Hanya daftar yang berisi tetapi tanpa bahasa itu yang dianggap "tidak ada suara".
- Aturan ketukan pengguna (iOS Safari): `unlock()` membunyikan ucapan senyap sekali; `buatSesiBrowser().pasangPembukaSuara()` memasangnya pada ketukan/tombol pertama (`pointerdown`, `keydown`, `touchend`, fase tangkap) dan melepasnya sesudahnya. Tombol putar ulang selalu dari ketukan, jadi selalu boleh bunyi; bacaan otomatis saat soal muncul bisa belum bunyi sebelum ketukan pertama.
- `src/services/sound-fx.ts` (`SoundFX`): empat efek (`correct`, `wrong`, `match`, `complete`) dari `public/sounds/*.wav`, dimuat di awal, volume sama dengan iOS. Tidak bunyi bila `session.soundEffectsOn` mati atau pelajar tidak bisa mendengar; galat putar otomatis diabaikan.
- `src/app/sesi-browser.ts` (`buatSesiBrowser`): menyusun `Session` dengan `localStorage`, `SpeechService`, dan `SoundFX`; semua bahan bisa diganti tiruan di tes. `src/app/main.ts` memakainya.
- Tanpa suara Mandarin: `Session.voiceMissing` benar, `listeningOff` benar, `LessonRun` memakai `adapted` (soal dengar menjadi "Apa arti kalimat ini?" atau dilewati). Peta menampilkan peringatan (`.peringatan`) setelah `speech.ready()`; layar pelajaran menampilkan toast sekali per kunjungan (`Session.voiceWarningShown`). Teks di `src/views/peringatan-suara.ts` (ada teks khusus bila browser tak punya mesin suara: `SpeechPort.supported`).
- Tombol putar ulang: `tombolSuara` di `src/ui/komponen.ts` (ukuran, `pelan` bertulisan "Pelan" bila cukup besar). Ada di kartu materi dan panduan (`ui/contoh.ts`, Hanzi saja di kursus Mandarin), kartu soal berisi audio (`soal/umum.ts`), soal dengar (normal dan pelan, `soal/pilihan.ts`), dan gelembung percakapan (ketuk). Pengaturan efek suara dan jenis suara di Profil dikerjakan di T16.
- Tes: `tests/suara.test.ts` (mesin suara dan pemutar palsu; berkas wav dicek ada).
