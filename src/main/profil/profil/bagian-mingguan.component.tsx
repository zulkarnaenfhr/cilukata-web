// Laporan mingguan di Profil: XP tujuh hari sebagai batang, tiga angka, dan satu saran langkah berikutnya.
import { Kartu, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import { gayaVar } from '@base/helper/util/css.util';
import { useRouter } from '@base/hooks';
import type { LaporanMingguan } from '@service/progress-store.service';

const TUJUAN = { buku: '/buku', rutin: '/peta', simak: '/menyimak', panggilan: '/panggilan' } as const;

export function BagianMingguan({ laporan, bahasaTampilan }: { laporan: LaporanMingguan; bahasaTampilan: string }) {
  const router = useRouter();
  const puncak = Math.max(1, ...laporan.hari.map((h) => h.xp));
  const namaHari = new Intl.DateTimeFormat(bahasaTampilan === 'en' ? 'en-US' : 'id-ID', { weekday: 'short', timeZone: 'UTC' });
  return (
    <section className="profil__bagian" aria-labelledby="profil-mingguan">
      <h2 id="profil-mingguan" className="judul">{pesan('minggu.judul')}</h2>
      <Kartu kelas="profil__kartu">
        <p className="profil__judul-kecil">{pesan('minggu.ringkas', { hari: laporan.hariBelajar, xp: laporan.xp })}</p>
        <ul className="minggu__batang">
          {laporan.hari.map((h) => (
            <li key={h.tanggal} style={gayaVar({ '--tinggi': `${Math.round((h.xp / puncak) * 100)}%` })}>
              <i aria-hidden="true" />
              <span>{namaHari.format(new Date(`${h.tanggal}T00:00:00Z`))}</span>
              <span className="sr-saja">{pesan('umum.poin', { n: h.xp })}</span>
            </li>
          ))}
        </ul>
        <p className="teks-kedua">{pesan('minggu.angka', { kata: laporan.kata, salah: laporan.salah, simak: laporan.disimak })}</p>
        <p>{pesan(`minggu.saran.${laporan.saran}`)}</p>
        <Tombol gaya="kedua" kelas="btn--kecil" onKlik={() => router.go(TUJUAN[laporan.saran])}>{pesan(`minggu.tombol.${laporan.saran}`)}</Tombol>
      </Kartu>
    </section>
  );
}
