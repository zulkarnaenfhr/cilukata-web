// Membangun materi bahasa Jepang: naskah teks `konten/jepang/*.txt` menjadi `public/data/course_ja*.json`, dengan skema
// yang sama seperti course.json. Format naskah ada di docs/06-jepang.md. Soal dibuat otomatis dan selalu sama
// untuk naskah yang sama. Dasar dan N5 masuk course_ja.json; tiap tingkat di atasnya satu berkas (course_ja_n4.json).
//
// Pemakaian:  node tools/bangun-jepang.mjs             bangun, periksa, lalu tulis
//             node tools/bangun-jepang.mjs --periksa   hanya memeriksa (gagal bila hasilnya belum dibangun ulang)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adaKana, keHiragana, keRomaji, romajiKalimat } from '../src/base/helper/util/kana.util.mjs';
import { tambahKunci } from './kunci-soal.mjs';
import { periksaSoal } from './periksa-materi.mjs';

const folderProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOLDER_HASIL = 'public/data';
/** Berkas pertama (ikut pra-simpan aplikasi) dan tingkat yang ada di dalamnya. */
const BERKAS_AWAL = 'course_ja.json';
const TINGKAT_AWAL = ['Dasar', 'N5'];
const WARNA = '#58CC02';

/** Tanda baca yang menjadi kata tersendiri (ikut ditulis, tidak ikut jadi ubin atau romaji). */
const TANDA = /^[。、？！]$/;
const HAN = /[\p{Script=Han}々]/u;
const JEPANG = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
/** Kanji dengan bacaannya: 学生[がくせい]. */
const BERBACAAN = /([\p{Script=Han}々]+)\[([^\]]+)\]/gu;
/** Partikel yang bisa saling menggantikan; tidak boleh menjadi ubin pengecoh bila pasangannya ada di jawaban. */
const RANCU = [['は', 'が'], ['へ', 'に'], ['に', 'と'], ['に', 'で'], ['に', 'から'], ['の', 'が'], ['から', 'ので'], ['です', 'だ'],
  ['ほど', 'くらい'], ['ほど', 'ぐらい'], ['くらい', 'ぐらい'], ['ために', 'ように'], ['らしい', 'みたい'], ['らしいです', 'みたいです'],
  ['みたい', 'ようです'], ['みたいです', 'ようです'], ['らしいです', 'ようです'], ['あいだに', 'うちに'], ['ばかり', 'ところ'], ['はず', 'わけ'],
  ['について', 'に関して'], ['によると', 'によれば'], ['とともに', 'につれて'], ['など', 'なんか'], ['さえ', 'も'], ['さえ', 'でも'], ['こそ', 'は'],
  ['こそ', 'が'], ['によって', 'で'], ['に対して', 'に'], ['にとって', 'に'], ['にとって', 'には'], ['だけでなく', 'ばかりでなく'], ['とおりに', 'ように'],
  // N2
  ['際', '時'], ['最中', '途中'], ['上で', 'あとで'], ['以上は', 'からには'], ['上に', 'ばかりか'], ['ばかりか', 'だけでなく'],
  ['はもちろん', 'だけでなく'], ['ことから', 'ので'], ['ことから', 'ため'], ['ばかりに', 'せいで'], ['ばかりに', 'ために'], ['だけあって', 'だけに'],
  ['基づいて', '沿って'], ['基づいて', '応じて'], ['沿って', '応じて'], ['応じて', 'よって'], ['次第で', 'によって'], ['ものの', 'が'],
  ['ものの', 'けれど'], ['ものの', 'のに'], ['にもかかわらず', 'のに'], ['にもかかわらず', 'ものの'], ['つつも', 'ながら'], ['つつも', 'ながらも'],
  ['ながらも', 'ながら'], ['ながらも', 'ものの'],
  ['しか', 'ほか'], ['っぽい', 'らしい'], ['がち', '気味'], ['だらけ', 'ばかり'], ['ものです', 'ことです'], ['問わず', 'かかわらず'],
  ['どころか', 'ばかりか'], ['先立って', 'あたって'], ['末に', 'あとで'], ['末に', '上で'], ['おそれ', '可能性'], ['がたい', 'にくい'],
  // N1
  ['否や', '早いか'], ['そばから', 'とたん'], ['皮切り', 'はじめ'], ['まみれ', 'だらけ'], ['ずくめ', 'だらけ'], ['べく', 'ために'],
  ['ゆえに', 'ために'], ['とあって', 'ので']];
