// SEMUA teks layar dan label berbahasa Indonesia ada di berkas ini dan dipanggil lewat `pesan()`.
// Aturan: komponen dan halaman tidak boleh menulis teks tampilan sendiri; tambahkan kuncinya di sini.
// Bagian yang berubah ditulis `{nama}` dan diisi lewat parameter, mis. `pesan('peta.unit.jumlah', { selesai: 2, total: 5 })`.

/** Semua teks, dikelompokkan dengan awalan nama halaman atau komponen. */
export const PESAN = {
  // ---- umum ----
  'umum.memuat': 'Sebentar, lagi disiapkan...',
  'umum.kePeta': 'Ke peta belajar',
  'umum.tutup': 'Tutup',
  'umum.batal': 'Batal',
  'umum.kemajuan': 'Kemajuan',

  // ---- kerangka: alamat tidak dikenal dan galat ----
  'router.tidakAda.judulTab': 'Tidak ketemu',
  'router.tidakAda.judul': 'Halaman ini ngumpet',
  'router.tidakAda.isi': 'Alamatnya tidak ada. Balik ke peta belajar, yuk.',
  'galat.judulTab': 'Ada masalah',
  'galat.judul': 'Ups, belum bisa dibuka',
  'galat.isi': 'Periksa sambunganmu, lalu coba lagi.',
  'galat.cobaLagi': 'Coba lagi',

  // ---- komponen bersama ----
  'suara.putar': 'Putar audio',
  'suara.putarPelan': 'Putar pelan',
  'suara.pelan': 'Pelan',
  'contoh.daftar': 'Contoh',

  // ---- peringatan tanpa suara ----
  'suara.tidakDidukung': 'Browser ini belum bisa mengeluarkan suara, jadi soal dengar diganti soal baca. Coba buka lewat Safari atau Chrome terbaru.',
  'suara.tidakAda': 'Perangkat ini belum punya suara bahasa {bahasa}, jadi soal dengar diganti soal baca. Pasang suara {bahasa} di pengaturan perangkat kalau mau mendengar.',
  'suara.bahasa.mandarin': 'Mandarin',
  'suara.bahasa.english': 'Inggris',

  // ---- peta belajar ----
  'peta.judul': 'Peta belajar',
  'peta.belajar': 'Belajar:',
  'peta.bahasa': 'Bahasa yang dipelajari',
  'peta.sapaan': 'Ada kata yang ngumpet. Coba intip.',
  'peta.penutup': 'Selesaikan semua unit untuk menamatkan buku modul.',
  'peta.ringkasan': 'Ringkasan pelajaran',
  'peta.tutupRingkasan': 'Tutup ringkasan pelajaran',
  'peta.pilihPelajaran': 'Pilih pelajaran di sebelah kiri.',
  'peta.panduan': 'Panduan',
  'peta.bukaPanduan': 'Buka panduan {unit}',
  'peta.unit.aria': '{judul}: {sub}',
  'peta.unit.jumlah': '{selesai}/{total} pelajaran',
  'peta.kartu.nama': '{judul}, {status}',
  'peta.kartu.namaKata': '{judul}, {status}, kata {kata}',
  'peta.kemajuanBagian': 'Kemajuan {bagian}',
  'peta.mulaiBagian': 'Mulai dari bagian ini',
  'peta.mulaiBagian.judul': 'Mulai dari {bagian}?',
  'peta.mulaiBagian.isi': 'Cocok kalau kamu sudah di tingkat {tingkat}. Pelajaran sebelumnya ditandai "dilewati" (tanpa XP) dan tetap bisa dikerjakan kapan saja.',
  'peta.mulaiBagian.ya': 'Ya, mulai di sini',
  'peta.lompat.judul': 'Lompat ke sini?',
  'peta.lompat.isi': 'Kamu akan melewati {jumlah} pelajaran dan langsung mulai "{judul}". Yang dilewati tidak memberi XP, tetapi tetap bisa dikerjakan kapan saja.',
  'peta.lompat.ya': 'Ya, lompat',
  'peta.main': 'Main',
  'peta.main.aria': 'Main, {judul}',
  'peta.keSaatIni': 'Ke pelajaran saat ini',
  'peta.semuaSelesai': 'Semua kata sudah ketahuan. Mau ulangi yang mana?',

  // ---- status pelajaran ----
  'status.selesai': 'Selesai',
  'status.sekarang': 'Sekarang',
  'status.terbuka': 'Terbuka',
  'status.dilewati': 'Dilewati',
  'status.terkunci': 'Terkunci',

  // ---- statistik di atas peta ----
  'statistik.target': 'Belajar {bahasa}, target harian {xp} dari {target} XP',
  'statistik.bahasa.mandarin': 'bahasa Mandarin',
  'statistik.bahasa.english': 'bahasa Inggris',
  'statistik.beruntun': 'Hari beruntun {n} hari',
  'statistik.xp': '{xp} XP',

  // ---- panel mulai pelajaran ----
  'mulai.aria': 'Mulai pelajaran {judul}',
  'mulai.soal': '{n} soal',
  'mulai.xp': '+{n} XP',
  'mulai.kali': '{n}×',
  'mulai.mulai': 'Mulai',
  'mulai.ulangi': 'Ulangi pelajaran',
  'mulai.terkunci': 'Terkunci · {n} pelajaran sebelumnya belum selesai',
  'mulai.lompat': 'Lompat ke sini',

  // ---- panduan unit ----
  'panduan.judulTab': 'Panduan {unit}',
  'panduan.label': 'Panduan {unit}',
  'panduan.intro': 'Baca sebelum atau sesudah berlatih. Ketuk ikon suara untuk mendengar contohnya.',
  'panduan.tidakAda.judulTab': 'Panduan tidak ada',
  'panduan.tidakAda.judul': 'Panduan ini tidak ada',
  'panduan.tidakAda.isi': 'Unit ini tidak tersedia di mode yang sedang dipakai.',

  // ---- pelajaran ----
  'pelajaran.tidakAda.judul': 'Pelajaran tidak ketemu',
  'pelajaran.tidakAda.isi': 'Pelajaran ini tidak ada di mode yang sedang dipakai.',
  'pelajaran.terkunci.judul': 'Pelajaran masih terkunci',
  'pelajaran.terkunci.isi': 'Selesaikan pelajaran sebelumnya dulu, atau lompat dari peta belajar.',
  'pelajaran.judulSr': 'Pelajaran: {judul}',
  'pelajaran.tutup': 'Tutup pelajaran',
  'pelajaran.keluar.judul': 'Keluar dulu?',
  'pelajaran.keluar.isi': 'Pelajaran ini belum tersimpan.',
  'pelajaran.keluar.ya': 'Keluar',
  'pelajaran.keluar.batal': 'Lanjut main',
  'pelajaran.periksa': 'Periksa',
  'pelajaran.lanjut': 'Lanjut',
  'pelajaran.lewati.dengar': 'Lagi tidak bisa dengar',
  'pelajaran.lewati.bicara': 'Lagi tidak bisa bicara',
  'pelajaran.toast.dengar': 'Soal mendengar dimatikan sampai halaman ini ditutup. Pilih bahasa lagi untuk menyalakannya.',
  'pelajaran.toast.bicara': 'Soal berbicara dimatikan sampai halaman ini ditutup. Pilih bahasa lagi untuk menyalakannya.',

  // ---- panel umpan balik ----
  'umpan.hampir': 'Hampir. Nanti kita coba lagi.',
  'umpan.belumKena': 'Belum kena. Ini jawabannya.',
  'umpan.benar': 'Jawabanmu benar',
  'umpan.salah': 'Jawabanmu salah',
  'umpan.benarSr': 'Benar. ',
  'umpan.salahSr': 'Salah. ',
  'umpan.jawabanBenar': 'Jawaban benar:',

  // ---- hasil ----
  'hasil.sempurna': 'Semua ketahuan!',
  'hasil.selesai': 'Selesai. Kata barumu bertambah.',
  'hasil.latihan': 'Latihan selesai.',
  'hasil.xp': 'XP',
  'hasil.akurasi': 'Akurasi',
  'hasil.waktu': 'Waktu',
  'hasil.kotak': '{judul} {nilai}',

  // ---- soal ----
  'soal.benar': 'Benar',
  'soal.salah': 'Salah',
  'info.materiBaru': 'Materi baru',
  'pilihan.petunjuk': 'Pilih jawaban yang benar',
  'pilihan.petunjukDengar': 'Dengarkan, lalu pilih',
  'pilihan.daftar': 'Pilihan jawaban',
  'pilihan.tanpaSuara': 'Perangkat ini belum punya suaranya. Coba tebak dari pilihan yang ada.',
  'susun.petunjuk': 'Susun terjemahannya',
  'susun.jawab': 'Susunan jawabanmu',
  'susun.bank': 'Pilihan kata',
  'susun.keluarkan': '{teks}, ketuk untuk mengeluarkan',
  'susun.benar': 'Susunanmu benar',
  'susun.salah': 'Susunanmu salah',
  'pasang.petunjuk': 'Pasangkan yang sesuai',
  'pasang.kiri': 'Kolom kiri',
  'pasang.kanan': 'Kolom kanan',
  'pasang.cocok': 'Cocok: {a} dan {b}.',
  'pasang.belum': 'Belum cocok, coba lagi.',
  'pasang.semua': 'Semua sudah berpasangan.',
  'dialog.judul': 'Percakapan',
  'dialog.arti': 'Arti',
  'dialog.putarSemua': 'Putar semua',
  'dialog.berikutnya': 'Baris berikutnya ({n}/{total})',
  'dialog.gelembung': '{nama}: {teks}. Ketuk untuk mendengar.',
  'bicara.petunjuk': 'Ucapkan kalimat ini',
  'bicara.mulai': 'Ketuk untuk bicara',
  'bicara.selesai': 'Selesai bicara',
  'bicara.ulangi': 'Ulangi',
  'bicara.mendengarkan': 'Mendengarkan...',
  'bicara.terdengar': 'Terdengar: {teks}',
  'bicara.tidakAda': 'Belum ada suara yang tertangkap. Coba lagi, lebih dekat ke mikrofon.',
  'bicara.galat': 'Pengenalan suara belum bisa dipakai sekarang. Coba lagi, atau ketuk "Lagi tidak bisa bicara".',
  'bicara.ditolak': 'Mikrofon tidak bisa dipakai, jadi soal bicara dilewati. Nilaimu tidak berkurang.',
  'bicara.privasi': 'Suaramu diproses oleh pengenal suara browser dan bisa dikirim ke server browser itu. Tidak ada rekaman yang disimpan di sini.',
  'bicara.catatan': 'Ucapanmu belum bisa dinilai di sini. Bacakan kalimat ini dengan suara keras, lalu lanjut. Tidak ada nilai yang berkurang.',
} as const;

