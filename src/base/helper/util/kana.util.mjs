// Tabel konversi kana ke romaji (gaya Hepburn, bunyi panjang ditulis seperti kananya: "gakkou").
// Berkas .mjs supaya dipakai bersama oleh aplikasi dan `tools/bangun-jepang.mjs` (Node tidak membaca .ts).

const DASAR = ('あ a い i う u え e お o か ka き ki く ku け ke こ ko が ga ぎ gi ぐ gu げ ge ご go ' +
  'さ sa し shi す su せ se そ so ざ za じ ji ず zu ぜ ze ぞ zo た ta ち chi つ tsu て te と to ' +
  'だ da ぢ ji づ zu で de ど do な na に ni ぬ nu ね ne の no は ha ひ hi ふ fu へ he ほ ho ' +
  'ば ba び bi ぶ bu べ be ぼ bo ぱ pa ぴ pi ぷ pu ぺ pe ぽ po ま ma み mi む mu め me も mo ' +
  'や ya ゆ yu よ yo ら ra り ri る ru れ re ろ ro わ wa を wo ん n ゔ vu ' +
  'ぁ a ぃ i ぅ u ぇ e ぉ o ゃ ya ゅ yu ょ yo ' +
  // gabungan untuk kata serapan
  'ふぁ fa ふぃ fi ふぇ fe ふぉ fo てぃ ti でぃ di でゅ dyu とぅ tu どぅ du うぃ wi うぇ we うぉ wo ' +
  'しぇ she じぇ je ちぇ che いぇ ye つぁ tsa ゔぁ va ゔぃ vi ゔぇ ve ゔぉ vo').split(' ');

/** Peta kana (hiragana) ke romaji. */
const TABEL = new Map();
for (let i = 0; i < DASAR.length; i += 2) TABEL.set(DASAR[i], DASAR[i + 1]);
// Bunyi gabung: huruf baris "i" + ゃゅょ (きゃ kya, しゃ sha, じゃ ja).
for (const [kana, awal] of [['き', 'ky'], ['ぎ', 'gy'], ['し', 'sh'], ['じ', 'j'], ['ち', 'ch'], ['ぢ', 'j'], ['に', 'ny'], ['ひ', 'hy'], ['び', 'by'], ['ぴ', 'py'], ['み', 'my'], ['り', 'ry']]) {
  for (const [kecil, vokal] of [['ゃ', 'a'], ['ゅ', 'u'], ['ょ', 'o']]) TABEL.set(kana + kecil, awal + vokal);
}

/** True bila teks memuat hiragana atau katakana. */
export function adaKana(teks) {
  return /[\u3041-\u3096\u30a1-\u30fa]/.test(teks);
}

/** Katakana menjadi hiragana; huruf lain (termasuk ー) tetap. */
export function keHiragana(teks) {
  return teks.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

/** Kana menjadi romaji; yang bukan kana (kanji, huruf Latin, tanda baca) dibiarkan. */
export function keRomaji(teks) {
  const h = keHiragana(teks);
  let hasil = '';
  let tahan = false; // ada っ yang menunggu konsonan berikutnya
  let n = false; // ada ん yang menunggu untuk tahu perlu apostrof atau tidak
  for (let i = 0; i < h.length; i++) {
    const c = h[i];
    if (c === 'っ') { tahan = true; continue; }
    if (c === 'ー') { hasil += /[aeiou]$/.exec(hasil)?.[0] ?? ''; continue; }
    const dua = TABEL.get(h.slice(i, i + 2));
    let r = dua ?? TABEL.get(c) ?? c;
    if (dua) i += 1;
    if (tahan) { r = (r.startsWith('ch') ? 't' : /^[a-z]/.test(r) ? r[0] : '') + r; tahan = false; }
    if (n && /^[aiueoy]/.test(r)) hasil += "'";
    n = c === 'ん';
    hasil += r;
  }
  return hasil;
}

/** Kata yang di dalam kalimat dibaca lain daripada huruf per huruf. */
const BACA_LAIN = { は: 'wa', へ: 'e', を: 'o', こんにちは: 'konnichiwa', こんばんは: 'konbanwa', では: 'dewa', には: 'niwa' };

/**
 * Romaji sebuah kalimat dari daftar kata (bacaan kana). Satu kata saja berisi は/へ tetap dibaca huruf, begitu juga
 * kata yang ditandai di `harfiah` (bacaan kanji seperti 歯[は] bukan partikel).
 */
export function romajiKalimat(kata, harfiah = []) {
  return kata.map((k, i) => (!harfiah[i] && (kata.length > 1 || k.length > 1) ? BACA_LAIN[k] : undefined) ?? keRomaji(k)).join(' ');
}

/** Ejaan romaji lain yang lazim diketik (kunrei-shiki dan sejenisnya). */
const EJAAN = [[/sy(?=[auo])/g, 'sh'], [/ty(?=[auo])/g, 'ch'], [/[zj]y(?=[auo])/g, 'j'], [/si/g, 'shi'], [/ti/g, 'chi'],
  [/tu/g, 'tsu'], [/(?<![sc])hu/g, 'fu'], [/zi/g, 'ji'], [/di/g, 'ji'], [/du/g, 'zu'], [/nn(?![aeiouy])/g, 'n']];

/** Bentuk baku untuk dibandingkan: kana dan romaji menjadi romaji tanpa spasi dan tanda baca. */
function baku(teks, o = 'ou') {
  const t = teks.normalize('NFKC').toLowerCase()
    .replace(/ō/g, o).replace(/ū/g, 'uu').replace(/ā/g, 'aa').replace(/ē/g, 'ee').replace(/ī/g, 'ii');
  return keRomaji(t).replace(/[^\p{L}\p{N}]/gu, '');
}

/** Jawaban ketik benar bila sama bunyinya dengan salah satu jawaban (kana, katakana, atau romaji). */
export function cocokKetikan(isian, jawaban) {
  const calon = [baku(isian), baku(isian, 'oo')].filter((x) => x !== '');
  if (/[a-zāīūēō]/i.test(isian)) for (const c of [...calon]) calon.push(EJAAN.reduce((s, [a, b]) => s.replace(a, b), c));
  return jawaban.some((j) => calon.includes(baku(j)));
}
