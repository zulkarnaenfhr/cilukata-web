// Memasangkan: ketuk satu kotak di kiri dan satu di kanan. Yang cocok terkunci hijau sebentar lalu redup;
// yang tidak cocok berkedip merah. Setelah semuanya terpasang, tombol Lanjut aktif (dihitung benar, seperti iOS).
import { OpsiJawaban, type KeadaanOpsi } from '@base/components/molecules';
import { pesan } from '@base/helper/message/id.message';
import { adaAksara } from '@base/helper/util/teks.util';
import { useTunda } from '@base/hooks';
import { useState } from 'react';
import { useLaporDraf } from './lapor-draf.hook';
import { Petunjuk } from './soal-umum.component';
import type { PropsSoal } from './soal.model';

/** Satu kotak di kolom kiri atau kanan. */
interface Kotak {
  id: string;
  teks: string;
  /** Nomor pasangan di data. */
  pasang: number;
  kiri: boolean;
}

/** Keadaan permainan: kotak yang dipilih, pasangan yang sudah cocok, tampilan tiap kotak, dan kabar untuk pembaca layar. */
interface Keadaan {
  pilihKiri: string | null;
  pilihKanan: string | null;
  terpasang: number[];
  tampilan: Record<string, KeadaanOpsi>;
  kabar: string;
}

/** Lama kotak cocok/salah menyala. */
const KEDIP_MS = 500;

/** Tampilan soal pasangkan. */
export function PasangkanSoal({ soal, session, ubahDraf }: PropsSoal) {
  const inggris = session.language === 'english';
  const data = (soal.pairs ?? []).filter((p) => p.length === 2);
  const tunda = useTunda();
  // Kotak tiap kolom diacak sekali: kiri dulu, lalu kanan.
  const [kolom] = useState(() => {
    const buat = (kiri: boolean): Kotak[] => session.shuffle(data.map((p, pasang) => ({ teks: p[kiri ? 0 : 1]!, pasang })))
      .map((x, i) => ({ ...x, kiri, id: `${kiri ? 'k' : 'n'}${i}` }));
    const k = buat(true);
    return { kiri: k, kanan: buat(false) };
  });
  const semua = [...kolom.kiri, ...kolom.kanan];
  const [s, setS] = useState<Keadaan>({ pilihKiri: null, pilihKanan: null, terpasang: [], tampilan: {}, kabar: '' });
  useLaporDraf(ubahDraf, { siap: data.length > 0 && s.terpasang.length === data.length, benar: true, jawabanBenar: '' });

  /** Memeriksa dua kotak yang dipilih. */
  const nilai = (a: Kotak, b: Kotak, dasar: Keadaan): Keadaan => {
    if (a.pasang === b.pasang) {
      const terpasang = [...dasar.terpasang, a.pasang];
      session.sound.play('match');
      tunda(KEDIP_MS, () => setS((p) => ({ ...p, tampilan: { ...p.tampilan, [a.id]: 'nonaktif', [b.id]: 'nonaktif' } })));
      return {
        ...dasar, pilihKiri: null, pilihKanan: null, terpasang,
        tampilan: { ...dasar.tampilan, [a.id]: 'benar', [b.id]: 'benar' },
        kabar: terpasang.length === data.length ? pesan('pasang.semua') : pesan('pasang.cocok', { a: a.teks, b: b.teks }),
      };
    }
    session.sound.play('wrong');
    tunda(KEDIP_MS, () => setS((p) => ({
      ...p,
      tampilan: { ...p.tampilan, ...Object.fromEntries([a, b].filter((k) => !p.terpasang.includes(k.pasang)).map((k) => [k.id, 'normal'])) },
    })));
    return { ...dasar, pilihKiri: null, pilihKanan: null, tampilan: { ...dasar.tampilan, [a.id]: 'salah', [b.id]: 'salah' }, kabar: pesan('pasang.belum') };
  };

  const ketuk = (k: Kotak): void => {
    if (s.terpasang.includes(k.pasang)) return;
    // Hanzi dan kata di kolom kiri kursus Inggris dibacakan; kolom arti (Indonesia) tidak.
    if (adaAksara(k.teks) || (k.kiri && inggris)) session.speech.speakAuto(k.teks);
    const lama = k.kiri ? s.pilihKiri : s.pilihKanan;
    const tampilan = { ...s.tampilan };
    if (lama && lama !== k.id) tampilan[lama] = 'normal';
    tampilan[k.id] = 'terpilih';
    const baru: Keadaan = { ...s, tampilan, pilihKiri: k.kiri ? k.id : s.pilihKiri, pilihKanan: k.kiri ? s.pilihKanan : k.id };
    const a = semua.find((x) => x.id === baru.pilihKiri);
    const b = semua.find((x) => x.id === baru.pilihKanan);
    setS(a && b ? nilai(a, b, baru) : baru);
  };

  /** Satu kolom kotak. */
  const gambarKolom = (daftar: Kotak[], nama: string) => (
    <ul className="pasang__kolom" aria-label={nama}>
      {daftar.map((k) => {
        const tampilan = s.tampilan[k.id] ?? 'normal';
        return (
          <li key={k.id}>
            <OpsiJawaban
              teks={k.teks} keadaan={tampilan} kelas={adaAksara(k.teks) ? 'opsi--hanzi hanzi' : undefined}
              // Benar dan salah tidak hanya dibedakan oleh warna: ada tanda centang atau silang di sudut kotak.
              tanda={tampilan === 'benar' ? 'periksa' : tampilan === 'salah' ? 'silang' : undefined}
              ditekan={tampilan === 'terpilih'} disabled={s.terpasang.includes(k.pasang)} onKlik={() => ketuk(k)}
            />
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="soal">
      <Petunjuk teks={soal.prompt ?? pesan('pasang.petunjuk')} />
      <div className="pasang">{gambarKolom(kolom.kiri, pesan('pasang.kiri'))}{gambarKolom(kolom.kanan, pesan('pasang.kanan'))}</div>
      <div className="sr-saja" role="status">{s.kabar}</div>
    </div>
  );
}
