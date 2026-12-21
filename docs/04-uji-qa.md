HASIL: GAGAL

# Uji QA perilaku nyata, Cilukata Web (21 Des 2026)

Gagal karena satu bug sedang: kemajuan bisa hilang bila aplikasi terbuka di dua tab. Alur utama lain yang dicoba berjalan benar.

## Cara uji
- Situs terbit https://cilukata-web.vercel.app, versi `05dd60409cf7` (sama dengan `dist/` lokal).
- Google Chrome terpasang, headless lewat CDP, profil sementara. Lebar 375 px, sebagian 360x640, 740x360, dan 1280x850. Skrip ada di folder sementara di luar repo.
- `npm run check`: typecheck bersih, 137 berkas, **817 tes lulus**, `periksa-materi: semua baik`.
- `npm run uji:offline`: **16 dari 16 LULUS**.
- Galat atau peringatan konsol selama skrip perilaku: tidak ada yang tercatat.

## Bug (urut tingkat)

### 1. SEDANG: dua tab saling menimpa, kemajuan hilang
- Langkah: buka situs di tab A dan tab B. Di tab A selesaikan satu pelajaran. Pindah ke tab B (belum dimuat ulang), buka Profil, ketuk "Efek suara". Muat ulang tab A.
- Harapan: pelajaran dan XP dari tab A tetap ada.
- Kenyataan: `cilukata.progress.v1` sesudah tab A: `{"xp":160,"selesai":9}`. Sesudah tab B mengganti satu pengaturan: `{"xp":145,"selesai":8}`. Tab A yang dimuat ulang menampilkan 145. Tidak ada peringatan.
- Penyebab yang diduga: tiap tab menyimpan seluruh data dari memorinya sendiri dan tidak mendengar event `storage` (tidak ada di `src/`). Berkas: `src/base/security/versioned-store.service.ts`, `src/service/progress-store.service.ts`. `library-store` dan `mode-store` diduga sama (penimpaan kartu tidak dicoba).

### 2. KECIL: Mode Anak tidak berlaku di tab lain yang sudah terbuka
- Langkah: dua tab dalam Mode Dewasa. Di tab B pilih Mode Anak. Di tab A, tanpa muat ulang, buka Video Call.
- Harapan: tab A ikut Mode Anak.
- Kenyataan: tersimpan `{"mode":"anak"}`, tetapi tab A masih menampilkan "Obrolan bebas". Sesudah muat ulang baru hilang.
- Berkas: `src/service/mode-store.service.ts` (akar yang sama dengan bug 1).

### 3. KECIL: pemakaian pertama tidak menanyakan mode, beda dari iOS
- Langkah: buka situs dengan profil browser baru.
- Harapan: seperti iOS (`ModePickerView`, "Siapa yang main?", tidak bisa dilewati).
- Kenyataan: langsung ke peta dalam Mode Anak. Pemberitahuan hanya ada di Profil ("Kamu belum memilih mode, jadi dipakai Mode Anak"). Orang dewasa bisa tidak tahu materinya disaring. Perbedaan ini tidak tertulis di bagian "Perbedaan".
- Berkas: `src/app/`.

### 4. KECIL: tombol atau geser "kembali" membuang pelajaran tanpa bertanya
- Langkah: mulai pelajaran, kerjakan sampai 23%, tekan kembali di browser, lalu maju lagi.
- Harapan: ditanya "Keluar dulu?" seperti tombol tutup.
- Kenyataan: langsung ke `#/peta`. Saat maju, pelajaran mulai dari 0%.
- Berkas: `src/main/belajar/pelajaran/pelajaran.page.tsx`, router.

### 5. KECIL: layar telepon di ponsel miring sangat sempit
- Langkah: ukuran 740x360, buka `#/panggilan/wangming/b4/1`.
- Harapan: kalimat tokoh dan perintah "Katakan: ..." terbaca.
- Kenyataan: hanya baris Hanzi yang terlihat. Pinyin, arti, dan "Katakan" harus digulir di kotak setinggi kira-kira satu baris kartu, karena tombol di bawah memakan tempat.
- Berkas: CSS di `src/main/panggilan/layar/`.

## Kriteria