/** Kalimat ingin atau mampu: を dan が sama-sama bisa dipakai. */
const WO_GA = /たい|[えけげせてねべめれ](る|ます|ません)/;

/**
 * Teks Jepang beranotasi menjadi tulisan, bacaan per kata, romaji, dan ubin susun. Kata dipisah spasi; tanda `~`
 * memisahkan kata yang menjadi satu ubin (supaya susunan jawaban tidak bisa dibalik).
 */
function jepang(teks, galat) {
  const kata = teks.trim().split(/\s+/).flatMap((blok) => blok.split('~')
    .flatMap((bagian, i) => bagian.split(/([。、？！])/).filter(Boolean).map((k, j) => ({
      tulis: k.replace(BERBACAAN, '$1'), baca: k.replace(BERBACAAN, '$2'), tanda: TANDA.test(k),
      berbacaan: k.includes('['), sambung: i > 0 && j === 0,
    }))));
  if (!kata.length) galat('teks Jepang kosong');
  for (const k of kata) {
    if (/[[\]]/.test(k.tulis)) galat(`anotasi kanji[kana] salah: ${k.tulis}`);
    if (HAN.test(k.baca)) galat(`kanji tanpa bacaan: ${k.tulis} (tulis ${k.tulis}[kana])`);
  }
  const isi = kata.filter((k) => !k.tanda);
  const hz = kata.map((k) => k.tulis).join('');
  const bacaan = isi.map((k) => k.baca);
  // Nama tokoh ditulis kapital di romaji supaya bisa diganti nama pelajar.
  const romaji = romajiKalimat(bacaan, isi.map((k) => k.berbacaan)).replace(/\bandi\b/g, 'Andi');
  const py = HAN.test(hz) ? `${bacaan.join(' ')} · ${romaji}` : romaji;
  const ubin = [];
  for (const k of isi) {
    if (k.sambung && ubin.length) ubin[ubin.length - 1] += k.tulis;
    else ubin.push(k.tulis);
  }
  return { hz, kana: bacaan.join(''), romaji, py, ubin, lepas: isi.map((k) => k.tulis) };
}

