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

/** Tutorial (target 90-120 detik). `nomor` = nomor langkah. */
export const TUTORIAL = [
  { kartu: 'judulTutorial', durasi: 3.5 },
  { kartu: 'alamat', nomor: 1, durasi: 5.5, bunyi: 'match' },
  { nomor: 2, judul: 'Pilih mode', bunyi: 'match', bagian: [
    { klip: 'mode', dari: 0.4, sampai: 'peta', durasi: 3.8, ket: 'Anak (11–13) atau Dewasa. Bisa diganti di Profil.' },
    { klip: 'mode', dari: 'peta', sampai: 9.6, durasi: 3.8, ket: 'Ini peta belajarmu' },
  ] },
  { kartu: 'pasangIphone', nomor: 3, durasi: 7.5, bunyi: 'match' },
  { kartu: 'pasangAndroid', nomor: 3, durasi: 7.5 },
  { nomor: 4, judul: 'Pilih bahasa', bunyi: 'match', bagian: [
    { klip: 'inggris', dari: 0.2, sampai: 'ganti', durasi: 2.2, ket: 'Di atas peta: Mandarin atau Inggris' },
    { klip: 'inggris', dari: 'ganti', sampai: 'buka-0.3', durasi: 3.6, ket: 'Kemajuan tiap bahasa tersimpan sendiri' },
  ] },
  { nomor: 5, judul: 'Kerjakan pelajaran', bunyi: 'match', bagian: [
    { klip: 'pelajaran', dari: 0.3, sampai: 'materi', durasi: 3.4, ket: 'Ketuk pelajaran, lalu ketuk Mulai' },
    { klip: 'pelajaran', dari: 'materi', sampai: 'dengar', durasi: 4, ket: 'Baca materinya, dengar contohnya' },
    { klip: 'pelajaran', dari: 'dengar', sampai: 'dengar2', durasi: 5.6, ket: 'Pilih jawaban, ketuk Periksa, lalu Lanjut' },
    { klip: 'pelajaran', dari: 'pasang', sampai: 'hasil', durasi: 4.6, ket: 'Pasangkan yang cocok' },
    { klip: 'pelajaran', dari: 'hasil', sampai: 'hasil+2.8', durasi: 3.2, ket: 'Selesai! XP dan akurasimu muncul' },
  ] },
  { nomor: 6, judul: 'Pakai kamus', bunyi: 'match', bagian: [
    { klip: 'kamus', dari: 0.4, sampai: 'detail-0.4', durasi: 4.6, ket: 'Buka tab Kamus, ketik kata yang dicari' },
    { klip: 'kamus', dari: 'detail-0.4', sampai: 'huruf', durasi: 4.4, ket: 'Ketuk hasilnya: arti, suara, contoh' },
    { klip: 'kamus', dari: 'huruf', sampai: 'huruf+6', durasi: 3.8, ket: 'Tiap aksara punya urutan goresan' },
  ] },
  { nomor: 7, judul: 'Menulis Hanzi', bunyi: 'match', bagian: [
    { klip: 'menulis', dari: 'daftar', sampai: 'lihat', durasi: 2.6, ket: 'Tab Menulis (kursus Mandarin): pilih aksara' },
    { klip: 'menulis', dari: 'lihat', sampai: 'jiplak', durasi: 4.4, ket: 'Lihat: perhatikan urutan goresan' },
    { klip: 'menulis', dari: 'jiplak', sampai: 16.6, durasi: 6.4, ket: 'Jiplak: ikuti bayangannya pakai jari' },
  ] },
  { nomor: 8, judul: 'Video Call', bunyi: 'match', bagian: [
    { klip: 'panggilan', dari: 0.4, sampai: 'dering', durasi: 4.6, ket: 'Pilih teman bicara, lalu pilih topik' },
    { klip: 'panggilan', dari: 'dering', sampai: 'bantuan0-0.4', durasi: 3.6, ket: 'Tunggu tersambung, baca kalimatnya' },
    { klip: 'panggilan', dari: 'bantuan0-0.4', sampai: 'bantuan1+3.6', durasi: 7, ket: 'Bingung? Ketuk Bantuan, lalu Pakai. Bisa juga diketik.' },
  ] },
  { nomor: 9, judul: 'Profil dan cadangan', bunyi: 'match', bagian: [
    { klip: 'profil', dari: 0.4, sampai: 'cadangan', durasi: 4.2, ket: 'Lihat statistik dan atur belajarmu' },
    { klip: 'profil', dari: 'cadangan', sampai: 'offline', durasi: 4.5, ket: 'Simpan berkas cadangan: kemajuan cuma ada di browser ini' },
    { klip: 'profil', dari: 'offline', sampai: 16.3, durasi: 3.6, ket: 'Cek di sini: sudah bisa tanpa internet' },
  ] },
  { kartu: 'penutup', durasi: 4, bunyi: 'complete' },
];
