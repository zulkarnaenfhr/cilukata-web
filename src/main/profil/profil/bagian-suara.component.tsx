// Bagian "Latihan suara" di Profil: dua saklar untuk mematikan soal mendengar atau berbicara selama 1 jam,
// dengan keterangan bila soalnya memang tidak bisa dipakai (tanpa suara, Mode Anak, tanpa pengenalan ucapan).
import { SaklarGeser } from '@base/components/atoms';
import { BarisPengaturan } from '@base/components/molecules';
import { pesan } from '@base/helper/message/id.message';
import { formatJam } from '@base/helper/util/waktu.util';
import type { Session } from '@service/session.service';
import { useReducer } from 'react';

/** Dua saklar latihan suara. Sesi tidak memberi tahu perubahan, jadi bagian ini menggambar ulang dirinya sendiri. */
export function BagianSuara({ session }: { session: Session }) {
  const [, segarkan] = useReducer((n: number) => n + 1, 0);
  const bahasa = pesan(session.language === 'english' ? 'suara.bahasa.english' : 'suara.bahasa.mandarin');

  const berakhirDengar = session.listeningOffEnds;
  const berakhirBicara = session.speakingOffEnds;
  const tanpaSuara = session.voiceMissing;
  const anak = session.modes.restricted;
  const tanpaPengenal = !session.recognizer.supported;

  // Hal yang membuat soalnya memang tidak bisa dipakai didahulukan; pilihan pelajar (1 jam) baru sesudahnya.
  const ketDengar = tanpaSuara ? pesan('profil.latihan.tanpaSuara', { bahasa })
    : berakhirDengar !== null ? pesan('profil.latihan.nonaktifSampai', { jam: formatJam(berakhirDengar) }) : pesan('profil.latihan.aktif');
  const ketBicara = anak ? pesan('profil.latihan.anak') : tanpaPengenal ? pesan('profil.latihan.tanpaPengenal')
    : berakhirBicara !== null ? pesan('profil.latihan.nonaktifSampai', { jam: formatJam(berakhirBicara) }) : pesan('profil.latihan.aktif');

  return (
    <section className="profil__bagian" aria-labelledby="profil-latihan">
      <h2 id="profil-latihan" className="judul">{pesan('profil.latihan.judul')}</h2>
      <BarisPengaturan judul={pesan('profil.latihan.dengar')} keterangan={ketDengar} tekankan={!tanpaSuara && berakhirDengar !== null}>
        <SaklarGeser
          aktif={!session.listeningOff} label={pesan('profil.latihan.dengar')} disabled={tanpaSuara}
          onUbah={(nyala) => { session.userListeningOff = !nyala; segarkan(); }}
        />
      </BarisPengaturan>
      <BarisPengaturan judul={pesan('profil.latihan.bicara')} keterangan={ketBicara} tekankan={!anak && !tanpaPengenal && berakhirBicara !== null}>
        <SaklarGeser
          aktif={!session.speakingOff} label={pesan('profil.latihan.bicara')} disabled={anak || tanpaPengenal}
          onUbah={(nyala) => { session.userSpeakingOff = !nyala; segarkan(); }}
        />
      </BarisPengaturan>
      <p className="teks-kedua profil__catatan">{pesan('profil.latihan.catatan')}</p>
    </section>
  );
}