/** Membaca satu naskah ke daftar bagian (diisi bertahap, lintas berkas). */
function urai({ nama, teks }, bagian) {
  let nomor = 0;
  const galat = (pesan) => { throw new Error(`${nama}:${nomor}: ${pesan}`); };
  let unit = bagian.at(-1)?.unit.at(-1) ?? null;
  let pelajaran = null;
  let panduan = null;
  const bidang = (s) => s.split('|').map((x) => x.trim());
  const buka = (jenis, judul) => {
    if (!unit) galat('pelajaran di luar @unit');
    if (!judul) galat('pelajaran tanpa judul');
    pelajaran = { jenis, judul, butir: [], catatan: [], buatan: [], percakapan: '' };
    unit.pelajaran.push(pelajaran);
    panduan = null;
  };
  for (const mentah of teks.split('\n')) {
    nomor += 1;
    const baris = mentah.trim();
    if (baris.startsWith('#')) continue;
    if (baris.startsWith('@')) {
      const [perintah] = baris.split(/\s/, 1);
      const sisa = baris.slice(perintah.length).trim();
      const b = bidang(sisa);
      if (perintah === '@bagian') {
        if (b.length < 4) galat('@bagian butuh: id | judul | judul Jepang | keterangan [| tingkat]');
        bagian.push({ id: b[0], title: b[1], zh: b[2], subtitle: b[3], level: b[4], unit: [] });
        unit = null; pelajaran = null; panduan = null;
      } else if (perintah === '@unit') {
        if (!bagian.length) galat('@unit di luar @bagian');
        if (b.length < 3) galat('@unit butuh: id | judul Jepang | judul');
        unit = { id: b[0], zh: b[1], subtitle: b[2], panduan: [], pelajaran: [] };
        bagian.at(-1).unit.push(unit);
        pelajaran = null; panduan = null;
      } else if (perintah === '@panduan') {
        if (!unit) galat('@panduan di luar @unit');
        panduan = { title: sisa, baris: [] };
        unit.panduan.push(panduan);
        pelajaran = null;
      } else if (perintah === '@huruf') buka('huruf', sisa);
      else if (perintah === '@kata') buka('kata', sisa);
      else if (perintah === '@kalimat') buka('kalimat', sisa);
      else if (perintah === '@dialog') { buka('dialog', b[0]); pelajaran.percakapan = b[1] ?? b[0]; }
      else galat(`perintah tidak dikenal: ${perintah}`);
      continue;
    }
    if (panduan) { panduan.baris.push(mentah.trimEnd()); continue; }
    if (!baris) continue;
    if (!pelajaran) galat(`baris di luar pelajaran: ${baris}`);
    if (baris.startsWith('>')) { pelajaran.catatan.push(baris.slice(1).trim()); continue; }
    if (baris.startsWith('?')) {
      const [tanya, teksJp = '', ...opsi] = bidang(baris.slice(1));
      if (!tanya || opsi.filter(Boolean).length < 2) galat('soal ? butuh: pertanyaan | teks Jepang | benar | salah ...');
      // Pilihan dibaca sebagai teks Jepang (spasi hilang), jadi arti berbahasa Indonesia tidak boleh di sini.
      if (opsi.some((o) => !JEPANG.test(o))) galat('pilihan soal ? harus berbahasa Jepang');
      pelajaran.buatan.push({ tanya, jp: teksJp ? jepang(teksJp, galat) : null, opsi: opsi.map((o) => jepang(o, galat)) });
      continue;
    }
    if (pelajaran.jenis === 'huruf') {
      for (const h of baris.split(/\s+/)) {
        if (!/^[\u3041-\u3096\u30a1-\u30fa]{1,2}$/.test(h)) galat(`bukan huruf kana: ${h}`);
        const aksara = h === keHiragana(h) ? 'hiragana' : 'katakana';
        pelajaran.butir.push({ ...jepang(h, galat), aksara, arti: `huruf ${aksara}` });
      }
      continue;
    }
    if (pelajaran.jenis === 'dialog') {
      const m = /^([^:|]+):\s*(.+)$/.exec(baris);
      if (!m) galat('baris dialog butuh pembicara: "Nama: kalimat | arti"');
      const [kalimat, arti] = bidang(m[2]);
      if (!arti) galat('baris dialog tanpa arti');
      pelajaran.butir.push({ ...jepang(kalimat, galat), arti, pembicara: m[1].trim() });
      continue;
    }
    const [tulisan, arti, lain] = bidang(baris);
    if (!arti) galat(`baris tanpa arti: ${baris}`);
    pelajaran.butir.push({ ...jepang(tulisan, galat), arti, lain: lain ? lain.split(/[,、]/).map((x) => x.trim()).filter(Boolean) : [] });
  }
}

/** Urutan acak yang tetap: ditentukan isi soalnya. */
const acakTetap = (daftar, benih) => daftar
  .map((x, i) => [createHash('sha1').update(`${benih}|${x}|${i}`).digest('hex'), x])
  .sort(([a], [b]) => (a < b ? -1 : 1)).map(([, x]) => x);

/**
 * Jawaban benar ditambah paling banyak `n` pengecoh. `kolam` berurutan dari yang paling dekat; `ambil` mengubah butir
 * menjadi teks opsi; `samaArti` menandai butir yang juga jawaban benar (tidak boleh jadi pengecoh).
 */
