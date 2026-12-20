// Percakapan bergaya chat: baris muncul satu per satu, tiap baris bisa diketuk untuk didengar, pinyin dan arti
// bisa disembunyikan. Tidak dinilai; Lanjut aktif setelah semua baris terbuka. Padanan `DialogExerciseView` iOS.
import { Ikon, Lencana, Tombol } from '@base/components/atoms';
import { GelembungPercakapan, Sakelar } from '@base/components/molecules';
import { languageInfo } from '@base/entity/app-language.model';
import type { DialogLine } from '@base/entity/course.model';
import { warnaAvatar } from '@base/helper/constants/tema.constants';
import { pesan } from '@base/helper/message/id.message';
import { useEffect, useRef, useState } from 'react';
import { useLaporDraf } from './lapor-draf.hook';
import { Petunjuk } from './soal-umum.component';
import type { PropsSoal } from './soal.model';

/** Tampilan soal percakapan. */
export function PercakapanSoal({ soal, session, ubahDraf }: PropsSoal) {
  const baris: readonly DialogLine[] = soal.lines ?? [];
  const saya = session.speaker;
  const [terbuka, setTerbuka] = useState(Math.min(1, baris.length));
  const [tampilPinyin, setTampilPinyin] = useState(session.showPinyin);
  const [tampilArti, setTampilArti] = useState(true);
  const daftar = useRef<HTMLUListElement>(null);
  const perluGulir = useRef(false);
  useLaporDraf(ubahDraf, { siap: terbuka >= baris.length, benar: true, jawabanBenar: '' });

  // Baris pertama langsung dibacakan sebentar setelah soal muncul.
  useEffect(() => {
    if (!baris[0]) return;
    const id = window.setTimeout(() => session.speech.speakAuto(baris[0]!.hz), 400);
    return () => window.clearTimeout(id);
  }, []);

  // Sesudah "Baris berikutnya", baris baru digulir ke terlihat.
  useEffect(() => {
    if (!perluGulir.current) return;
    perluGulir.current = false;
    const baru = daftar.current?.lastElementChild;
    if (baru && typeof baru.scrollIntoView === 'function') baru.scrollIntoView({ block: 'nearest' });
  }, [terbuka]);

  /** Tokoh utama selalu di kanan; pembicara pertama di kiri bila tokoh utama tidak ikut bicara. */
  const dikanan = (l: DialogLine): boolean => {
    if (l.speaker === saya) return true;
    if (baris.some((x) => x.speaker === saya)) return false;
    return l.speaker !== baris[0]?.speaker;
  };

  const berikutnya = (): void => {
    session.speech.speak(baris[terbuka]!.hz);
    perluGulir.current = true;
    setTerbuka(terbuka + 1);
  };
  const putarSemua = (): void => {
    session.speech.speakSequence(baris.map((l) => l.hz));
    setTerbuka(baris.length);
  };

  return (
    <div className="soal">
      <Lencana><Ikon nama="percakapan" ukuran={14} />{pesan('dialog.judul')}</Lencana>
      <Petunjuk teks={soal.title ?? pesan('dialog.judul')} />
      <div className="dialog__alat">
        {baris.some((l) => l.py) ? <Sakelar nama={languageInfo(session.language).readingLabel} aktif={tampilPinyin} onUbah={() => setTampilPinyin(!tampilPinyin)} /> : null}
        <Sakelar nama={pesan('dialog.arti')} aktif={tampilArti} onUbah={() => setTampilArti(!tampilArti)} />
        <span className="spasi" />
        <button type="button" className="putar-semua" onClick={putarSemua}><Ikon nama="main" ukuran={16} />{pesan('dialog.putarSemua')}</button>
      </div>
      <ul ref={daftar} className="dialog__daftar" aria-live="polite" aria-label={pesan('dialog.judul')}>
        {baris.slice(0, terbuka).map((l, i) => (
          <GelembungPercakapan
            key={i} nama={l.speaker} hz={l.hz} py={l.py} arti={l.id} kanan={dikanan(l)} warna={warnaAvatar(l.speaker, saya)}
            tampilPinyin={tampilPinyin} tampilArti={tampilArti} onKlik={() => session.speech.speak(l.hz)}
          />
        ))}
      </ul>
      <div>
        {terbuka < baris.length ? (
          <Tombol gaya="kedua" onKlik={berikutnya}>
            <Ikon nama="percakapan" ukuran={20} />{pesan('dialog.berikutnya', { n: terbuka, total: baris.length })}
          </Tombol>
        ) : null}
      </div>
    </div>
  );
}
