// Kerangka tab Kamus yang dipakai ketiga kursus: gambar pustaka, judul, isi, lalu menu latihan di halaman awal.
import { FotoHewan, Ikon, TokohDesa } from '@base/components/atoms';
import { KepalaGambar } from '@base/components/molecules';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import type { AppLanguage } from '@base/entity/app-language.model';
import { pesan } from '@base/helper/message/id.message';
import { usePemuat, useSession } from '@base/hooks';
import { tesTersedia } from '@service/placement.service';
import type { ReactNode, Ref } from 'react';
import { TautanKartu } from '../../kartu-hafalan/tautan-kartu.component';

export function BingkaiKamus({ akar, bahasa, judul, children }: { akar: Ref<HTMLElement>; bahasa?: AppLanguage; judul: string; children: ReactNode }) {
  return (
    <TataLetakBertab aktif="kamus" bahasa={bahasa}>
      <TataLetakSatuKolom akarRef={akar} kelas="kamus berlembar">
        <KepalaGambar tempat="pustaka"><TokohDesa nama="panda" ukuran={150} /></KepalaGambar>
        <div className="lembar">
          <h1 className="judul judul--besar" tabIndex={-1}>{judul}</h1>
          {children}
        </div>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}

/** Baris menu: kartu hafalan, menulis (bukan kursus Inggris), menyimak, dan tes penempatan. */
export function MenuKamus() {
  const session = useSession();
  const course = usePemuat(() => session.course().catch(() => null), [session, session.language, session.modes.mode]);
  const baris = [
    ...(session.language === 'english' ? [] : [['#/menulis', 'katak', pesan('nav.menulis'), pesan('kamus.menu.tulis')] as const]),
    ['#/menyimak', 'monyet', pesan('simak.judul'), pesan('kamus.menu.simak')] as const,
    ...(course && tesTersedia(course) ? [['#/tes-penempatan', 'kura', pesan('tes.judul'), pesan('kamus.menu.tes')] as const] : []),
  ];
  return (
    <nav className="kamus__menu" aria-label={pesan('belajar.tambahan')}>
      <TautanKartu />
      {baris.map(([alamat, hewan, teks, ket]) => (
        <a key={alamat} className="tautan-kartu" href={alamat}>
          <FotoHewan nama={hewan} />
          <span className="tautan-kartu__judul">{teks}<span className="tautan-kartu__ket">{ket}</span></span>
          <Ikon nama="kembali" ukuran={16} />
        </a>
      ))}
    </nav>
  );
}
