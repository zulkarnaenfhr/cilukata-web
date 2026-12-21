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

  // ---- navigasi bawah ----
  'nav.menu': 'Menu utama',
  'nav.belajar': 'Belajar',
  'nav.profil': 'Profil',

  // ---- profil ----
  'profil.judul': 'Profil',
  'profil.pelajar': 'Pelajar {bahasa} · {tingkat}',
  'profil.avatar': 'Inisial namamu',
  'profil.ubahNama': 'Ubah nama',
  'profil.simpanNama': 'Simpan nama',
  'profil.namaKamu': 'Nama kamu',
  'profil.bahasa.judul': 'Bahasa yang dipelajari',
  'profil.bahasa.pilih': 'Belajar {bahasa}',
  'profil.bahasa.ket': 'Pelajaran dan suara mengikuti bahasa yang dipilih. Kemajuan tiap bahasa tersimpan sendiri-sendiri.',
  'profil.statistik.judul': 'Statistik',
  'profil.statistik.beruntun': 'Hari beruntun',
  'profil.statistik.xp': 'Total XP',
  'profil.statistik.selesai': 'Pelajaran selesai',
  'profil.target.judul': 'Target harian',
  'profil.target.isi': '{xp} / {target} XP hari ini',
  'profil.pengaturan.judul': 'Pengaturan',

  'tingkat.mandarin.pemula': 'Pemula 入门',
  'tingkat.mandarin.dasar': 'Dasar 初级',
  'tingkat.mandarin.menengah': 'Menengah 中级',
  'tingkat.mandarin.mahir': 'Mahir 高级',
  'tingkat.english.pemula': 'Pemula · Beginner',
  'tingkat.english.dasar': 'Dasar · Elementary',
  'tingkat.english.menengah': 'Menengah · Intermediate',
  'tingkat.english.mahir': 'Mahir · Upper-Intermediate',

  'profil.mode.judul': 'Mode',
  'profil.mode.pilih': 'Pilihan mode',
  'profil.mode.anak': 'Mode Anak',
  'profil.mode.anak.ket': 'Untuk usia 11 sampai 13',
  'profil.mode.dewasa': 'Mode Dewasa',
  'profil.mode.dewasa.ket': 'Semua materi',
  'profil.mode.anak.isi': 'Materi disaring, soal bicara selalu mati, dan mikrofon tidak pernah dipakai.',
  'profil.mode.dewasa.isi': 'Semua materi dibuka. Soal bicara menyala bila browser punya pengenalan ucapan.',
  'profil.mode.belum': 'Kamu belum memilih mode, jadi dipakai Mode Anak.',
  'profil.mode.privasi': 'Privasi suara: soal bicara memakai pengenalan ucapan bawaan browser. Di Chrome dan Safari suaramu dikirim ke server pembuat browser untuk diubah menjadi teks. Cilukata tidak menyimpan rekaman dan tidak punya server sendiri. Di Mode Anak mikrofon tidak pernah dipakai.',
  'profil.mode.ganti.judul': 'Pindah ke Mode Dewasa?',
  'profil.mode.ganti.isi': 'Semua materi dibuka. Soal bicara memakai mikrofon, dan suaramu dikirim ke server browser untuk diubah menjadi teks. Mode bisa diganti lagi kapan saja.',
  'profil.mode.ganti.ya': 'Ya, pindah',

  'profil.nama.judul': 'Nama di pelajaran',
  'profil.nama.mandarin.asli': 'Masih memakai Andi (安迪). Ganti namamu di atas, atau isi nama Mandarin di bawah.',
  'profil.nama.mandarin.diganti': 'Andi (安迪) di semua pelajaran dan dialog diganti menjadi namamu.',
  'profil.nama.mandarin.label': 'Nama Mandarin',
  'profil.nama.mandarin.contoh': 'Nama Mandarin, mis. 兰加',
  'profil.nama.mandarin.simpan': 'Simpan nama Mandarin',
  'profil.nama.mandarin.pinyin': 'Pinyin: {pinyin}',
  'profil.nama.mandarin.sapa': '我叫{hanzi}。',
  'profil.nama.mandarin.sapaPinyin': 'Wǒ jiào {pinyin}.',
  'profil.nama.mandarin.catatan': 'Tanpa nama Mandarin, namamu ditulis apa adanya di kalimat Mandarin. Hanya aksara Hanzi, paling banyak 6.',
  'profil.nama.inggris.asli': 'Masih memakai Andi. Ganti namamu di atas agar dialog memakai namamu.',
  'profil.nama.inggris.diganti': 'Andi di semua pelajaran dan dialog diganti menjadi namamu: "Hi, I\'m {nama}."',

  'profil.bebas.judul': 'Mode bebas',
  'profil.bebas.ket': 'Buka semua pelajaran tanpa harus berurutan',
  'profil.efek.judul': 'Efek suara',
  'profil.efek.ket': 'Bunyi saat jawaban benar, salah, dan pelajaran selesai',
  'profil.pinyin.judul': 'Tampilkan {label}',
  'profil.pinyin.ket.mandarin': 'Tampilkan romanisasi pinyin di bawah aksara Hanzi',
  'profil.pinyin.ket.english': 'Tampilkan cara baca (pelafalan) di bawah kata bahasa Inggris',
  'profil.latihan.judul': 'Latihan suara',
  'profil.latihan.dengar': 'Soal mendengar',
  'profil.latihan.bicara': 'Soal berbicara',
  'profil.latihan.aktif': 'Aktif',
  'profil.latihan.nonaktifSampai': 'Nonaktif sampai {jam}',
  'profil.latihan.tanpaSuara': 'Perangkat ini belum punya suara {bahasa}, jadi soal mendengar diganti soal baca.',
  'profil.latihan.anak': 'Selalu mati di Mode Anak',
  'profil.latihan.tanpaPengenal': 'Browser ini belum bisa mengenali ucapan, jadi soal berbicara dilewati.',
  'profil.latihan.catatan': 'Mematikan salah satu sama dengan menekan "Lagi tidak bisa dengar" atau "Lagi tidak bisa bicara". Berlaku 1 jam, lalu menyala lagi sendiri.',

  'profil.reset': 'Atur ulang kemajuan',
  'profil.reset.judul': 'Atur ulang kemajuan?',
  'profil.reset.isi': 'Semua pelajaran selesai, XP, dan hari beruntun dihapus. Nama, bahasa, dan pengaturan tetap. Ini tidak bisa dibatalkan, jadi simpan berkas cadangan dulu bila perlu.',
  'profil.reset.ya': 'Ya, atur ulang',
  'profil.reset.selesai': 'Kemajuan sudah diatur ulang.',

  'tentang.judul': 'Tentang',
  'tentang.web': 'Cilukata Web berjalan di browser dan menyimpan kemajuan di perangkat ini. Tidak ada akun dan tidak ada server.',
  'tentang.mandarin': 'Materi diambil dari buku modul "Bahasa Mandarin dari Nol". Suara memakai pengucapan bawaan perangkat (bahasa Mandarin, zh-CN); untuk suara yang lebih alami, pasang suara Mandarin tambahan di pengaturan perangkat.',
  'tentang.atribusi': 'Kamus memakai CC-CEDICT (MDBG, lisensi CC BY-SA 4.0). Urutan goresan dan asal-usul karakter dari Make Me a Hanzi (Arphic Public License).',
  'tentang.english': 'Materi kursus bahasa Inggris diambil dari buku modul "Bahasa Inggris dari Nol" (setara CEFR A1 sampai B2). Suara memakai pengucapan bawaan perangkat (bahasa Inggris Amerika, en-US).',

  // ---- cadangan dan penyimpanan ----
  'cadangan.judul': 'Cadangan kemajuan',
  'cadangan.isi': 'Kemajuanmu hanya tersimpan di browser ini. Simpan berkas cadangan untuk memindahkannya ke perangkat lain atau menyelamatkannya bila data browser terhapus.',
  'cadangan.ekspor': 'Simpan berkas cadangan',
  'cadangan.impor': 'Pulihkan dari berkas',
  'cadangan.pilihBerkas': 'Pilih berkas cadangan',
  'cadangan.diekspor': 'Berkas cadangan disimpan sebagai {nama}.',
  'cadangan.tanya.judul': 'Ganti kemajuan sekarang?',
  'cadangan.tanya.isi': 'Berkas ini berisi {xp} XP dan {pelajaran} pelajaran selesai{tanggal}. Kemajuan di browser ini diganti seluruhnya. Simpan berkas cadangan dulu bila perlu.',
  'cadangan.tanya.tanggal': ', dibuat {tanggal}',
  'cadangan.tanya.ya': 'Ya, ganti',
  'cadangan.berhasil': 'Kemajuan dipulihkan dari berkas cadangan.',
  'cadangan.galat.terlalu-besar': 'Berkas ini terlalu besar untuk berkas cadangan Cilukata.',
  'cadangan.galat.bukan-json': 'Berkas ini bukan berkas cadangan: isinya tidak terbaca.',
  'cadangan.galat.bukan-cadangan': 'Berkas ini bukan cadangan Cilukata Web.',
  'cadangan.galat.lebih-baru': 'Cadangan ini dibuat oleh versi Cilukata yang lebih baru. Perbarui aplikasi dulu, lalu coba lagi.',
  'cadangan.galat.rusak': 'Isi berkas cadangan rusak, jadi tidak dipakai. Kemajuanmu tidak diubah.',
  'cadangan.galat.baca': 'Berkas tidak bisa dibaca. Kemajuanmu tidak diubah.',
  'cadangan.penuh': 'Ruang penyimpanan browser penuh, jadi kemajuan terbaru belum tersimpan. Simpan berkas cadangan lalu kosongkan ruang.',
  'cadangan.simpanan.judul': 'Penjagaan data oleh browser',
  'cadangan.simpanan.dijaga': 'Browser sudah berjanji menjaga data Cilukata di perangkat ini.',
  'cadangan.simpanan.belum': 'Browser belum berjanji menjaga data. Bila ruang perangkat sempit atau riwayat dibersihkan, kemajuan bisa hilang, jadi simpan berkas cadangan secara berkala.',
  'cadangan.simpanan.minta': 'Minta browser menjaga data',
  'cadangan.simpanan.ditolak': 'Browser belum mau menjaga data. Itu wajar di awal; belajar saja dulu, dan simpan berkas cadangan.',

  // ---- aplikasi offline dan pemasangan (PWA) ----
  'pwa.pembaruan.judul': 'Versi baru tersedia',
  'pwa.pembaruan.isi': 'Perbarui sekarang supaya memakai versi terbaru. Kemajuanmu tetap aman.',
  'pwa.pembaruan.tombol': 'Perbarui sekarang',
  'pwa.pasang.judul': 'Pasang di layar utama',
  'pwa.pasang.isi': 'Supaya mudah dibuka dan bisa dipakai tanpa internet: ketuk tombol Bagikan (kotak dengan panah ke atas) di browser, lalu pilih "Tambah ke Layar Utama".',
  'pwa.pasang.tutup': 'Tutup petunjuk pasang',
  'pwa.offline.judul': 'Pemakaian tanpa internet',
  'pwa.offline.siap': 'Sudah bisa dipakai tanpa internet: kerangka aplikasi, materi, dan suara efek sudah tersimpan di perangkat ini.',
  'pwa.offline.mendaftar': 'Sedang menyimpan aplikasi supaya bisa dipakai tanpa internet. Biarkan tetap terbuka sebentar.',
  'pwa.offline.pembaruan': 'Sudah bisa dipakai tanpa internet. Versi baru menunggu diperbarui.',
  'pwa.offline.tidakAktif': 'Belum bisa dipakai tanpa internet di sini: browser ini tidak mendukungnya, atau halaman ini belum dibuka lewat alamat aman (https).',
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
