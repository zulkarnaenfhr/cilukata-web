// Latar di belakang tokoh Video Call: gambar SVG sederhana buatan sendiri, dipilih menurut tokohnya. Hanya hiasan.
// Bidang gambar 400 x 240 dan dipotong dari atas dan samping (`xMidYMax slice`), jadi benda penting diletakkan di
// bawah dan di kiri-kanan tokoh (tengah tertutup tokoh).
import type { ReactNode } from 'react';
import './adegan-panggilan.component.css';

/** Macam latar. */
export type NamaAdegan = 'asrama' | 'kafe' | 'kelas' | 'bambu' | 'taman';

/** Latar tiap tokoh di `panggilan.json` dan `panggilan_ja.json`. */
const ADEGAN_TOKOH: Readonly<Record<string, NamaAdegan>> = {
  wangming: 'asrama', kenta: 'asrama',
  lina: 'kafe', emma: 'kafe',
  zhang: 'kelas', brown: 'kelas', sensei: 'kelas',
  panda: 'bambu', 'panda-en': 'bambu', momo: 'bambu',
  jake: 'taman', yui: 'taman',
};

/** Latar untuk satu tokoh; tokoh yang belum terdaftar: panda di hutan bambu, orang di kamar asrama. */
export function adeganTokoh({ id, panda }: { id: string; panda: boolean }): NamaAdegan {
  return ADEGAN_TOKOH[id] ?? (panda ? 'bambu' : 'asrama');
}

/** Bidang penuh: dinding atau langit, lalu lantai mulai dari `lantai`. */
function Ruang({ dinding, lantai, alas }: { dinding: string; lantai: number; alas: string }) {
  return (
    <>
      <rect className={`adegan--${dinding}`} x="0" y="0" width="400" height="240" />
      <rect className={`adegan--${alas}`} x="0" y={lantai} width="400" height={240 - lantai} />
    </>
  );
}

/** Kamar asrama: jendela, poster, ranjang susun, dan meja belajar dengan lampu. */
function Asrama() {
  return (
    <>
      <Ruang dinding="asrama" lantai={196} alas="lantai" />
      <g transform="translate(16 0)">
        <rect className="adegan--kayu" x="44" y="62" width="84" height="66" rx="4" />
        <rect className="adegan--langit" x="50" y="68" width="72" height="54" />
        <circle className="adegan--lampu" cx="103" cy="84" r="9" />
        <path className="adegan--kayu" d="M84 68 h4 v54 h-4 z M50 93 h72 v4 h-72 z" />
      </g>
      <rect className="adegan--merah" x="146" y="70" width="28" height="36" rx="3" />
      <circle className="adegan--lampu" cx="160" cy="88" r="8" />
      <g transform="translate(-28 0)">
        {/* ranjang susun */}
        <path className="adegan--kayu-tua" d="M282 70 h8 v134 h-8 z M376 70 h8 v134 h-8 z" />
        <rect className="adegan--kayu" x="282" y="112" width="102" height="10" rx="3" />
        <rect className="adegan--merah" x="290" y="98" width="86" height="14" rx="6" />
        <rect className="adegan--putih" x="292" y="90" width="28" height="12" rx="5" />
        <rect className="adegan--kayu" x="282" y="178" width="102" height="10" rx="3" />
        <rect className="adegan--kain" x="290" y="162" width="86" height="16" rx="6" />
        <rect className="adegan--putih" x="292" y="152" width="28" height="13" rx="5" />
        <path className="adegan--kayu-tua" d="M352 112 h4 v66 h-4 z M366 112 h4 v66 h-4 z M352 134 h18 v4 h-18 z M352 156 h18 v4 h-18 z" />
      </g>
      <g transform="translate(24 0)">
        {/* meja belajar */}
        <path className="adegan--kayu-tua" d="M38 172 h7 v34 h-7 z M115 172 h7 v34 h-7 z" />
        <rect className="adegan--kayu" x="30" y="164" width="100" height="10" rx="3" />
        <path className="adegan--kayu-tua" d="M56 164 v-24 l18 -12 l3 4 l-16 11 v21 z" />
        <path className="adegan--lampu" d="M70 122 l20 10 l-12 8 z" />
        <rect className="adegan--kain" x="86" y="156" width="30" height="8" rx="2" />
        <rect className="adegan--merah" x="90" y="149" width="24" height="7" rx="2" />
      </g>
    </>
  );
}