function pilihan(benar, butir, kolam, ambil, samaArti, benih, n = 3) {
  const hasil = [ambil(butir)];
  for (const daftar of kolam) {
    // Sudah cukup: jangan mengacak kolam besar unit-unit lama (mahal, hasilnya tidak dipakai).
    if (hasil.length > n) break;
    for (const x of acakTetap(daftar.map(ambil), benih)) {
      if (hasil.length > n) break;
      const asal = daftar.filter((d) => ambil(d) === x);
      if (!hasil.includes(x) && !asal.some(samaArti)) hasil.push(x);
    }
  }
  if (hasil.length < 2) throw new Error(`pengecoh tidak cukup untuk "${benar}"`);
  return hasil;
}

const bukanKosong = (soal) => Object.fromEntries(Object.entries(soal).filter(([, v]) => v !== undefined));
const contoh = (b) => ({ hz: b.hz, py: b.py, id: b.arti });
const cocok = (butir) => {
  const kiri = new Set(), kanan = new Set();
  return butir.filter(([a, b]) => !kiri.has(a) && !kanan.has(b) && kiri.add(a) && kanan.add(b)).slice(0, 5);
};

const artiKalimat = (b, kolam, benih) => ({
  type: 'choice', prompt: 'Apa arti kalimat ini?', question: b.hz, questionSub: b.py, audio: b.hz,
  options: pilihan(b.hz, b, kolam, (x) => x.arti, (x) => x.hz === b.hz || x.arti === b.arti, benih),
});
const dengarKalimat = (b, kolam, benih, audio = b.hz) => ({
  type: 'listen', prompt: 'Dengarkan, lalu pilih yang kamu dengar', audio,
  options: pilihan(b.hz, b, kolam, (x) => x.hz, (x) => x.kana === b.kana, benih),
});
const susun = (b, kolam, benih) => {
  // Kata yang sudah ada di jawaban (termasuk di dalam ubin gabungan) dan partikel rancu tidak ditawarkan.
  // ね dan よ juga tidak: menambahkannya di akhir tetap menghasilkan kalimat yang benar.
  const dilarang = new Set([...b.ubin, ...b.lepas, 'ね', 'よ']);
  for (const [x, y] of WO_GA.test(b.hz) ? [...RANCU, ['を', 'が']] : RANCU) {
    if (b.lepas.includes(x)) dilarang.add(y);
    if (b.lepas.includes(y)) dilarang.add(x);
  }
  const calon = [...new Set(kolam.flat().flatMap((x) => x.lepas ?? []))].filter((u) => !dilarang.has(u));
  return { type: 'build', prompt: 'Susun dalam bahasa Jepang', question: b.arti, answer: b.ubin, distractors: acakTetap(calon, benih).slice(0, 2) };
};
const bicara = (b, petunjuk) => ({
  type: 'speak', prompt: petunjuk, question: b.hz, questionSub: b.py, body: b.arti, audio: b.hz,
  accept: [...new Set([b.kana, ...(b.lain ?? [])])],
});