| Kriteria | Hasil | Bukti |
|---|---|---|
| K1 bahasa dan Mode Anak tersimpan | LULUS | Ganti Inggris dan Mandarin, Dewasa dan Anak; muat ulang: `145/30 ... En` tetap. Catatan: bug 2 dan 3. |
| K2 peta dan penguncian | LULUS | Pelajaran berikutnya terbuka sesudah selesai. `#/pelajaran/b14d1`: "Pelajaran masih terkunci". `#/ujian/b3`: "Ujian belum terbuka". Lompat lewat tes penempatan menandai "Dilewati". Tombol lompat di peta tidak dicoba manual. |
| K3 semua jenis soal | LULUS | Materi, pilihan, dengar, cocokkan, susun, percakapan, bicara dimainkan (Mandarin dan Inggris). Mikrofon ditolak: "soal bicara dilewati. Nilaimu tidak berkurang." |
| K4 XP, hari beruntun, hasil | LULUS | Pelajaran pertama: `xp:10, streak:1`, salah jawab tercatat di `mistakes` dan diulang. Pergantian hari hanya lewat tes otomatis. |
| K5 suara | TIDAK BISA DIUJI (bunyinya) | `speechSynthesis.speak` menerima teks yang cocok dengan jawaban (西, 马, 骂, 麻). Suara yang benar-benar terdengar tidak bisa diperiksa. |
| K6 saringan Mode Anak | LULUS | Peta 580 pelajaran. `一夜情` ada di Dewasa; di Anak "Belum ketemu" dan URL-nya "Kata ini tidak ada". Obrolan bebas tertutup lewat URL. Soal bicara tidak muncul. Catatan: bug 2. |
| K7 simpan, atur ulang | GAGAL | Satu tab lulus (muat ulang, atur ulang `xp:0`, ekspor 8,8 kB, impor kembali `xp:85, n:5, mis:11`, kartu dan babak cerita kembali). Gagal di dua tab: bug 1. |
| K8 PWA offline | LULUS | uji:offline 16/16; situs terbit: `installabilityErrors []`, 20 berkas di cache, muat ulang offline tetap tampil. Pasang ke layar utama di perangkat: tidak bisa diuji. |
| K9 tata letak | LULUS | 17 rute di 360x640, 1280x850, 740x360: tidak terdeteksi gulir samping atau teks terpotong. Tangkapan layar sebagian dilihat. Catatan: bug 5. |
| K10 fase 2 | LULUS | Cari kamus, detail aksara, menjiplak 人 dengan sentuhan tiruan ("Selesai. 1 goresan meleset."), kartu simpan dan ulas, buku kesalahan dan latihannya, ujian 70% "Belum lulus", tes penempatan sampai saran, ulangan 10 kartu. Pengingat: tidak bisa diuji. |
| Video Call (fase 3) | LULUS | Telepon topik sampai "+12 XP"; cerita babak 1 lalu "Lanjut babak 2 dari 5"; obrolan bebas Dewasa; muat ulang dan kembali di tengah panggilan aman. |

## Kasus khusus yang aman
- Kosong, salah, HTML, 3.000 huruf, emoji di kamus dan jawaban telepon: tidak merusak.
- Impor berkas kosong, sampah, `[]`, tipe salah, 30 MB, versi lebih baru: semua ditolak dengan pesan jelas, data tidak berubah.
- Rute tidak dikenal, id ngawur, dan URL rusak: halaman pesan, tidak blank.

## Data pribadi di berkas terbit
Tidak ditemukan nama, email, jalur `/Users/`, token, atau alamat Supabase di `dist/`. `.env.local` dan `.vercel/` di situs: 404. Source map di situs: 403. `data/ASAL.json` terbuka dan memuat hash commit serta jalur relatif berkas repo iOS (bukan data pribadi).

## Tidak bisa diuji
Suara terdengar; mikrofon dan pengenalan ucapan nyata (hanya jalur ditolak); Safari iPhone, Android fisik, Firefox; pasang ke layar utama; notifikasi pengingat; pembaca layar; menggores dengan jari; hari beruntun lintas hari nyata.

## Catatan, bukan bug web
- Kamus Mode Anak masih menampilkan 酒 dan 啤酒. Daftar saring iOS (`kamus_anak.json`) juga tidak memblokirnya. Perlu keputusan owner bila ingin diubah.
- Tanda "Selesai" pada Obrolan bebas ikut tampil di kursus lain. Penyimpanan iOS juga satu himpunan (dibaca dari kode, tidak dijalankan).
- `docs/04-uji.md` (T22) menyebut atur ulang tidak menghapus catatan menulis, padahal kode dan teks layar menghapusnya (disengaja).
- README masih menyebut fase 3 belum diterbitkan, padahal situs sudah memuatnya.
