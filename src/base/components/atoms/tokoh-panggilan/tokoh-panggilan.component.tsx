// Tokoh Video Call sebagai gambar SVG buatan sendiri: orang atau panda. Mulut bergerak saat bicara, mata berkedip,
// kepala sedikit miring saat mendengarkan, dan wajahnya senang atau berpikir (animasi di CSS; mati bila gerakan dikurangi).
// Warna kulit, rambut, dan baju berasal dari data tokoh; warna wajah dari tema.
import './tokoh-panggilan.component.css';

/** Yang dibutuhkan untuk menggambar tokoh. */
export interface RupaTokoh {
  nama: string;
  kulit: string;
  rambut: string;
  baju: string;
  rambutPanjang: boolean;
  kacamata: boolean;
  panda: boolean;
}

/** Raut wajah: senang sesudah jawaban diterima, berpikir selama jawaban ditimbang. */
export type EkspresiTokoh = 'biasa' | 'senang' | 'berpikir';

/** Pilihan gambar tokoh. */
export interface PropsTokohPanggilan {
  tokoh: RupaTokoh;
  /** Lebar dalam px. */
  ukuran?: number;
  bicara?: boolean;
  mendengar?: boolean;
  ekspresi?: EkspresiTokoh;
  /** Hanya hiasan (namanya sudah tertulis di dekatnya). */
  hiasan?: boolean;
}

/** Mulut: terbuka dan bergerak saat bicara; saat diam tersenyum, tertawa (senang), atau miring (berpikir). */
function Mulut({ bicara, ekspresi, y }: { bicara: boolean; ekspresi: EkspresiTokoh; y: number }) {
  if (!bicara && ekspresi === 'senang') {
    return (
      <>
        <path className="tokoh__tawa" d={`M42 ${y - 2.5} Q50 ${y - 0.5} 58 ${y - 2.5} Q56.5 ${y + 6.5} 50 ${y + 6.5} Q43.5 ${y + 6.5} 42 ${y - 2.5} Z`} />
        <ellipse className="tokoh__lidah" cx="50" cy={y + 3.8} rx="3.6" ry="1.8" />
      </>
    );
  }
  if (!bicara && ekspresi === 'berpikir') return <path className="tokoh__senyum tokoh__gumam" d={`M46 ${y + 1} Q50 ${y - 0.5} 55 ${y - 2}`} />;
  if (!bicara) return <path className="tokoh__senyum" d={`M44.5 ${y - 1.5} Q50 ${y + 4} 55.5 ${y - 1.5}`} />;
  return (
    <g className="tokoh__mulut">
      <ellipse className="tokoh__rongga" cx="50" cy={y} rx="4.7" ry="4" />
      <ellipse className="tokoh__lidah" cx="50" cy={y + 1.8} rx="2.6" ry="1.4" />
    </g>
  );
}

/** Satu mata berkilau; saat berpikir bola matanya melirik ke kanan atas. */
function Mata({ x, y, lirik }: { x: number; y: number; lirik: boolean }) {
  const px = lirik ? x + 1 : x;
  const py = lirik ? y - 1.4 : y;
  return (
    <>
      <ellipse className="tokoh__putih" cx={x} cy={y} rx="3.5" ry="3.8" />
      <circle className="tokoh__pupil" cx={px} cy={py} r="2.3" />
      <circle className="tokoh__putih" cx={px + 1} cy={py - 1} r="0.7" />
    </>
  );
}

/** Sepasang mata: melengkung saat senang, berkedip selainnya. */
function SepasangMata({ kiri, kanan, y, ekspresi }: { kiri: number; kanan: number; y: number; ekspresi: EkspresiTokoh }) {
  if (ekspresi === 'senang') {
    return <>{[kiri, kanan].map((x) => <path key={x} className="tokoh__mata-senang" d={`M${x - 3.8} ${y + 1.2} Q${x} ${y - 4.2} ${x + 3.8} ${y + 1.2}`} />)}</>;
  }
  const lirik = ekspresi === 'berpikir';
  return <g className="tokoh__mata"><Mata x={kiri} y={y} lirik={lirik} /><Mata x={kanan} y={y} lirik={lirik} /></g>;
}

