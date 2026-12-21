// Bagian "Pengingat" di Profil: saklar, jam, dan keterangan jujur bahwa pengingat hanya muncul selama halaman terbuka.
import { SaklarGeser } from '@base/components/atoms';
import { BarisPengaturan } from '@base/components/molecules';
import { pesan } from '@base/helper/message/id.message';
import type { Session } from '@service/session.service';
import { useState } from 'react';

/** Menit sejak tengah malam menjadi "19:00" (bentuk isian jam). */
const keJam = (menit: number): string => `${String(Math.floor(menit / 60)).padStart(2, '0')}:${String(menit % 60).padStart(2, '0')}`;

/** Saklar dan jam pengingat harian. Halaman Profil menggambar ulang saat kemajuan berubah. */
export function BagianPengingat({ session }: { session: Session }) {
  const { notif, progress } = session;
  const [ditolak, setDitolak] = useState(false);
  const nyala = notif.didukung && progress.reminderOn;
  const perluIzin = notif.didukung && (ditolak || (progress.reminderOn && notif.izin() !== 'granted'));

  /** Menyalakan butuh izin notifikasi; ditanyakan saat saklar diketuk. */
  const ubah = async (baru: boolean): Promise<void> => {
    if (!baru) { setDitolak(false); progress.setReminderOn(false); return; }
    const izin = notif.izin() === 'granted' ? 'granted' : await notif.minta();
    setDitolak(izin !== 'granted');
    if (izin === 'granted') progress.setReminderOn(true);
  };

  return (
    <section className="profil__bagian" aria-labelledby="profil-pengingat">
      <h2 id="profil-pengingat" className="judul">{pesan('pengingat.judul')}</h2>
      <BarisPengaturan judul={pesan('pengingat.saklar')} keterangan={pesan('pengingat.saklar.ket')}>
        <SaklarGeser aktif={nyala} label={pesan('pengingat.saklar')} disabled={!notif.didukung} onUbah={(baru) => { void ubah(baru); }} />
      </BarisPengaturan>
      {nyala ? (
        <BarisPengaturan judul={pesan('pengingat.jam')}>
          <input
            type="time" className="profil__jam" aria-label={pesan('pengingat.jam')} value={keJam(progress.reminderMinutes)}
            onChange={(e) => {
              const [j, m] = e.target.value.split(':').map(Number);
              if (e.target.value !== '') progress.setReminderMinutes(j! * 60 + m!);
            }}
          />
        </BarisPengaturan>
      ) : null}
      <div role="status">{perluIzin ? <p className="profil__kabar profil__kabar--galat">{pesan('pengingat.ditolak')}</p> : null}</div>
      <p className="teks-kedua profil__catatan">{pesan(notif.didukung ? 'pengingat.jujur' : 'pengingat.tidakDidukung')}</p>
    </section>
  );
}
