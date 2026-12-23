// Seri konten: satu video (9:16, sekitar 15-20 detik), satu gambar feed, dan satu caption per fitur per bahasa.
// Urutan di SERI = urutan posting (satu konten per hari), bahasanya diselang-seling.
const k = (isi, t = 0.1, gaya) => ({ isi, t, gaya });
const judul = (atas, bawah, t = -0.5) => [{ ukuran: 100, kata: [k(atas, t)] }, { ukuran: 124, kata: [k(bawah, t + 0.2, 'stiker')] }];
const JENDELA = { cx: 500, cy: 945, lebar: 850, tinggi: 800, tepi: 13 };
/** Potongan layar: klip, dari, sampai, lama, perbesaran, dan titik tengah (angka atau nama `fokus` klip). */
const s = (klip, dari, sampai, durasi, zoom, fy, lain = {}) => ({ klip, dari, sampai, durasi, kamera: { s: zoom, fy }, suara: true, ...lain });
const adegan = (a) => ({ ekor: 0.3, jendela: JENDELA, momo: [], ...a, durasi: a.durasi ?? a.layar.reduce((j, p) => j + p.durasi, 0), opsi: { tinggiJudul: 265, ...a.opsi } });
const chip = (teks) => ({ teks, t: 0.3, y: 1372 });

/** Adegan tanpa layar rekaman: tebak kata, jawabannya, panggilan berdering, layar utama HP, dan penutup. */
const tebak = (atas, bawah, kata, bahasa, narasi, latar = 'malam') => adegan({ narasi, durasi: 2.8, latar, musik: 'pikir', judul: judul(atas, bawah, -0.8),
  khusus: 'kuis', opsi: { kata, bahasa }, efek: [[1.0, 'tik'], [1.75, 'tik'], [2.5, 'tik']] });
const jawabTebak = (kata, baca, arti, narasi) => adegan({ narasi, durasi: 2.8, latar: 'permen', musik: 'B', judul: judul('You just', 'learned it!'),
  khusus: 'kuisJawab', opsi: { kata, baca, arti }, momo: [{ suasana: 'senang', x: 500, y: 1445, lebar: 190, lompat: [0.5, 1.7] }], efek: [[0.02, 'wah'], [0.15, 'ting'], [0.5, 'boing']] });
const dering = (atas, bawah, nama, narasi) => adegan({ narasi, durasi: 2.8, latar: 'langit', musik: 'B', judul: judul(atas, bawah),
  khusus: 'dering', opsi: { nama }, efek: [[0.05, 'dering'], [1.4, 'dering']] });
const akhir = (atas, bawah, narasi) => adegan({ narasi, durasi: 3.6, ekor: 0.9, latar: 'permen', musik: 'B', judul: judul(atas, bawah),
  khusus: 'akhirSeri', opsi: { ajak: 'Link in bio!' }, efek: [[0.05, 'wah'], [0.5, 'pop'], [1.6, 'boing']] });
/** Adegan demonstrasi: layar asli dengan judul di atasnya. */
const demo = (atas, bawah, narasi, layar, lain = {}) => adegan({ narasi, latar: 'hutan', musik: 'B', judul: judul(atas, bawah), layar, ...lain });

const PEMBUKA = 'Try Cilukata. It is free, with no ads!';
const penutup = () => akhir('Free', 'to play!', PEMBUKA);

