// Soal bicara. Penilaian ucapan (pengenalan suara browser) dibuat di T15; sebelum itu, dan di Mode Anak yang
// mematikan soal bicara, halaman pelajaran memakai `adapted` sehingga soal ini hampir tidak pernah tampil. Bila tetap
// tampil (pelajaran yang seluruh soal nilainya hilang), pelajar diminta membaca dengan suara keras tanpa dinilai.
import { TeksMarkdown } from '@base/components/atoms';
import { KartuSoal } from '@base/components/organisms';
import { pesan } from '@base/helper/message/id.message';
import { useLaporDraf } from './lapor-draf.hook';
import { Petunjuk } from './soal-umum.component';
import type { PropsSoal } from './soal.model';

/** Tampilan soal bicara tanpa penilaian. */
export function BicaraSoal({ soal, session, ubahDraf }: PropsSoal) {
  useLaporDraf(ubahDraf, { siap: true, benar: true, jawabanBenar: '' });
  return (
    <div className="soal">
      <Petunjuk teks={soal.prompt ?? pesan('bicara.petunjuk')} />
      {soal.question ? <KartuSoal speech={session.speech} showPinyin={session.showPinyin} teks={soal.question} sub={soal.questionSub} audio={soal.audio ?? soal.question} /> : null}
      {soal.body ? <p className="teks-kedua"><TeksMarkdown teks={soal.body} /></p> : null}
      <p className="bicara__catatan" role="status">{pesan('bicara.catatan')}</p>
    </div>
  );
}
