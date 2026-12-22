// Gambar buatan sendiri untuk video anak (dipakai panggung-anak.html): Momo, hewan, benda, dan latar bergerak.
// Semua fungsi mengembalikan potongan SVG; gerak dihitung dari waktu yang diberikan, jadi hasilnya selalu sama.
/* eslint-disable */
const jepit = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x));
/** Kemajuan 0..1 sejak detik `a` selama `lama`. */
const maju = (t, a, lama) => jepit((t - a) / lama);
const lembut = (x) => 1 - (1 - x) ** 3;
/** Muncul meletup: membesar, lewat sedikit, lalu pas. */
const letup = (x) => { const c = 2.1; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const f = (x) => x.toFixed(2);
/** Angka acak tetap menurut nomor. */
const acak = (n) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
const TINTA = '#2A1E5C';

const bintang = (x, y, r, sudut, warna, a = 1, garis = 0) => {
  const p = Array.from({ length: 10 }, (_, i) => { const s = i % 2 ? r * 0.48 : r, d = sudut - Math.PI / 2 + i * Math.PI / 5; return `${f(x + Math.cos(d) * s)},${f(y + Math.sin(d) * s)}`; }).join(' ');
  return `<polygon points="${p}" fill="${warna}" opacity="${a}"${garis ? ` stroke="${TINTA}" stroke-width="${garis}" stroke-linejoin="round"` : ''}/>`;
};

/** Menempatkan gambar berkotak 120x120 dengan tengah di (x, y). */
const taruh = (isi, x, y, lebar, sudut = 0, sx = 1, sy = sx) =>
  `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(sudut)}) scale(${(sx * lebar / 120).toFixed(3)} ${(sy * lebar / 120).toFixed(3)}) translate(-60 -60)">${isi}</g>`;

const g = (warna, isi, tebal = 3.5) => `<g fill="${warna}" stroke="${TINTA}" stroke-width="${tebal}" stroke-linejoin="round" stroke-linecap="round">${isi}</g>`;
const mataTitik = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${TINTA}" stroke="none"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.34}" fill="#fff" stroke="none"/>`;
const pipi = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#FF8FB1" stroke="none" opacity=".8"/>`;

const GAMBAR = {
  kucing: () => g('#FF9F45', '<path d="M22 50 L18 10 L48 28 Z M98 50 L102 10 L72 28 Z"/><ellipse cx="60" cy="66" rx="46" ry="40"/>')
    + '<ellipse cx="60" cy="80" rx="22" ry="17" fill="#FFF4E6"/>' + mataTitik(43, 58, 6) + mataTitik(77, 58, 6) + pipi(30, 74) + pipi(90, 74)
    + `<path d="M55 69 h10 l-5 6 Z" fill="${TINTA}"/><path d="M60 75 q-5 8 -11 2 M60 75 q5 8 11 2 M30 72 L6 67 M30 80 L8 87 M90 72 L114 67 M90 80 L112 87 M52 28 v9 M60 26 v11 M68 28 v9" fill="none" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/>`,
  anjing: () => g('#F4C27A', '<ellipse cx="60" cy="62" rx="40" ry="42"/>')
    + g('#A86B3C', '<path d="M24 34 C0 30 -2 76 16 86 C28 84 30 60 34 42 Z M96 34 C120 30 122 76 104 86 C92 84 90 60 86 42 Z"/>')
    + '<ellipse cx="60" cy="80" rx="24" ry="19" fill="#FFF4E6"/>' + mataTitik(45, 52, 6) + mataTitik(75, 52, 6) + pipi(31, 70) + pipi(89, 70)
    + `<ellipse cx="60" cy="70" rx="9" ry="6.5" fill="${TINTA}"/>` + g('#FF6B81', '<path d="M52 85 q0 20 8 20 q8 0 8 -20 Z"/>', 2.5)
    + `<path d="M60 76 v8 M46 82 q14 10 28 0" fill="none" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/>`,
  ikan: () => g('#FF7A59', '<path d="M84 60 L112 34 C116 50 116 70 112 86 Z"/><path d="M44 30 C56 10 78 14 74 34 Z M46 90 C58 108 78 104 72 86 Z"/><ellipse cx="50" cy="60" rx="42" ry="32"/>')
    + '<path d="M58 40 q14 20 0 40 M72 46 q10 14 0 28" fill="none" stroke="#FFD166" stroke-width="5" stroke-linecap="round"/>'
    + '<circle cx="30" cy="52" r="10" fill="#fff"/>' + mataTitik(28, 52, 6) + pipi(34, 70)
    + `<path d="M11 66 q8 6 14 1" fill="none" stroke="${TINTA}" stroke-width="3" stroke-linecap="round"/>`,
  burung: () => g('#4CC9F0', '<ellipse cx="60" cy="66" rx="38" ry="36"/><path d="M50 30 q4 -20 16 -20 q-6 10 0 20 Z"/>')
    + '<ellipse cx="60" cy="80" rx="22" ry="20" fill="#E9FBFF"/>' + g('#3AA8D0', '<path d="M22 62 C4 66 4 92 30 86 Z M98 62 C116 66 116 92 90 86 Z"/>')
    + mataTitik(46, 56, 6) + mataTitik(74, 56, 6) + g('#FFB81C', '<path d="M50 66 h20 l-10 14 Z"/>', 2.5)
    + `<path d="M50 102 v10 M70 102 v10" stroke="#FF8A1F" stroke-width="5" stroke-linecap="round"/>`,
  katak: () => g('#7BD66B', '<circle cx="36" cy="32" r="17"/><circle cx="84" cy="32" r="17"/><ellipse cx="60" cy="70" rx="48" ry="36"/>')
    + '<circle cx="36" cy="32" r="10" fill="#fff"/><circle cx="84" cy="32" r="10" fill="#fff"/>' + mataTitik(37, 33, 6) + mataTitik(83, 33, 6) + pipi(28, 74) + pipi(92, 74)
    + `<path d="M34 72 q26 24 52 0" fill="none" stroke="${TINTA}" stroke-width="4" stroke-linecap="round"/>`,
  kelinci: () => g('#FFFFFF', '<path d="M38 50 C22 20 26 2 36 4 C48 6 52 28 52 46 Z M82 50 C98 20 94 2 84 4 C72 6 68 28 68 46 Z"/><ellipse cx="60" cy="72" rx="40" ry="36"/>')
    + '<path d="M38 36 q-6 -18 -2 -24 M82 36 q6 -18 2 -24" fill="none" stroke="#FF8FB1" stroke-width="6" stroke-linecap="round"/>'
    + mataTitik(45, 66, 5.5) + mataTitik(75, 66, 5.5) + pipi(33, 82) + pipi(87, 82)
    + `<path d="M55 78 h10 l-5 6 Z" fill="#FF8FB1"/><path d="M60 84 q-5 8 -10 2 M60 84 q5 8 10 2" fill="none" stroke="${TINTA}" stroke-width="2.6" stroke-linecap="round"/>`,
  apel: () => g('#E5484D', '<path d="M60 36 C40 18 10 34 14 66 C18 100 44 118 60 104 C76 118 102 100 106 66 C110 34 80 18 60 36 Z"/>')
    + g('#4FB25B', '<path d="M62 22 C74 4 94 8 96 12 C90 28 74 30 62 22 Z"/>', 3) + `<path d="M60 36 q-2 -16 4 -24" fill="none" stroke="#7A4A2A" stroke-width="5" stroke-linecap="round"/>`
    + mataTitik(45, 62, 5) + mataTitik(75, 62, 5) + pipi(32, 76) + pipi(88, 76) + `<path d="M50 78 q10 10 20 0" fill="none" stroke="${TINTA}" stroke-width="3.5" stroke-linecap="round"/>`,
  buku: () => g('#6B3FE0', '<rect x="20" y="14" width="82" height="94" rx="10"/>') + '<rect x="32" y="22" width="60" height="78" rx="6" fill="#FFF9F0"/>'
    + '<path d="M44 40 h36 M44 54 h36 M44 68 h24" stroke="#62597F" stroke-width="5" stroke-linecap="round"/>',
  peti: () => g('#B5773B', '<rect x="12" y="54" width="96" height="54" rx="8"/><path d="M12 56 C12 18 108 18 108 56 Z"/>')
    + '<path d="M12 62 h96 M36 36 v72 M84 36 v72" fill="none" stroke="#FFD166" stroke-width="6"/>' + g('#FFD166', '<rect x="50" y="52" width="20" height="24" rx="5"/>', 3),
  kaca: () => `<path d="M76 76 L106 106" stroke="#B5773B" stroke-width="16" stroke-linecap="round"/><circle cx="50" cy="50" r="38" fill="#CDEFFF" fill-opacity=".55" stroke="${TINTA}" stroke-width="9"/><path d="M30 42 q6 -14 20 -16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  semak: (warna = '#3FAE5A') => `<g fill="${warna}" stroke="${TINTA}" stroke-width="3"><circle cx="30" cy="74" r="28"/><circle cx="90" cy="74" r="28"/><circle cx="60" cy="54" r="34"/></g><rect x="10" y="68" width="100" height="34" rx="16" fill="${warna}"/><circle cx="36" cy="66" r="5" fill="#FF8FB1"/><circle cx="72" cy="48" r="5" fill="#FFE066"/><circle cx="88" cy="78" r="5" fill="#FF8FB1"/>`,
  balon: (warna = '#FF6B81') => `<path d="M60 92 q-10 14 4 26" fill="none" stroke="${TINTA}" stroke-width="2.5"/><ellipse cx="60" cy="48" rx="34" ry="42" fill="${warna}" stroke="${TINTA}" stroke-width="3"/><path d="M52 94 l8 -6 l8 6 Z" fill="${warna}" stroke="${TINTA}" stroke-width="2"/><path d="M42 36 q4 -16 18 -20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`,
  bunga: (warna = '#FF8FB1') => `<g fill="${warna}">${[0, 72, 144, 216, 288].map((d) => `<circle cx="${f(60 + 26 * Math.cos(d * Math.PI / 180))}" cy="${f(60 + 26 * Math.sin(d * Math.PI / 180))}" r="22"/>`).join('')}</g><circle cx="60" cy="60" r="18" fill="#FFD166"/>`,
};

// ---- maskot Momo (bentuk dan suasana mengikuti komponen Panda aplikasi) ----
const GELAP = '#2F2F35';
function mataMomo(x, s, kedip) {
  if (s === 'senang' || kedip) return `<path d="M${x - 5} 56.5 Q ${x} 48.5 ${x + 5} 56.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
  const lirik = s === 'berpikir' ? `cx="${x + 1.6}" cy="52"` : `cx="${x + 1.2}" cy="55"`;
  return `<circle cx="${x}" cy="54.5" r="${s === 'kaget' ? 6.6 : 5.2}" fill="#fff"/><circle ${lirik} r="3" fill="#000"/><circle cx="${x + 2.4}" cy="52.6" r="1.1" fill="#fff"/>`;
}
const mulutMomo = (s) => s === 'kaget' ? `<ellipse cx="50" cy="77.5" rx="4.4" ry="5.6" fill="${GELAP}"/>`
  : s === 'senang' ? `<path d="M41 72.5 Q 50 90 59 72.5 Q 50 76 41 72.5 Z" fill="#E5484D" stroke="${GELAP}" stroke-width="1.6" stroke-linejoin="round"/>`
  : s === 'berpikir' ? `<rect x="47" y="75" width="11" height="3" rx="1.5" fill="${GELAP}" transform="rotate(-10 53 76)"/>`
  : `<path d="M44 74 Q 51 81 59 73" fill="none" stroke="${GELAP}" stroke-width="2.8" stroke-linecap="round"/>`;
/**
 * Momo dalam kotak 100 x 124. `buka` 0 = tangan menutup mata (ciluk), 1 = terbuka (ba!), null = biasa.
 * `lambai` = sudut goyangan tangan kanan yang melambai (null = tidak melambai).
 */
function panda(s, buka = null, lambai = null, kedip = false) {
  const sorak = s === 'senang' && buka !== 0 && lambai === null;
  const lengan = (cx, arah) => `<rect x="${cx - 9}" y="${(sorak ? 62.5 : 89.5) - 18}" width="18" height="36" rx="9" fill="${GELAP}" transform="rotate(${arah * (sorak ? -150 : 25)} ${cx} ${sorak ? 62.5 : 89.5})"/>`;
  const tangan = `<g transform="rotate(${lambai ?? 0} 82 90)"><rect x="80" y="46" width="18" height="46" rx="9" fill="${GELAP}" transform="rotate(28 89 90)"/><circle cx="108" cy="52" r="11" fill="${GELAP}"/><circle cx="108" cy="54" r="5" fill="#FF9EB5"/></g>`;
  const cakar = (x, arah) => {
    const u = lembut(buka);
    const cx = x + arah * u * 33, cy = 55 + u * 38;
    return `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(arah * u * 60)})"><ellipse rx="15.5" ry="17" fill="${GELAP}" stroke="#55555F" stroke-width="1.2"/><ellipse cy="4" rx="6.5" ry="5.5" fill="#FF9EB5"/><circle cx="-7" cy="-6" r="2.8" fill="#FF9EB5"/><circle cy="-9" r="2.8" fill="#FF9EB5"/><circle cx="7" cy="-6" r="2.8" fill="#FF9EB5"/></g>`;
  };
  const ciluk = buka !== null && buka < 1;
  return [
    `<ellipse cx="50" cy="93.5" rx="39" ry="31" fill="${GELAP}"/><ellipse cx="50" cy="95.5" rx="25" ry="21" fill="#fff"/>`,
    ciluk ? '' : lengan(14, 1) + (lambai === null ? lengan(86, -1) : ''),
    `<circle cx="20" cy="27.5" r="14" fill="${GELAP}"/><circle cx="80" cy="27.5" r="14" fill="${GELAP}"/>`,
    '<ellipse cx="50" cy="57.5" rx="41" ry="35" fill="#fff" stroke="rgba(0,0,0,.08)" stroke-width="1.5"/>',
    '<path d="M7.5 57.5 A42.5 41 0 0 1 92.5 57.5" fill="none" stroke="#FF8A1F" stroke-width="6.5" stroke-linecap="round"/>',
    '<rect x="0.5" y="46.5" width="13" height="28" rx="6" fill="#FF8A1F"/><rect x="86.5" y="46.5" width="13" height="28" rx="6" fill="#FF8A1F"/>',
    `<ellipse cx="35" cy="55.5" rx="10" ry="12.5" fill="${GELAP}" transform="rotate(25 35 55.5)"/><ellipse cx="65" cy="55.5" rx="10" ry="12.5" fill="${GELAP}" transform="rotate(-25 65 55.5)"/>`,
    mataMomo(36, s, kedip), mataMomo(64, s, kedip),
    '<circle cx="24" cy="70.5" r="5.5" fill="#FF9EB5" opacity=".75"/><circle cx="76" cy="70.5" r="5.5" fill="#FF9EB5" opacity=".75"/>',
    `<ellipse cx="50" cy="67.5" rx="5" ry="3.3" fill="${GELAP}"/>`,
    mulutMomo(s),
    lambai === null || ciluk ? '' : tangan,
    ciluk ? cakar(35, -1) + cakar(65, 1) : '',
  ].join('');
}