/** Pelajaran sebuah bahasa: peta, menjawab soal, lalu nilai. */
const pelajaran = (kode, namaBahasa, narasiPeta, narasiSoal) => [
  demo('Follow', 'the map!', narasiPeta, [s(`peta_${kode}`, 'mulai', 'akhir', 3.0, 1.75, 'atas')], { latar: 'peta', musik: 'A' }),
  demo('Tap, listen,', 'answer!', narasiSoal, [
    s(`soal_${kode}`, 'mulai', 'benar-0.1', 2.2, 1.75, 230),
    s(`soal_${kode}`, 'benar', 'benar+1.1', 1.6, 1.75, 420),
    s(`soal_${kode}`, 'benar+1.2', 'lanjut', 1.6, 1.75, 230),
    s(`soal_${kode}`, 'hasil+0.1', 'akhir', 1.8, 1.75, 280),
  ]),
  penutup(),
];
/** Video Call sebuah bahasa. */
const videoCall = (kode, teman, narasiDering, narasiJawab) => [
  dering(teman, 'is calling!', teman, narasiDering),
  demo('Pick a', 'friend', 'Pick who you want to talk to.', [s(`telepon_${kode}`, 'mulai', 'dipilih', 2.4, 2.0, 'hub')], { latar: 'langit' }),
  demo('Answer', '& chat!', narasiJawab, [
    s(`telepon_${kode}`, 'sambung+0.2', 'bantuan', 1.6, 2.0, 200),
    s(`telepon_${kode}`, 'bantuan', 'kirim', 3.0, 2.0, 600),
    s(`telepon_${kode}`, 'kirim+0.2', 'akhir', 2.4, 2.0, 200),
  ], { chip: chip('Scripted buddy, not a real person') }),
  penutup(),
];
/** Menulis sebuah aksara. */
const menulis = (kode, ch, namaBahasa, narasiLihat, narasiGores) => [
  tebak('Can you', 'write this?', ch, namaBahasa, 'Can you write this?'),
  demo('Watch', 'the strokes', narasiLihat, [s(`tulis_${kode}`, 'lihat', 'jiplak', 3.0, 2.2, 'lihat')]),
  demo('Trace with', 'your finger!', narasiGores, [
    s(`tulis_${kode}`, 'gores', 'selesai', 5.0, 2.2, 'papan'),
    s(`tulis_${kode}`, 'selesai', 'akhir', 1.4, 2.2, 'papan'),
  ], { latar: 'langit', chip: chip('For Mandarin and Japanese') }),
  penutup(),
];

const TAGAR = '#belajarbahasa #edukasianak #parenting #cilukata';
const CTA = 'Main gratis, tanpa iklan: cilukata-web.vercel.app (link di bio).\nBuka di Safari atau Chrome, masuk pakai akun Google orang tua.';
const caption = (kalimat, tagar) => `${kalimat}\n\n${CTA}\n\n${tagar} ${TAGAR}`;