/** Kunci teks yang tersedia (salah ketik ditolak saat typecheck). */
export type KunciPesan = keyof typeof PESAN;

/** Nilai yang bisa mengisi `{nama}` di sebuah teks. */
export type ParamPesan = Record<string, string | number>;

/** Mengambil teks berdasarkan kunci dan mengisi bagian `{nama}` dari `param`. */
export function pesan(kunci: KunciPesan, param: ParamPesan = {}): string {
  return PESAN[kunci].replace(/\{(\w+)\}/g, (asli, nama: string) => (nama in param ? String(param[nama]) : asli));
}

/** Kalimat pujian bila jawaban benar (dipilih acak oleh panel umpan balik). */
export const PUJIAN = ['Nah, ketahuan!', 'Kena!', 'Tepat.', 'Pas.'] as const;

/** Judul layar hasil menurut kesempurnaan dan jenis sesi. */
export function judulHasil(sempurna: boolean, latihan = false): string {
  if (sempurna) return pesan('hasil.sempurna');
  return latihan ? pesan('hasil.latihan') : pesan('hasil.selesai');
}

/** Judul panel umpan balik menurut hasil jawaban. */
export function judulUmpan(benar: boolean, akanUlang: boolean, pujian: string): string {
  return benar ? pujian : akanUlang ? pesan('umpan.hampir') : pesan('umpan.belumKena');
}