// ---- latar bergerak (tenang: tidak ada kedipan cepat) ----
const awan = (x, y, s, a = 0.95) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" fill="#fff" opacity="${a}"><circle cx="0" cy="0" r="46"/><circle cx="52" cy="-22" r="58"/><circle cx="112" cy="0" r="46"/><rect x="0" y="-10" width="112" height="56" rx="28"/></g>`;
const bukit = (y, tinggi, warna, geser = 0) => `<path d="M-40 1920 V ${y} Q ${220 + geser} ${y - tinggi} ${520 + geser} ${y} T 1120 ${y - tinggi * 0.3} V 1920 Z" fill="${warna}"/>`;
const gradien = (atas, bawah) => `<defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${atas}"/><stop offset="1" stop-color="${bawah}"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#gl)"/>`;
const melayang = (i, T, laju) => ((acak(i + 40) * 2100 - T * laju + 210000) % 2100) - 90;

const LATAR = {
  langit: (T) => gradien('#5CC8FF', '#C9F0FF') + taruh('<circle cx="60" cy="60" r="44" fill="#FFD84D"/>', 950, 170, 260, T * 6)
    + [0, 1, 2, 3].map((i) => awan(((acak(i) * 1400 + T * (10 + 8 * acak(i + 3))) % 1500) - 260, 250 + i * 330, 0.8 + acak(i + 9) * 0.5, 0.8)).join('')
    + bukit(1620, 150, '#7BD66B') + bukit(1740, 120, '#4FB25B', 200)
    + [0, 1, 2, 3, 4].map((i) => taruh(GAMBAR.bunga(i % 2 ? '#FF8FB1' : '#fff'), 90 + i * 230, 1800 + (i % 2) * 50, 74, T * 12 + i * 30)).join(''),
  hutan: (T) => gradien('#0F9D8A', '#BDEFD9')
    + [0, 1, 2, 3, 4, 5].map((i) => { const x = 40 + i * 210, y = 1520 + (i % 2) * 60; return `<rect x="${x - 16}" y="${y}" width="32" height="200" rx="12" fill="#8A5A36"/><circle cx="${x}" cy="${y}" r="${110 + 30 * (i % 3)}" fill="${i % 2 ? '#2F9E55' : '#3FAE5A'}"/>`; }).join('')
    + bukit(1720, 100, '#1F7A45') + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${f(acak(i) * 1080)}" cy="${f(melayang(i, T, 14))}" r="${f(6 + acak(i + 5) * 8)}" fill="#FFF3A6" opacity=".55"/>`).join(''),
  laut: (T) => gradien('#2D7FF0', '#10367A')
    + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<circle cx="${f(acak(i) * 1080 + Math.sin(T * 1.3 + i) * 18)}" cy="${f(melayang(i, T, 46))}" r="${f(10 + acak(i + 5) * 22)}" fill="none" stroke="#BDE6FF" stroke-width="4" opacity=".55"/>`).join('')
    + [0, 1, 2].map((i) => taruh(GAMBAR.ikan(), 1200 - ((acak(i + 2) * 1300 + T * (50 + i * 16)) % 1320), 660 + i * 430, 110 - i * 12, Math.sin(T * 2 + i) * 6)).join('')
    + `<path d="M-40 1920 V 1760 Q 130 ${1700 + Math.sin(T) * 20} 300 1760 T 640 1760 T 980 1760 T 1320 1760 V 1920 Z" fill="#F4D58D"/>`,
  malam: (T) => gradien('#2A1E5C', '#6B3FE0')
    + Array.from({ length: 26 }, (_, i) => bintang(acak(i) * 1080, acak(i + 40) * 1700, 8 + 14 * acak(i + 5), Math.sin(T * 0.7 + i) * 0.4, '#FFE066', 0.45 + 0.35 * Math.sin(T * 1.1 + i * 2))).join('')
    + '<circle cx="930" cy="200" r="90" fill="#FFF3C4"/><circle cx="890" cy="180" r="76" fill="#3C2A80"/>'
    + bukit(1720, 130, '#1C1446') + bukit(1810, 90, '#130D33', 160),
  peta: (T) => gradien('#FFE9B8', '#FFD891')
    + Array.from({ length: 9 }, (_, i) => `<path d="M${f(acak(i) * 1000)} ${f(acak(i + 20) * 1800)} q 40 -30 80 0 t 80 0" fill="none" stroke="#D9A44E" stroke-width="7" stroke-linecap="round" opacity=".55"/>`).join('')
    + taruh('<circle cx="60" cy="60" r="50" fill="#FFF4DC" stroke="#B5773B" stroke-width="6"/><path d="M60 16 L72 60 L60 104 L48 60 Z" fill="#C43A2B"/><path d="M60 104 L72 60 H48 Z" fill="#2A1E5C"/>', 140, 1760, 180, Math.sin(T * 0.8) * 14),
  permen: (T) => gradien('#FF8FB1', '#FFC9A3')
    + Array.from({ length: 22 }, (_, i) => `<circle cx="${f(acak(i) * 1080)}" cy="${f(melayang(i, T, 20))}" r="${f(16 + acak(i + 5) * 30)}" fill="${['#fff', '#FFE066', '#B6F0E4'][i % 3]}" opacity=".45"/>`).join(''),
};

/** Kertas warna-warni berjatuhan dari satu titik. */
function konfeti(t, x, y, n = 46) {
  if (t < 0 || t > 1.8) return '';
  const warna = ['#FFB81C', '#6B3FE0', '#FF8A1F', '#FF9EB5', '#34C3B0', '#FFFFFF'];
  let s = '';
  for (let i = 0; i < n; i += 1) {
    const a = acak(i + 1) * Math.PI * 2, v = 280 + 620 * acak(i + 90);
    const px = x + Math.cos(a) * v * t, py = y + Math.sin(a) * v * t + 700 * t * t;
    s += `<rect x="${f(px)}" y="${f(py)}" width="28" height="16" rx="4" fill="${warna[i % warna.length]}" opacity="${f(jepit(1.8 - t))}" transform="rotate(${f(acak(i) * 360 + t * 420)} ${f(px + 13)} ${f(py + 7)})"/>`;
  }
  return s;
}