export const SERI = [
  {
    id: 'zh-pelajaran', judul: 'Mandarin - pelajaran',
    adegan: [
      tebak('Can you', 'read this?', '你好', 'Mandarin', 'Can you read this?'),
      jawabTebak('你好', 'nǐ hǎo', 'Hello!', 'It says hello!'),
      ...pelajaran('zh', 'Mandarin', 'Learn Mandarin one step at a time.', 'Listen, tap your answer, and win points!'),
    ],
    gambar: { latar: 'malam', atas: 'Learn', bawah: 'Mandarin', klip: 'soal_zh', tanda: 'benar+0.8', chip: 'Listen, tap, and win XP' },
    caption: caption('Bisa baca 你好? 👀 Di Cilukata, anak belajar Mandarin lewat kuis pendek: dengar, ketuk, dapat XP.', '#belajarmandarin #mandarinuntukanak'),
  },
  {
    id: 'ja-videocall', judul: 'Jepang - video call',
    adegan: videoCall('ja', 'Momo', 'Momo is calling! Answer in Japanese.', 'Momo asks in Japanese. Stuck? Tap Help, and answer!'),
    gambar: { latar: 'langit', atas: 'Video Call', bawah: 'in Japanese', klip: 'telepon_ja', tanda: 'akhir', chip: 'Scripted buddy, not a real person' },
    caption: caption('Momo nelpon! 📞🐼 Berani jawab pakai bahasa Jepang? Kalau bingung, tekan Help buat lihat contoh jawaban. (Teman di Video Call ini naskah, bukan orang asli.)', '#belajarjepang #bahasajepang'),
  },
  {
    id: 'en-pelajaran', judul: 'Inggris - pelajaran',
    adegan: [
      tebak('What does', 'it mean?', 'letter', 'English', 'What does this word mean?'),
      jawabTebak('letter', 'LÉ-tər', 'huruf', 'Letter means huruf!'),
      ...pelajaran('en', 'English', 'Learn English from your very first words.', 'Listen, tap your answer, and win points!'),
    ],
    gambar: { latar: 'permen', atas: 'Learn', bawah: 'English', klip: 'soal_en', tanda: 'benar+0.8', chip: 'With Indonesian meanings' },
    caption: caption('"Letter" artinya apa, hayo? ✋ Belajar bahasa Inggris dari kata pertama, lengkap dengan cara baca dan artinya.', '#belajaringgris #englishforkids'),
  },
  {
    id: 'zh-menulis', judul: 'Mandarin - menulis',
    adegan: menulis('zh', '好', 'Mandarin', 'First, watch the stroke order.', 'Then trace it with your finger. All correct!'),
    gambar: { latar: 'hutan', atas: 'Write', bawah: 'Hanzi', klip: 'tulis_zh', tanda: 'selesai+0.5', chip: 'Stroke by stroke' },
    caption: caption('Nulis Hanzi pakai jari! ✍️ Lihat urutan goresannya, jiplak, lalu coba dari ingatan.', '#hanzi #belajarmandarin'),
  },
  {
    id: 'ja-kamus', judul: 'Jepang - kamus',
    adegan: [
      tebak('Can you', 'read this?', 'ねこ', 'Japanese', 'Can you read this?'),
      jawabTebak('ねこ', 'neko', 'Cat!', 'It says neko. That means cat!'),
      demo('Search any', 'word!', 'Type in kana, kanji, or romaji, and hear it out loud.', [
        s('kamus_ja', 'mulai', 'hasil', 2.6, 1.9, 200),
        s('kamus_ja', 'hasil', 'akhir', 3.4, 1.9, 300),
      ], { chip: chip('Some meanings are in English') }),
      penutup(),
    ],
    gambar: { latar: 'peta', atas: 'Japanese', bawah: 'dictionary', klip: 'kamus_ja', tanda: 'hasil+0.3', chip: 'Kana, kanji, or romaji' },
    caption: caption('ねこ = kucing 🐱 Cari kata Jepang pakai huruf latin, kana, atau kanji, terus dengar cara bacanya. (Sebagian arti masih bahasa Inggris.)', '#belajarjepang #kosakatajepang'),
  },
  {
    id: 'zh-videocall', judul: 'Mandarin - video call',
    adegan: videoCall('zh', 'Xiongxiong', 'Xiongxiong the panda is calling!', 'Say hello in Mandarin. Stuck? Tap Help, and answer!'),
    gambar: { latar: 'langit', atas: 'Video Call', bawah: 'in Mandarin', klip: 'telepon_zh', tanda: 'bantuan+1.2', chip: 'Scripted buddy, not a real person' },
    caption: caption('Ada panda nelpon! 🐼 Latihan ngobrol Mandarin lewat Video Call. Bingung jawabnya? Tekan Help. (Teman di Video Call ini naskah, bukan orang asli.)', '#belajarmandarin #mandarinuntukanak'),
  },
  {
    id: 'semua-buku-kesalahan', judul: 'Buku kesalahan',
    adegan: [
      demo('Wrong?', 'No worries!', 'Got one wrong? No worries.', [s('buku', 'mulai', 'salah-0.1', 1.2, 1.75, 230), s('buku', 'salah', 'salah+1.1', 1.6, 1.75, 420)], { latar: 'peta', musik: 'pikir' }),
      demo('It goes into', 'your book', 'It goes into your mistake book.', [s('buku', 'buku', 'buku+1.8', 3.0, 1.75, 300)]),
      demo('Practise', 'and fix it!', 'Practise it again, until you get it right!', [s('buku', 'latihan', 'benar-0.1', 2.0, 1.75, 230), s('buku', 'benar', 'akhir', 1.8, 1.75, 420)]),
      penutup(),
    ],
    gambar: { latar: 'peta', atas: 'Mistake', bawah: 'book', klip: 'buku', tanda: 'buku+0.8', chip: 'Practise what you got wrong' },
    caption: caption('Salah itu biasa 😄 Soal yang keliru otomatis masuk Buku Kesalahan, tinggal diulang sampai paham.', '#belajarseru #tipsbelajar'),
  },
  {
    id: 'ja-pelajaran', judul: 'Jepang - pelajaran',
    adegan: [
      tebak('How do you', 'read this?', 'あ', 'Japanese', 'How do you read this?'),
      jawabTebak('あ', 'a', 'Ah!', 'It says ah!'),
      ...pelajaran('ja', 'Japanese', 'Start Japanese from your very first letter.', 'Listen, tap your answer, and win points!'),
    ],
    gambar: { latar: 'malam', atas: 'Learn', bawah: 'Japanese', klip: 'soal_ja', tanda: 'benar+0.8', chip: 'Start from hiragana' },
    caption: caption('Mulai belajar Jepang dari huruf pertama: あ 🌸 Dengar, ketuk, langsung tahu benar atau salah.', '#belajarjepang #hiragana'),
  },
  {
    id: 'en-videocall', judul: 'Inggris - video call',
    adegan: videoCall('en', 'Bamboo', 'Bamboo the panda is calling!', 'Tell your story in English. Stuck? Tap Help, and answer!'),
    gambar: { latar: 'langit', atas: 'Video Call', bawah: 'in English', klip: 'telepon_en', tanda: 'akhir', chip: 'Scripted buddy, not a real person' },
    caption: caption('Latihan speaking tanpa deg-degan 📞 Ceritakan liburanmu ke Bamboo si panda. (Teman di Video Call ini naskah, bukan orang asli.)', '#belajaringgris #speakingpractice'),
  },
  {
    id: 'zh-kamus', judul: 'Mandarin - kamus',
    adegan: [
      tebak('How do you', 'say hello?', '?', 'Mandarin', 'How do you say hello in Mandarin?'),
      demo('Search', 'it!', 'Just type it in the dictionary.', [s('kamus_zh', 'mulai', 'hasil+1', 3.4, 1.9, 220)], { latar: 'peta' }),
      demo('Hear it,', 'save it!', 'Hear it, see the characters, and save it to your cards.', [
        s('kamus_zh', 'detail-0.8', 'detail+0.2', 2.2, 1.9, 230),
        s('kamus_zh', 'detail+0.2', 'akhir', 2.8, 1.9, 'simpan'),
      ]),
      penutup(),
    ],
    gambar: { latar: 'peta', atas: 'Mandarin', bawah: 'dictionary', klip: 'kamus_zh', tanda: 'detail+0.3', chip: 'Indonesian and English meanings' },
    caption: caption('Bahasa Mandarinnya "halo" apa? 🔎 Ketik di kamus, dengar bunyinya, lihat hurufnya, simpan jadi kartu.', '#belajarmandarin #kamusmandarin'),
  },
  {
    id: 'semua-kartu', judul: 'Kartu hafalan',
    adegan: [
      tebak('Do you still', 'remember?', '谢谢', 'Mandarin', 'Do you still remember this word?'),
      demo('Flip the', 'card!', 'Flip your flashcard to check.', [
        s('kartu', 'mulai', 'depan', 2.2, 1.9, 300),
        s('kartu', 'depan', 'akhir', 4.0, 1.75, 'jawab'),
      ], { latar: 'permen' }),
      demo('Come back,', 'remember more', 'Cards come back on schedule, so words stick.', [s('kartu', 'akhir-1.4', 'akhir', 2.6, 1.9, 260)]),
      penutup(),
    ],
    gambar: { latar: 'permen', atas: 'Smart', bawah: 'flashcards', klip: 'kartu', tanda: 'depan+2.2', chip: 'Words come back on schedule' },
    caption: caption('Kata baru gampang lupa? 🃏 Simpan jadi kartu hafalan, nanti muncul lagi sesuai jadwal.', '#flashcard #hafalankosakata'),
  },
  {
    id: 'ja-menulis', judul: 'Jepang - menulis',
    adegan: menulis('ja', 'あ', 'Japanese', 'Watch how this kana is written.', 'Now trace it yourself. All correct!'),
    gambar: { latar: 'hutan', atas: 'Write', bawah: 'kana', klip: 'tulis_ja', tanda: 'selesai+0.5', chip: 'Kana and kanji, stroke by stroke' },
    caption: caption('Belajar nulis あ い う pakai jari ✍️ Urutan goresannya dipandu satu-satu.', '#hiragana #belajarjepang'),
  },
  {
    id: 'en-kamus', judul: 'Inggris - kamus',
    adegan: [
      tebak('What is', '"teman"?', '?', 'English', 'What is teman in English?'),
      demo('Search', 'it!', 'Type it in the dictionary.', [s('kamus_en', 'mulai', 'hasil', 2.6, 1.9, 200)], { latar: 'peta' }),
      demo("It's", 'friend!', 'It is friend! Tap the button to hear it.', [s('kamus_en', 'hasil', 'akhir', 3.0, 2.1, 160)]),
      penutup(),
    ],
    gambar: { latar: 'peta', atas: 'English', bawah: 'dictionary', klip: 'kamus_en', tanda: 'hasil+0.3', chip: 'With how to say it' },
    caption: caption('Bahasa Inggrisnya "teman"? 🤝 Cek di kamus Cilukata: ada cara bacanya dan bisa didengar.', '#belajaringgris #kosakatainggris'),
  },
  {
    id: 'semua-bicara', judul: 'Latihan bicara (Mode Dewasa)',
    adegan: [
      dering('Ready to', 'speak?', 'Xiongxiong', 'Ready to speak out loud?'),
      demo('Tap the', 'mic!', 'In grown-up mode, tap the microphone and talk.', [
        s('mik', 'mulai', 'dengar', 2.2, 2.0, 600),
        s('mik', 'dengar', 'terkirim', 2.4, 2.0, 600),
      ], { latar: 'malam', chip: chip('Speaking: grown-up mode only') }),
      demo('And it', 'replies!', 'Your answer appears, and the chat goes on.', [s('mik', 'terkirim+0.2', 'akhir', 3.0, 2.0, 200)]),
      penutup(),
    ],
    gambar: { latar: 'malam', atas: 'Speak', bawah: 'out loud!', klip: 'mik', tanda: 'mulai+0.5', chip: 'Grown-up mode only' },
    caption: caption('Buat kakak dan orang tua: di Mode Dewasa bisa latihan bicara pakai mikrofon 🎙️ Di Mode Anak mikrofon tidak pernah dipakai. (Suara diproses oleh browser; Cilukata tidak menyimpan rekaman.)', '#speakingpractice #belajarmandarin'),
  },
  {
    id: 'semua-tes', judul: 'Tes penempatan',
    adegan: [
      demo('Already know', 'a little?', 'Already know a little Mandarin?', [s('tes', 'mulai', 'soal-0.1', 2.4, 1.9, 300)], { latar: 'peta', musik: 'pikir' }),
      demo('Take a', 'quick test', 'Take the placement test.', [s('tes', 'soal', 'lanjut', 3.6, 1.75, 230)]),
      demo('Start at', 'your level!', 'And start right at your level.', [s('tes', 'hasil+0.1', 'akhir', 3.0, 1.75, 260)]),
      penutup(),
    ],
    gambar: { latar: 'peta', atas: 'Placement', bawah: 'test', klip: 'tes', tanda: 'hasil+1', chip: 'Start at your level' },
    caption: caption('Sudah pernah belajar Mandarin? 🎯 Coba tes penempatan, biar nggak mulai dari nol.', '#belajarmandarin #tesbahasa'),
  },
  {
    id: 'semua-layar-utama', judul: 'Simpan ke layar utama',
    adegan: [
      adegan({ narasi: 'No app store needed!', durasi: 3.8, latar: 'langit', musik: 'A', judul: judul('Save it', 'like an app!'),
        khusus: 'layarUtama', efek: [[0.9, 'tik'], [1.3, 'naik'], [1.9, 'boing'], [2.1, 'bintang']] }),
      demo('Mandarin,', 'all inside', 'Save it to your home screen. Mandarin is inside.', [s('peta_zh', 'mulai', 'akhir', 3.0, 1.75, 'atas')], { latar: 'peta' }),
      demo('English', '& Japanese too', 'English and Japanese too.', [s('peta_en', 'mulai', 'akhir', 2.0, 1.75, 'atas'), s('peta_ja', 'mulai', 'akhir', 2.0, 1.75, 'atas')]),
      akhir('Works', 'offline too!', 'After the first visit, lessons work offline.'),
    ],
    gambar: { latar: 'langit', atas: '3 languages,', bawah: '1 app', klip: 'peta_zh', tanda: 'mulai+0.3', chip: 'Save it to your home screen' },
    caption: caption('Nggak perlu app store 📲 Simpan Cilukata ke layar utama. Setelah dibuka sekali, pelajarannya bisa dipakai tanpa internet.', '#aplikasibelajar #belajaroffline'),
  },
].map((v) => ({ ...v, adegan: v.adegan.map((a, i) => ({ ...a, id: `${v.id}-${i + 1}` })) }));