/** Soal satu pelajaran menurut jenisnya. */
function soalPelajaran(p, kolam, benih) {
  const b = p.butir;
  const soal = [];
  if (p.jenis === 'huruf') {
    const bunyiSama = (x) => (y) => y.romaji === x.romaji;
    const arah = (x) => ({
      type: 'choice', prompt: 'Bagaimana bacaan huruf ini?', question: x.hz, audio: x.hz,
      options: pilihan(x.hz, x, kolam, (y) => y.romaji, bunyiSama(x), `${benih}a${x.hz}`),
    });
    const balik = (x) => ({
      type: 'choice', prompt: 'Pilih huruf untuk bunyi ini', question: x.romaji,
      options: pilihan(x.romaji, x, kolam, (y) => y.hz, bunyiSama(x), `${benih}b${x.hz}`),
    });
    const urut = acakTetap(b.map((x) => x.hz), benih).map((h) => b.find((x) => x.hz === h));
    soal.push({ type: 'info', title: 'Huruf baru', body: p.catatan.join('\n') || 'Ketuk tombol suara untuk mendengarkan, lalu hafalkan bentuknya.', examples: b.map(contoh) });
    soal.push(...b.slice(0, 5).map(arah));
    soal.push(...urut.slice(0, 2).map((x) => dengarKalimat(x, kolam, `${benih}d${x.hz}`)));
    soal.push(...urut.slice(-2).map(balik));
    soal.push({ type: 'match', prompt: 'Pasangkan huruf dengan bacaannya', pairs: cocok(b.map((x) => [x.hz, x.romaji])) });
    for (const x of urut.slice(2, 4)) {
      soal.push({ type: 'write', prompt: 'Ketik bacaannya dengan romaji', question: x.hz, audio: x.hz, answer: x.romaji === 'wo' ? ['wo', 'o'] : [x.romaji] });
    }
  } else if (p.jenis === 'kata') {
    soal.push({ type: 'info', title: 'Kata baru', body: p.catatan.join('\n') || 'Ketuk tombol suara untuk mendengarkan, lalu hafalkan artinya.', examples: b.map(contoh) });
    b.forEach((x, i) => {
      const beda = (y) => y.hz === x.hz || y.arti === x.arti || y.kana === x.kana;
      soal.push(i % 2 === 0
        ? {
          type: 'choice', prompt: 'Apa arti kata ini?', question: x.hz, questionSub: x.py, audio: x.kana,
          options: pilihan(x.hz, x, kolam, (y) => y.arti, beda, `${benih}a${x.hz}`),
        }
        : {
          type: 'choice', prompt: 'Pilih kata yang tepat', question: x.arti,
          options: pilihan(x.arti, x, kolam, (y) => y.hz, beda, `${benih}p${x.hz}`),
        });
      const e = soal.at(-1);
      if (i % 2 === 1) e.optionsAudio = e.options;
    });
    soal.push(...b.slice(0, 2).map((x) => dengarKalimat(x, kolam, `${benih}d${x.hz}`, x.kana)));
    soal.push({ type: 'match', prompt: 'Pasangkan kata dengan artinya', pairs: cocok(b.map((x) => [x.hz, x.arti])) });
    const ketik = b.at(-1);
    soal.push({
      type: 'write', prompt: 'Ketik cara bacanya (kana atau romaji)', question: ketik.hz, audio: ketik.kana,
      answer: [...new Set([ketik.kana, ketik.romaji])],
    });
    const panjang = [...b].sort((x, y) => y.kana.length - x.kana.length)[0];
    if (panjang.kana.length > 1) soal.push(bicara(panjang, 'Ucapkan kata ini'));
  } else if (p.jenis === 'kalimat') {
    soal.push({ type: 'info', title: 'Contoh kalimat', body: p.catatan.join('\n') || 'Dengarkan dan perhatikan susunannya.', examples: b.map(contoh) });
    b.forEach((x, i) => {
      if (i < 2) soal.push(artiKalimat(x, kolam, `${benih}a${i}`));
      if (x.ubin.length > 1) soal.push(susun(x, kolam, `${benih}s${i}`));
    });
    soal.push(dengarKalimat(b.at(-1), kolam, `${benih}d`));
    soal.push(bicara(b[0], 'Ucapkan kalimat ini'));
  } else {
    soal.push({
      type: 'dialog', title: p.percakapan,
      lines: b.map((x) => ({ speaker: x.pembicara, hz: x.hz, py: x.py, id: x.arti })),
    });
    soal.push(...b.slice(0, 2).map((x, i) => artiKalimat(x, kolam, `${benih}a${i}`)));
    soal.push(...b.filter((x) => x.ubin.length > 2).slice(0, 2).map((x, i) => susun(x, kolam, `${benih}s${i}`)));
    soal.push(dengarKalimat(b.at(-1), kolam, `${benih}d`));
    soal.push(bicara(b.at(-1), 'Ucapkan kalimat ini'));
  }
  if (p.catatan.length && p.jenis === 'dialog') soal.unshift({ type: 'info', title: 'Catatan', body: p.catatan.join('\n') });
  for (const s of p.buatan) {
    const adaKanji = s.opsi.some((o) => HAN.test(o.hz));
    soal.push({
      type: 'choice', prompt: s.tanya, question: s.jp?.hz, questionSub: s.jp?.py,
      audio: s.jp && !s.jp.hz.includes('＿') ? s.jp.hz : undefined,
      options: s.opsi.map((o) => o.hz), optionsSub: adaKanji ? s.opsi.map((o) => o.py) : undefined,
    });
  }
  return soal.map(bukanKosong);
}