/** Wajah dan badan orang. */
function Orang({ tokoh, bicara, ekspresi }: { tokoh: RupaTokoh; bicara: boolean; ekspresi: EkspresiTokoh }) {
  return (
    <>
      {tokoh.rambutPanjang ? <rect x="19" y="17" width="62" height="62" rx="20" fill={tokoh.rambut} /> : null}
      <rect x="11" y="72" width="78" height="44" rx="18" fill={tokoh.baju} />
      <rect x="42" y="64" width="16" height="13" rx="4" fill={tokoh.kulit} />
      <path className="tokoh__kerah" d="M42 72 H58 L50 81 Z" />
      <circle cx="25" cy="47" r="5" fill={tokoh.kulit} />
      <circle cx="75" cy="47" r="5" fill={tokoh.kulit} />
      <ellipse cx="50" cy="46" rx="25" ry="28" fill={tokoh.kulit} />
      {/* rambut atas */}
      <path fill={tokoh.rambut} d="M23 40 C20 8 80 8 77 40 Q69 30 55 29 Q33 28 23 40 Z" />
      {tokoh.rambutPanjang ? (
        <>
          <rect x="21" y="33" width="8" height="36" rx="4" fill={tokoh.rambut} />
          <rect x="71" y="33" width="8" height="36" rx="4" fill={tokoh.rambut} />
        </>
      ) : null}
      <rect x="35.5" y="39" width="9" height="1.8" rx="0.9" fill={tokoh.rambut} />
      {ekspresi === 'berpikir'
        ? <rect className="tokoh__alis-angkat" x="55.5" y="35.5" width="9" height="1.8" rx="0.9" fill={tokoh.rambut} transform="rotate(-10 60 36.4)" />
        : <rect x="55.5" y="39" width="9" height="1.8" rx="0.9" fill={tokoh.rambut} />}
      <SepasangMata kiri={40} kanan={60} y={45} ekspresi={ekspresi} />
      {tokoh.kacamata ? (
        <g className="tokoh__kacamata"><circle cx="40" cy="45" r="6.5" /><circle cx="60" cy="45" r="6.5" /><path d="M46.5 45 H53.5" /></g>
      ) : null}
      <circle className="tokoh__pipi" cx="35" cy="53" r="3.5" />
      <circle className="tokoh__pipi" cx="65" cy="53" r="3.5" />
      <rect className="tokoh__hidung" x="48.5" y="48" width="3" height="5" rx="1.5" />
      <Mulut bicara={bicara} ekspresi={ekspresi} y={59} />
    </>
  );
}

/** Wajah dan badan panda. */
function Panda({ bicara, ekspresi }: { bicara: boolean; ekspresi: EkspresiTokoh }) {
  return (
    <>
      <ellipse className="tokoh__bulu" cx="50" cy="100" rx="36" ry="28" />
      <ellipse className="tokoh__putih" cx="50" cy="102" rx="22" ry="19" />
      <circle className="tokoh__bulu" cx="23" cy="24" r="12" />
      <circle className="tokoh__bulu" cx="77" cy="24" r="12" />
      <ellipse className="tokoh__kepala-panda" cx="50" cy="50" rx="37" ry="32" />
      <ellipse className="tokoh__bulu" cx="36" cy="47" rx="9" ry="11" transform="rotate(25 36 47)" />
      <ellipse className="tokoh__bulu" cx="64" cy="47" rx="9" ry="11" transform="rotate(-25 64 47)" />
      {ekspresi === 'berpikir' ? <path className="tokoh__alis-panda tokoh__alis-angkat" d="M59 32 Q66 27.5 73 33" /> : null}
      <SepasangMata kiri={37} kanan={63} y={46} ekspresi={ekspresi} />
      <circle className="tokoh__pipi" cx="27" cy="62" r="4.5" />
      <circle className="tokoh__pipi" cx="73" cy="62" r="4.5" />
      <ellipse className="tokoh__bulu" cx="50" cy="59" rx="4.5" ry="3" />
      <Mulut bicara={bicara} ekspresi={ekspresi} y={68} />
    </>
  );
}

/** Kilau kecil di sekitar kepala saat senang. */
function Kilau() {
  return (
    <g className="tokoh__kilau">
      <path d="M9 16 Q10 21 15 22 Q10 23 9 28 Q8 23 3 22 Q8 21 9 16 Z" />
      <path d="M90 26 Q90.8 30 95 31 Q90.8 32 90 36 Q89.2 32 85 31 Q89.2 30 90 26 Z" />
      <path d="M85 5 Q85.6 8 88.5 8.6 Q85.6 9.2 85 12 Q84.4 9.2 81.5 8.6 Q84.4 8 85 5 Z" />
    </g>
  );
}

/** Gelembung pikir berisi tiga titik di atas kepala. */
function GelembungPikir() {
  return (
    <g className="tokoh__pikir">
      <circle className="tokoh__gelembung" cx="76" cy="19" r="2" />
      <ellipse className="tokoh__gelembung" cx="86" cy="9" rx="13" ry="8" />
      {[80, 86, 92].map((x) => <circle key={x} className="tokoh__pikir-titik" cx={x} cy="9" r="2" />)}
    </g>
  );
}

/** Gambar tokoh. */
export function TokohPanggilan({ tokoh, ukuran = 160, bicara = false, mendengar = false, ekspresi = 'biasa', hiasan = false }: PropsTokohPanggilan) {
  return (
    <span className="tokoh" data-bicara={bicara ? 'ya' : 'tidak'} data-mendengar={mendengar ? 'ya' : 'tidak'} data-ekspresi={ekspresi}>
      <svg
        viewBox="0 0 100 110" width={ukuran} height={Math.round(ukuran * 1.1)} focusable="false"
        {...(hiasan ? { 'aria-hidden': true } : { role: 'img', 'aria-label': tokoh.nama })}
      >
        {tokoh.panda ? <Panda bicara={bicara} ekspresi={ekspresi} /> : <Orang tokoh={tokoh} bicara={bicara} ekspresi={ekspresi} />}
        {ekspresi === 'senang' ? <Kilau /> : null}
        {ekspresi === 'berpikir' ? <GelembungPikir /> : null}
      </svg>
    </span>
  );
}
