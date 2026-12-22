// Naskah dua video.
//
// PROMOSI (lanskap 1920x1080, panggung iklan.html): tiap adegan punya `id` (letak perangkatnya ada di iklan.html),
// teks, dan isi layar tiap perangkat. Klipnya dari rekam-iklan.mjs. `dari`/`sampai` berupa detik di dalam klip atau
// "penanda+detik"; `durasi` = lamanya di video (bawaan: sampai adegan habis); rekaman yang lebih panjang dipercepat
// sedikit, yang lebih pendek ditahan di gambar terakhir. `suara: true` = efek suara aplikasi dari klip itu dipakai.
//
// TUTORIAL (tegak 1080x1920, panggung panggung.html): tiap adegan bertipe "kartu" atau layar HP hasil rekaman
// (klip dari rekam.mjs).

/** Promosi (target 40-60 detik). */
export const PROMOSI = [
  { id: 'pembuka', durasi: 4.4, teks: { sapa: 'Hai, aku Momo!', isi: 'Ada kata yang ngumpet. Yuk, intip!', chips: ['Aplikasi belajar bahasa', 'Untuk usia 11–13 dan dewasa'] } },
  { id: 'perangkat', durasi: 5.6,
    teks: { posisi: 'atas', kicker: 'Satu aplikasi web', judul: 'Belajar di layar mana pun', isi: 'Buka di browser HP, tablet, atau laptop' },
    layar: {
      laptop: [{ klip: 'lpPeta', dari: 'buka-1.4' }],
      tablet: [{ klip: 'tbPeta', dari: 'buka-1.9' }],
      hp1: [{ klip: 'hpPeta', dari: 0.8 }],
    } },
  { id: 'bahasa', durasi: 6.4,
    teks: { posisi: 'atas', kicker: 'Pilih bahasamu', judul: 'Tiga bahasa, satu aplikasi', label: ['Mandarin', 'Inggris', 'Jepang<small>Hiragana sampai N1</small>'], catatan: 'N2 dan N1 masih beta' },
    layar: {
      hp1: [{ klip: 'hpMandarin', dari: 'soal+0.2', suara: true }],
      hp2: [{ klip: 'hpInggris', dari: 'soal-0.4' }],
      hp3: [{ klip: 'hpJepang', dari: 'soal-1' }],
    } },
  { id: 'pelajaran', durasi: 7.6,
    teks: { posisi: 'kiri', kicker: 'Pelajaran', judul: 'Pendek, seru,<br>langsung tahu hasilnya', lebar: true, isi: 'Dengarkan, pilih, pasangkan, lalu kumpulkan XP.', chips: ['Suara', 'Pasangkan', 'XP'] },
    layar: { hp1: [
      { klip: 'hpPelajaran', dari: 'dengar+0.5', sampai: 'dengar2-0.6', durasi: 3.4, suara: true },
      { klip: 'hpPelajaran', dari: 'pasang+0.6', sampai: 'pasang+4.6', durasi: 2.2, suara: true },
      { klip: 'hpPelajaran', dari: 'hasil', sampai: 'hasil+2', suara: true },
    ] } },
  { id: 'kamus', durasi: 5,
    teks: { posisi: 'kiri', kicker: 'Kamus', judul: 'Ketemu kata baru?<br>Cari di sini', isi: 'Kamus Mandarin: cari pakai Hanzi, pinyin, atau bahasa Indonesia.' },
    layar: { tablet: [{ klip: 'tbKamus', dari: 'ketik-0.5', sampai: 'detail+2' }] } },
  { id: 'menulis', durasi: 6.4,
    teks: { posisi: 'kanan', kicker: 'Menulis aksara', judul: 'Lihat goresannya,<br>lalu tulis sendiri', isi: 'Ikuti urutan goresan pakai jari atau tetikus.' },
    layar: { tablet: [
      { klip: 'tbMenulis', dari: 'lihat+0.3', sampai: 'lihat+3.6', durasi: 2.2 },
      { klip: 'tbMenulis', dari: 'jiplak+0.5', sampai: 15.8, suara: true },
    ] } },
  { id: 'panggilan', durasi: 8.6,
    teks: { posisi: 'kiri', kicker: 'Video Call', judul: 'Latihan ngobrol<br>bareng Momo', isi: 'Jawab dengan mengetik. Teman bicaranya berskenario, bukan orang sungguhan.', chips: ['Tanpa kamera'] },
    layar: { laptop: [
      { klip: 'lpPanggilan', dari: 'hub+0.3', sampai: 'hub+1.7', durasi: 1.4 },
      { klip: 'lpPanggilan', dari: 'giliran+0.6', sampai: 'kirim0+2', durasi: 4.2, suara: true },
      { klip: 'lpPanggilan', dari: 'ketik1', sampai: 'kirim1+2', suara: true },
    ] } },
  { id: 'anak', durasi: 4.2,
    teks: { posisi: 'kiri', kicker: 'Mode Anak', judul: 'Dibuat ramah<br>untuk usia 11–13', lebar: true, isi: 'Isi dipilihkan, dan mikrofon tidak pernah dipakai.' },
    layar: { hp1: [{ klip: 'hpMode', dari: 'pilih-1.5', sampai: 'peta+2' }] } },
  { id: 'pasang', durasi: 5.4,
    teks: { posisi: 'kiri', judul: 'Siap diajak belajar<br>kapan saja', lebar: true, baris: ['Bisa dipasang ke layar utama', 'Kemajuan tersimpan di perangkatmu, tanpa akun', 'Sesudah dibuka sekali, pelajaran utama bisa tanpa internet'], catatan: 'Kamus dan Jepang N4–N1 tersimpan sesudah pernah dibuka.', ikonLayar: true },
    layar: { hp1: [{ klip: 'hpPeta', dari: 0.5 }] } },
  { id: 'penutup', durasi: 5.4,
    teks: { judul: 'Yuk, intip bareng Momo!', alamat: 'cilukata-web.vercel.app', isi: 'Buka di browser HP, tablet, atau laptop' },
    layar: {
      laptop: [{ klip: 'lpPeta', dari: 'buka+1.5' }],
      tablet: [{ klip: 'tbMenulis', dari: 'lihat+4' }],
      hp1: [{ klip: 'hpMode', dari: 'peta+0.5', sampai: 'peta+1.5' }],
    } },
];