/** Subjudul kartu pelajaran. */
const subjudul = (p) => {
  if (p.jenis === 'huruf') return p.butir.map((x) => x.hz).join(' ');
  if (p.jenis === 'kata') return p.butir.slice(0, 4).map((x) => x.hz).join('、') + (p.butir.length > 4 ? '…' : '');
  return p.jenis === 'dialog' ? p.percakapan : 'Menyusun kalimat';
};
const IKON = { huruf: 'textformat.abc', kata: 'book.fill', kalimat: 'puzzlepiece.extension.fill', dialog: 'bubble.left.and.bubble.right.fill' };

/**
 * Menyusun kursus dari naskah. Murni (tanpa berkas).
 * @param {{nama: string, teks: string}[]} naskah berurutan
 */
export function bangunKursus(naskah) {
  const bagian = [];
  for (const n of naskah) urai(n, bagian);
  let nomorUnit = 0;
  /** Butir unit-unit sebelumnya per kelompok, untuk pengecoh bila unitnya masih sedikit. */
  const lama = {};
  const kelompok = (p) => (p.jenis === 'huruf' ? `huruf-${p.butir[0]?.aksara}` : p.jenis === 'kata' ? 'kata' : 'kalimat');
  const sections = bagian.map((s) => bukanKosong({
    id: s.id, title: s.title, zh: s.zh, subtitle: s.subtitle, level: s.level,
    units: s.unit.map((u) => {
      nomorUnit += 1;
      const seunit = {};
      for (const p of u.pelajaran) (seunit[kelompok(p)] ??= []).push(...p.butir);
      const lessons = u.pelajaran.map((p, i) => {
        const id = `${u.id}l${i + 1}`;
        if (!p.butir.length) throw new Error(`${id} (${p.judul}): pelajaran kosong`);
        const k = kelompok(p);
        try {
          return { id, title: p.judul, subtitle: subjudul(p), icon: IKON[p.jenis], exercises: soalPelajaran(p, [p.butir, seunit[k], lama[k] ?? []], id) };
        } catch (e) {
          throw new Error(`${id} (${p.judul}): ${e.message}`);
        }
      });
      for (const [k, v] of Object.entries(seunit)) (lama[k] ??= []).push(...v);
      return {
        id: u.id, title: `Unit ${nomorUnit}`, zh: u.zh, subtitle: u.subtitle, color: WARNA,
        guide: u.panduan.map((g) => ({ title: g.title, body: g.baris.join('\n').trim(), examples: [] })),
        lessons,
      };
    }),
  }));
  const kursus = { title: 'Bahasa Jepang dari Nol', sections };
  tambahKunci(kursus, 'ja');
  return kursus;
}

/**
 * Memecah kursus menjadi berkas per tingkat, supaya perangkat hanya menyimpan tingkat lanjut yang dipakai. Berkas pertama
 * mendaftar berkas lainnya beserta versi isinya (`lanjutan`), dipakai pemuat sebagai alamat.
 * @returns {{nama: string, isi: string}[]} berkas pertama di depan
 */