/** Kafe: lampu gantung, papan menu, jendela, meja kasir, dan cangkir. */
function Kafe() {
  return (
    <>
      <Ruang dinding="kafe" lantai={200} alas="kayu-tua" />
      <path className="adegan--kayu-tua" d="M75 0 h3 v66 h-3 z M322 0 h3 v66 h-3 z" />
      <path className="adegan--merah" d="M58 84 Q76 52 95 84 Z M305 84 Q323 52 342 84 Z" />
      <ellipse className="adegan--lampu" cx="76" cy="85" rx="10" ry="6" />
      <ellipse className="adegan--lampu" cx="323" cy="85" rx="10" ry="6" />
      <g transform="translate(-22 0)">
        {/* jendela */}
        <rect className="adegan--putih" x="288" y="100" width="90" height="70" rx="6" />
        <rect className="adegan--langit" x="294" y="106" width="78" height="58" />
        <path className="adegan--putih" d="M331 106 h4 v58 h-4 z" />
        <circle className="adegan--daun" cx="310" cy="164" r="14" />
        <circle className="adegan--daun-tua" cx="356" cy="164" r="17" />
      </g>
      <g transform="translate(20 0)">
        {/* papan menu */}
        <rect className="adegan--kayu" x="42" y="100" width="78" height="52" rx="4" />
        <rect className="adegan--papan" x="47" y="105" width="68" height="42" />
        <path className="adegan--kapur" d="M55 112 h40 v3 h-40 z M55 122 h50 v3 h-50 z M55 132 h32 v3 h-32 z" />
      </g>
      {/* meja kasir dan cangkir */}
      <rect className="adegan--kayu" x="0" y="178" width="400" height="62" />
      <rect className="adegan--lantai" x="0" y="172" width="400" height="10" />
      <path className="adegan--putih" d="M52 154 h24 v12 a8 8 0 0 1 -8 8 h-8 a8 8 0 0 1 -8 -8 z M322 154 h24 v12 a8 8 0 0 1 -8 8 h-8 a8 8 0 0 1 -8 -8 z" />
      <path className="adegan--garis-putih" d="M76 157 q10 2 0 10 M346 157 q10 2 0 10" />
      <path className="adegan--garis-putih" d="M60 148 q-4 -6 0 -12 M69 148 q-4 -6 0 -12 M330 148 q-4 -6 0 -12 M339 148 q-4 -6 0 -12" />
      <path className="adegan--daun-tua" d="M108 174 q-12 -22 2 -30 q4 14 -2 30 q14 -20 24 -14 q-6 14 -24 14 z" />
    </>
  );
}

/** Kelas: papan tulis bercoret kapur, jam dinding, dan rak buku. */
function Kelas() {
  return (
    <>
      <Ruang dinding="kelas" lantai={198} alas="lantai" />
      <rect className="adegan--kayu" x="34" y="66" width="236" height="104" rx="6" />
      <rect className="adegan--papan" x="42" y="74" width="220" height="88" />
      {/* coretan kapur di kiri dan kanan tokoh, tanpa tulisan */}
      <path className="adegan--garis-kapur" d="M68 92 h46 M68 108 h34 M68 124 h52 M80 138 l12 16 l12 -16 z M226 90 a14 14 0 1 0 0.1 0 M212 128 h38 M220 144 h30" />
      <rect className="adegan--kayu-tua" x="34" y="170" width="236" height="6" rx="2" />
      <rect className="adegan--putih" x="52" y="165" width="18" height="5" rx="2" />
      <rect className="adegan--lampu" x="76" y="165" width="14" height="5" rx="2" />
      {/* jam */}
      <circle className="adegan--kayu-tua" cx="310" cy="80" r="21" />
      <circle className="adegan--putih" cx="310" cy="80" r="17" />
      <path className="adegan--kayu-tua" d="M309 68 h2 v13 h-2 z M310 79 h10 v2 h-10 z" />
      <g transform="translate(-26 0)">
        {/* rak buku */}
        <rect className="adegan--kayu" x="292" y="116" width="92" height="92" rx="4" />
        <path className="adegan--kayu-tua" d="M298 122 h80 v36 h-80 z M298 164 h80 v36 h-80 z" />
        <path className="adegan--merah" d="M304 130 h9 v28 h-9 z M350 172 h9 v28 h-9 z" />
        <path className="adegan--kain" d="M315 126 h9 v32 h-9 z M305 176 h10 v24 h-10 z M340 130 h9 v28 h-9 z" />
        <path className="adegan--lampu" d="M326 134 h9 v24 h-9 z M318 170 h9 v30 h-9 z" />
        <path className="adegan--daun" d="M352 128 h9 v30 h-9 z M362 174 h9 v26 h-9 z" />
      </g>
    </>
  );
}