/** Tutorial (target 2-3,5 menit). `nomor` = nomor langkah; `ket` = teks yang dibaca selama potongan itu. */
export const TUTORIAL = [
  { kartu: 'judulTutorial', durasi: 4 },
  { kartu: 'alamat', nomor: 1, durasi: 7, bunyi: 'match' },

  { nomor: 2, judul: 'Pilih mode', bagian: [
    { klip: 'mode', dari: 'layar', durasi: 3.8, ket: 'Siapa yang main? Ada mode Anak (11–13) dan Dewasa.' },
    { klip: 'mode', dari: 'pilih', ket: 'Kita coba Anak: mikrofon tidak dipakai. Bisa diganti di Profil.' },
  ] },

  { nomor: 3, judul: 'Pilih bahasa', bagian: [
    { klip: 'bahasa', dari: 'inggris', sampai: 'mandarin', ket: 'Di atas peta: Mandarin, Inggris, atau Jepang (Dasar sampai N3; N2, N1 beta).' },
    { klip: 'bahasa', dari: 'mandarin', ket: 'Kemajuan tiap bahasa tersimpan sendiri. Kita lanjut Mandarin.' },
  ] },

  { nomor: 4, judul: 'Mulai pelajaran', bagian: [
    { klip: 'pelajaran', dari: 'peta', sampai: 'materi', ket: 'Di peta belajar, ketuk pelajaran pertama, lalu Mulai.' },
    { klip: 'pelajaran', dari: 'materi', ket: 'Baca materinya, lalu ketuk Lanjut.' },
  ] },

  { nomor: 5, judul: 'Jawab soal', bagian: [
    { klip: 'pelajaran', dari: 'dengar', ket: 'Dengarkan, pilih jawaban, ketuk Periksa, lalu Lanjut.' },
    { klip: 'pelajaran', dari: 'salah', ket: 'Salah tidak apa-apa: jawaban benar ditunjukkan, soalnya muncul lagi nanti.' },
    { klip: 'pelajaran', dari: 'pasang', ket: 'Soal memasangkan: ketuk kiri, lalu pasangannya di kanan.' },
    { klip: 'pelajaran', dari: 'hasil', durasi: 4.5, ket: 'Selesai! Lihat XP, akurasi, dan waktumu.' },
  ] },

  { nomor: 6, judul: 'Ulang yang sulit', bagian: [
    { klip: 'ulang', dari: 'buku', sampai: 'ulangan', ket: 'Tombol Kesalahan menyimpan soal yang pernah salah. Ketuk Latihan untuk mengulang.' },
    { klip: 'ulang', dari: 'ulangan', sampai: 'kartu+7.2', durasi: 6.8, ket: 'Ulangan kosakata: ingat katanya, lalu pilih Lupa, Sulit, atau Ingat.' },
  ] },

  { nomor: 7, judul: 'Pakai kamus', bagian: [
    { klip: 'kamus', dari: 0.6, sampai: 'detail', ket: 'Tab Kamus: cari pakai Hanzi, pinyin, atau bahasa Indonesia.' },
    { klip: 'kamus', dari: 'detail', sampai: 'huruf', ket: 'Ketuk hasilnya: ada arti, suara, dan contoh kalimat.' },
    { klip: 'kamus', dari: 'huruf', durasi: 4, ket: 'Tiap aksara punya urutan goresannya.' },
  ] },

  { nomor: 8, judul: 'Latihan menulis', bagian: [
    { klip: 'menulis', dari: 'daftar', sampai: 'lihat', ket: 'Tab Menulis: ketuk aksara yang mau dilatih.' },
    { klip: 'menulis', dari: 'lihat', durasi: 3.6, ket: 'Lihat: perhatikan urutan goresannya.' },
    { klip: 'menulis', dari: 'jiplak', durasi: 4.4, ket: 'Jiplak: ikuti bayangannya dengan jari.' },
    { klip: 'menulis', dari: 'ingatan', durasi: 4.6, ket: 'Dari ingatan: tulis tanpa bayangan.' },
    { klip: 'kana', dari: 'daftar', sampai: 'jiplak+11.6', durasi: 9, ket: 'Di kursus Jepang, latihan kana dan kanji juga bertahap seperti ini.' },
  ] },

  { nomor: 9, judul: 'Video Call', bagian: [
    { klip: 'panggilan', dari: 'hub', sampai: 'tokoh', durasi: 4.4, ket: 'Ngobrol dengan tokoh berskenario, bukan orang sungguhan. Tanpa kamera.' },
    { klip: 'panggilan', dari: 'tokoh', sampai: 'giliran', ket: 'Pilih teman bicara, lalu topiknya. Teleponnya berdering.' },
    { klip: 'panggilan', dari: 'giliran', sampai: 'ketik', ket: 'Dengarkan temanmu. Bingung? Ketuk Bantuan, lalu Pakai.' },
    { klip: 'panggilan', dari: 'ketik', ket: 'Bisa juga diketik. Pinyin tanpa tanda nada pun diterima.' },
    { klip: 'panggilanJa', dari: 'ketik', ket: 'Bahasa Jepang juga bisa: ketik pakai romaji, lalu Kirim.' },
    { klip: 'mikrofon', dari: 'mode', sampai: 'mik', durasi: 5.6, ket: 'Mikrofon hanya ada di Mode Dewasa. Ganti modenya di Profil.' },
    { klip: 'mikrofon', dari: 'mik', sampai: 'tunggu', ket: 'Suaramu bisa dikirim ke server browser. Kalau setuju, ketuk mikrofon.' },
    { klip: 'mikrofon', dari: 'tunggu', sampai: 'dengar', durasi: 4.6, ket: 'Kalau browser minta izin mikrofon, izinkan. Lalu tunggu...' },
    { klip: 'mikrofon', dari: 'dengar', sampai: 'terkirim+2', ket: 'Muncul "Mendengarkan"? Bicaralah. Jawabanmu terkirim sendiri.' },
  ] },

  { nomor: 10, judul: 'Profil dan cadangan', bagian: [
    { klip: 'profil', dari: 'atas', sampai: 'simpan', ket: 'Di Profil ada bahasa, statistik, mode, dan pengaturan.' },
    { klip: 'profil', dari: 'simpan', sampai: 'pulih', ket: 'Kemajuan hanya ada di browser ini. Simpan berkas cadangan.' },
    { klip: 'profil', dari: 'pulih', sampai: 'pengingat', ket: 'Memulihkan: ketuk Pulihkan dari berkas, pilih berkasnya, lalu setujui.' },
    { klip: 'profil', dari: 'pengingat', durasi: 5, ket: 'Pengingat harian hanya muncul selama halaman Cilukata masih terbuka.' },
  ] },

  { nomor: 11, judul: 'Pasang di layar utama', bagian: [
    { klip: 'pasang', dari: 'petunjuk', durasi: 4.6, ket: 'Di iPhone atau iPad, petunjuk pasang muncul di atas peta.' },
  ] },
  { kartu: 'pasangIphone', nomor: 11, durasi: 7.2 },
  { kartu: 'penutup', durasi: 4.2, bunyi: 'complete' },
];