export function pecahKursus(kursus) {
  const kelompok = new Map([[BERKAS_AWAL, []]]);
  for (const s of kursus.sections) {
    const nama = TINGKAT_AWAL.includes(s.level) ? BERKAS_AWAL : `course_ja_${s.level.toLowerCase()}.json`;
    if (!kelompok.has(nama)) kelompok.set(nama, []);
    kelompok.get(nama).push(s);
  }
  const [awal, ...lanjut] = [...kelompok].map(([nama, sections]) => ({ nama, sections }));
  const berkas = lanjut.map(({ nama, sections }) => ({ nama, isi: JSON.stringify({ title: kursus.title, sections }) }));
  const lanjutan = berkas.map((b) => ({ berkas: b.nama, versi: createHash('sha256').update(b.isi).digest('hex').slice(0, 12) }));
  const isi = JSON.stringify({ title: kursus.title, sections: awal.sections, ...(lanjutan.length ? { lanjutan } : {}) });
  return [{ nama: awal.nama, isi }, ...berkas];
}

/** Romaji disamakan untuk perbandingan: spasi, apostrof sesudah ん, dan beda baca partikel diabaikan. */
const samakan = (r) => r.toLowerCase().replace(/[ .,?!']/g, '').replace(/wa/g, 'ha').replace(/wo/g, 'o').replace(/he/g, 'e');

/** True bila `py` cocok dengan tulisannya menurut tabel konversi. */
function romajiCocok(hz, py) {
  const bagian = py.split(' · ');
  if (bagian.length === 2) {
    // Kata は/へ/を boleh dibaca sebagai partikel atau sebagai huruf (bacaan kanji seperti 歯).
    const kata = bagian[0].split(' ');
    const partikel = romajiKalimat(kata).split(' ');
    const tertulis = bagian[1].replace(/\bAndi\b/g, 'andi').split(' ');
    return tertulis.length === kata.length && tertulis.every((r, i) => r === partikel[i] || r === keRomaji(kata[i]));
  }
  const kana = hz.replace(/[。、？！\s]/g, '');
  // Huruf Latin (nama pelajar) atau kanji tanpa bacaan tidak bisa dicocokkan.
  return !adaKana(kana) || HAN.test(kana) || samakan(romajiKalimat([kana])) === samakan(py);
}

/**
 * Memeriksa materi Jepang: id unik, kolom wajib dan key tiap soal, tepat satu jawaban benar, dan romaji.
 * @returns {{galat: string[], hitung: {bagian: number, unit: number, pelajaran: number, soal: number, kata: number}}}
 */
export function periksaJepang(course) {
  const galat = [];
  const hitung = { bagian: 0, unit: 0, pelajaran: 0, soal: 0, kata: 0 };
  const id = { bagian: new Set(), unit: new Set(), pelajaran: new Set() };
  const catat = (jenis, nilai) => {
    hitung[jenis] += 1;
    if (!/^ja-/.test(nilai)) galat.push(`id ${jenis} harus berawalan ja-: ${nilai}`);
    if (id[jenis].has(nilai)) galat.push(`id ${jenis} ganda: ${nilai}`);
    id[jenis].add(nilai);
  };
  const semua = course.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.flatMap((l) => l.exercises)));
  // Semua arti tiap tulisan (dan bacaan tiap huruf), untuk mencari pengecoh yang ternyata juga benar.
  const arti = new Map();
  const kata = new Set();
  for (const e of semua) {
    for (const x of e.examples ?? []) {
      if (e.title === 'Kata baru') kata.add(x.hz);
      const nilai = x.id?.startsWith('huruf ') ? x.py : x.id;
      if (!arti.has(x.hz)) arti.set(x.hz, new Set());
      arti.get(x.hz).add(nilai);
    }
  }
  hitung.kata = kata.size;
  const juga = (tulisan, jawaban) => arti.get(tulisan)?.has(jawaban) ?? false;

  for (const s of course.sections) {
    catat('bagian', s.id);
    for (const u of s.units) {
      catat('unit', u.id);
      for (const l of u.lessons) {
        catat('pelajaran', l.id);
        if (!l.exercises.length) galat.push(`${l.id}: tanpa soal`);
        l.exercises.forEach((e, i) => {
          hitung.soal += 1;
          const di = `${l.id} soal ${i + 1}`;
          for (const m of periksaSoal(e, 'ja')) galat.push(`${di}: ${m}`);
          if (e.type === 'choice' && e.options.slice(1).some((o) => juga(e.question, o) || juga(o, e.question)))
            galat.push(`${di}: lebih dari satu jawaban benar untuk "${e.question}"`);
          if (e.type === 'match' && [0, 1].some((k) => new Set(e.pairs.map((p) => p[k])).size !== e.pairs.length))
            galat.push(`${di}: pasangan ganda`);
          if (e.type === 'match' && e.pairs.length < 2) galat.push(`${di}: pasangan kurang dari 2`);
          if (e.type === 'build' && (e.distractors ?? []).some((d) => e.answer.includes(d))) galat.push(`${di}: pengecoh sama dengan jawaban`);
          for (const x of [...(e.examples ?? []), ...(e.lines ?? [])])
            if (!romajiCocok(x.hz, x.py)) galat.push(`${di}: romaji tidak cocok: ${x.hz} / ${x.py}`);
          if (e.questionSub && e.question && !romajiCocok(e.question, e.questionSub) && !e.question.includes('＿'))
            galat.push(`${di}: romaji tidak cocok: ${e.question} / ${e.questionSub}`);
        });
      }
    }
  }
  return { galat, hitung };
}

