// Tokoh Video Call dan Menyimak: hewan desa yang sama dengan halaman Belajar, namanya tetap nama tokoh cerita.
// Mulut bergerak saat bicara, kepala sedikit miring saat mendengarkan, berkilau saat senang, dan bergelembung pikir
// saat menimbang jawaban (animasi di CSS; mati bila gerakan dikurangi).
import { TokohDesa, type NamaLatar, type NamaTokoh } from './desa.component';
import './tokoh-panggilan.component.css';

/** Hewan tiap tokoh di data panggilan (Mandarin, Inggris, Jepang). */
const HEWAN: Record<string, NamaTokoh> = {
  wangming: 'monyet', lina: 'kelinci', zhang: 'kura', panda: 'panda',
  jake: 'monyet', emma: 'kucing', brown: 'kura', 'panda-en': 'panda',
  yui: 'kucing', kenta: 'beruang', sensei: 'kura', momo: 'panda',
};

/** Tempat tinggal tiap hewan, dipakai sebagai latar panggilan. */
const RUMAH: Record<NamaTokoh, NamaLatar> = {
  kura: 'kelas', kucing: 'kedai', monyet: 'kota', kelinci: 'taman', beruang: 'kebun', panda: 'pustaka', katak: 'bioskop', pinguin: 'bioskop', pipit: 'taman',
};

/** Yang dibutuhkan untuk menggambar tokoh. */
export interface RupaTokoh {
  nama: string;
  id?: string;
  /** Hewan yang dipilih langsung (pembicara Menyimak, yang tidak punya id). */
  hewan?: NamaTokoh;
  panda?: boolean;
}

/** Hewan sebuah tokoh; tokoh yang belum dikenal menjadi kucing (atau panda). */
export function hewanTokoh({ id, hewan, panda }: Omit<RupaTokoh, 'nama'>): NamaTokoh {
  return hewan ?? HEWAN[id ?? ''] ?? (panda ? 'panda' : 'kucing');
}

/** Latar panggilan sebuah tokoh. */
export function latarTokoh(tokoh: Omit<RupaTokoh, 'nama'>): NamaLatar {
  return RUMAH[hewanTokoh(tokoh)];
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
    <span
      className="tokoh" data-bicara={bicara ? 'ya' : 'tidak'} data-mendengar={mendengar ? 'ya' : 'tidak'} data-ekspresi={ekspresi}
      {...(hiasan ? {} : { role: 'img', 'aria-label': tokoh.nama })}
    >
      <TokohDesa nama={hewanTokoh(tokoh)} ukuran={ukuran} bicara={bicara} />
      {ekspresi === 'biasa' ? null : (
        <svg className="tokoh__raut" viewBox="0 0 100 110" aria-hidden="true" focusable="false">
          {ekspresi === 'senang' ? <Kilau /> : <GelembungPikir />}
        </svg>
      )}
    </span>
  );
}