/** Satu batang bambu dengan ruas dan beberapa daun. */
function Batang({ x, atas, tua, kiri }: { x: number; atas: number; tua: boolean; kiri: boolean }) {
  const arah = kiri ? -1 : 1;
  return (
    <>
      <rect className={tua ? 'adegan--daun-tua' : 'adegan--daun'} x={x} y={atas} width="13" height={220 - atas} rx="5" />
      {[atas + 34, atas + 80, atas + 126].map((y) => <rect key={y} className="adegan--kabut" x={x - 1} y={y} width="15" height="3" rx="1.5" />)}
      <path className={tua ? 'adegan--daun' : 'adegan--daun-tua'} d={`M${x + 6} ${atas + 34} q${18 * arah} -22 ${42 * arah} -14 q${-16 * arah} 20 ${-42 * arah} 14 z M${x + 6} ${atas + 80} q${14 * arah} -18 ${32 * arah} -8 q${-14 * arah} 16 ${-32 * arah} 8 z`} />
    </>
  );
}

/** Hutan bambu. */
function Bambu() {
  return (
    <>
      <Ruang dinding="kabut" lantai={206} alas="daun" />
      <Batang x={40} atas={20} tua kiri={false} />
      <Batang x={74} atas={64} tua={false} kiri={false} />
      <Batang x={106} atas={38} tua kiri />
      <Batang x={280} atas={46} tua kiri={false} />
      <Batang x={312} atas={72} tua={false} kiri />
      <Batang x={346} atas={28} tua kiri />
      <ellipse className="adegan--daun-tua" cx="60" cy="236" rx="90" ry="24" />
      <ellipse className="adegan--daun-tua" cx="348" cy="240" rx="96" ry="28" />
    </>
  );
}

/** Taman kota: langit, awan, gedung di kejauhan, pohon berbunga, dan bangku. */
function Taman() {
  return (
    <>
      <Ruang dinding="langit" lantai={190} alas="daun" />
      <path className="adegan--putih" d="M56 86 a14 14 0 0 1 24 -10 a18 18 0 0 1 32 4 a12 12 0 0 1 2 24 h-52 a10 10 0 0 1 -6 -18 z M276 70 a12 12 0 0 1 22 -6 a14 14 0 0 1 26 6 a9 9 0 0 1 0 18 h-44 a9 9 0 0 1 -4 -18 z" />
      <path className="adegan--kain" d="M128 190 v-58 h26 v58 z M160 190 v-84 h30 v84 z M232 190 v-66 h28 v66 z" />
      <path className="adegan--kayu-tua" d="M68 198 v-52 h12 v52 z M320 198 v-58 h13 v58 z" />
      <circle className="adegan--daun-tua" cx="74" cy="134" r="30" />
      <circle className="adegan--daun" cx="96" cy="150" r="20" />
      <circle className="adegan--bunga" cx="326" cy="124" r="34" />
      <circle className="adegan--bunga" cx="350" cy="146" r="22" />
      <circle className="adegan--bunga" cx="300" cy="146" r="20" />
      <path className="adegan--putih" d="M312 112 a3 3 0 1 0 0.1 0 M340 122 a3 3 0 1 0 0.1 0 M320 138 a3 3 0 1 0 0.1 0" />
      {/* bangku */}
      <path className="adegan--kayu" d="M88 180 h62 v8 h-62 z M88 194 h62 v8 h-62 z" />
      <path className="adegan--kayu-tua" d="M94 180 h6 v36 h-6 z M138 180 h6 v36 h-6 z" />
      <path className="adegan--lantai" d="M170 190 h60 l50 50 h-160 z" />
    </>
  );
}

/** Gambar tiap latar. */
const GAMBAR: Readonly<Record<NamaAdegan, () => ReactNode>> = { asrama: Asrama, kafe: Kafe, kelas: Kelas, bambu: Bambu, taman: Taman };

/** Latar yang memenuhi panggung. */
export function AdeganPanggilan({ nama }: { nama: NamaAdegan }) {
  const Gambar = GAMBAR[nama];
  return (
    <svg className="adegan" data-adegan={nama} viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <Gambar />
    </svg>
  );
}
