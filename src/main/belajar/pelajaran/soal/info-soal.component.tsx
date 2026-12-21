// Kartu materi: penjelasan dan contoh. Tidak dinilai, jadi langsung siap dilanjutkan.
import { Ikon, Lencana, TeksMarkdown } from '@base/components/atoms';
import { BarisContoh } from '@base/components/organisms';
import { pesan } from '@base/helper/message/id.message';
import { useSimpanKata } from '@base/hooks';
import { useLaporDraf } from './lapor-draf.hook';
import { Petunjuk } from './soal-umum.component';
import type { PropsSoal } from './soal.model';

/** Tampilan kartu materi. */
export function InfoSoal({ soal, session, ubahDraf }: PropsSoal) {
  useLaporDraf(ubahDraf, { siap: true, benar: true, jawabanBenar: '' });
  const simpan = useSimpanKata(session);
  return (
    <div className="soal materi">
      <div className="materi__kepala">
        <Lencana gaya="hadiah"><Ikon nama="lampu" ukuran={14} />{pesan('info.materiBaru')}</Lencana>
        {soal.title ? <Petunjuk teks={soal.title} /> : null}
      </div>
      {soal.body ? <div className="materi__kotak"><TeksMarkdown teks={soal.body} /></div> : null}
      {soal.examples?.length ? (
        <div className="soal materi" role="list" aria-label={pesan('contoh.daftar')}>
          {soal.examples.map((c, i) => (
            <BarisContoh key={i} contoh={c} speech={session.speech} showPinyin={session.showPinyin} kursusInggris={session.language === 'english'} kartu role="listitem" simpan={simpan(c)} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