/** Naskah proyek, diurutkan menurut nama berkas. */
export function bacaNaskah(akar = folderProyek) {
  const folder = path.join(akar, 'konten/jepang');
  return fs.readdirSync(folder).filter((f) => f.endsWith('.txt')).sort()
    .map((nama) => ({ nama, teks: fs.readFileSync(path.join(folder, nama), 'utf8') }));
}

// Dijalankan langsung dari terminal.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const hanyaPeriksa = process.argv.includes('--periksa');
  try {
    const kursus = bangunKursus(bacaNaskah());
    const { galat, hitung: h } = periksaJepang(kursus);
    const folder = path.join(folderProyek, FOLDER_HASIL);
    const berkas = pecahKursus(kursus);
    const usang = fs.readdirSync(folder).filter((f) => /^course_ja.*\.json$/.test(f) && !berkas.some((b) => b.nama === f));
    if (hanyaPeriksa) {
      for (const b of berkas) {
        const jalur = path.join(folder, b.nama);
        if (!fs.existsSync(jalur) || fs.readFileSync(jalur, 'utf8') !== b.isi)
          galat.push(`${FOLDER_HASIL}/${b.nama} tidak sama dengan naskah; jalankan npm run bangun-jepang`);
      }
      for (const f of usang) galat.push(`${FOLDER_HASIL}/${f} tidak dihasilkan naskah; jalankan npm run bangun-jepang`);
    }
    if (galat.length) {
      console.error(`GAGAL: ${galat.length} masalah`);
      galat.slice(0, 30).forEach((g) => console.error(' - ' + g));
      process.exit(1);
    }
    if (!hanyaPeriksa) {
      for (const b of berkas) fs.writeFileSync(path.join(folder, b.nama), b.isi);
      for (const f of usang) fs.rmSync(path.join(folder, f));
    }
    const ukuran = berkas.map((b) => `${b.nama} ${Math.round(Buffer.byteLength(b.isi) / 1024)} KB`).join(', ');
    console.log(`materi Jepang: ${h.bagian} bagian, ${h.unit} unit, ${h.pelajaran} pelajaran, ${h.soal} soal, ${h.kata} kata (${ukuran})`);
  } catch (e) {
    console.error(`GAGAL: ${e.message}`);
    process.exit(1);
  }
}
