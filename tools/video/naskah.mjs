// Naskah dua video. Tiap adegan bertipe "kartu" (gambar buatan, lihat panggung.html) atau layar HP hasil rekaman.
// `dari`/`sampai` berupa detik di dalam klip atau "penanda+detik" (lihat rekam.mjs). `durasi` = lamanya di video;
// bila lebih pendek dari potongan rekaman, rekamannya dipercepat sedikit.

/** Promosi (target 30-45 detik). */
export const PROMOSI = [
  { kartu: 'pembuka', durasi: 3.2 },
  { judul: 'Pelajaran Mandarin', bagian: [{ klip: 'pelajaran', dari: 0.3, sampai: 'materi+2.2', durasi: 3.2, ket: 'Pendek-pendek, ikut peta belajar' }] },
  { judul: 'Soal dan suara', bagian: [{ klip: 'pelajaran', dari: 'dengar+0.2', sampai: 'dengar2-0.6', durasi: 4.2, ket: 'Dengar, pilih, langsung ketahuan benarnya' }] },
  { judul: 'Selesai, panen XP', bagian: [
    { klip: 'pelajaran', dari: 'pasang+0.4', sampai: 'pasang+4.4', durasi: 2.4, ket: 'Ada juga soal memasangkan' },
    { klip: 'pelajaran', dari: 'hasil', sampai: 'hasil+2', durasi: 1.8, ket: 'Ada juga soal memasangkan' },
  ] },
  { judul: 'Bisa Inggris juga', bagian: [
    { klip: 'inggris', dari: 'ganti-0.4', sampai: 'ganti+1.6', durasi: 1.7, ket: 'Ganti bahasa sekali ketuk' },
    { klip: 'inggris', dari: 'soal+0.4', sampai: 'soal+4', durasi: 2.8, ket: 'Ganti bahasa sekali ketuk' },
  ] },
  { judul: 'Menulis Hanzi', bagian: [
    { klip: 'menulis', dari: 'lihat+0.2', sampai: 'lihat+3.6', durasi: 2.2, ket: 'Lihat urutan goresannya...' },
    { klip: 'menulis', dari: 'jiplak+0.5', sampai: 'jiplak+8.7', durasi: 3.6, ket: '...lalu tulis pakai jari' },
  ] },
  { judul: 'Kamus di saku', bagian: [{ klip: 'kamus', dari: 'ketik-0.3', sampai: 'detail+2.4', durasi: 4.2, ket: 'Cari pakai Hanzi, pinyin, atau bahasa Indonesia' }] },
  { judul: 'Video Call', bagian: [{ klip: 'panggilan', dari: 'dering+0.2', sampai: 'bantuan0+3.4', durasi: 4.8, ket: 'Latihan jawab teman bicara, pakai skenario. Tanpa kamera.' }] },
  { judul: 'Ada Mode Anak', bagian: [{ klip: 'mode', dari: 0.2, sampai: 3.2, durasi: 3, ket: 'Usia 11–13: isi disaring, mikrofon tidak dipakai' }] },
  { kartu: 'offline', durasi: 3.2, bunyi: 'match' },
  { kartu: 'penutup', durasi: 3.4, bunyi: 'complete' },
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
