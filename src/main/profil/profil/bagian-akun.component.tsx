// Bagian "Akun" di Profil: email yang masuk, keadaan simpanan, keluar, dan hapus akun. Khusus halaman Profil.
import { Kartu, Peringatan, Tombol } from '@base/components/atoms';
import { AkunError, type AkunPort } from '@base/entity/akun.model';
import { pesan } from '@base/helper/message/id.message';
import type { PilihanTanya } from '@base/hooks';
import { useState } from 'react';

/** Pilihan bagian. */
export interface PropsBagianAkun {
  akun: AkunPort;
  /** Mode Anak: email ditampilkan tersamar. */
  samarkan: boolean;
  tanya: (pilihan: PilihanTanya) => Promise<boolean>;
}

/** `s***@contoh.id` */
export function emailSamar(email: string): string {
  const [nama = '', domain = ''] = email.split('@');
  return `${nama.slice(0, 1)}***@${domain}`;
}

/** Keluar akun setelah konfirmasi; ditanya lagi bila masih ada kemajuan yang belum tersimpan. */
export async function keluarAkun(akun: AkunPort, tanya: PropsBagianAkun['tanya']): Promise<void> {
  const setuju = await tanya({ judul: pesan('akun.keluar.judul'), pesan: pesan('akun.keluar.isi'), ya: pesan('akun.keluar.ya'), batal: pesan('umum.batal') });
  if (!setuju || await akun.keluar()) return;
  const tetap = await tanya({ judul: pesan('akun.keluar.judul'), pesan: pesan('akun.keluar.belum'), ya: pesan('akun.keluar.ya'), batal: pesan('umum.batal'), berbahaya: true });
  if (tetap) await akun.keluar(true);
}

/** Bagian akun. */
export function BagianAkun({ akun, samarkan, tanya }: PropsBagianAkun) {
  const [galat, setGalat] = useState('');

  const hapus = async (): Promise<void> => {
    const setuju = await tanya({ judul: pesan('akun.hapus.judul'), pesan: pesan('akun.hapus.isi'), ya: pesan('akun.hapus.ya'), batal: pesan('umum.batal'), berbahaya: true });
    if (!setuju) return;
    setGalat('');
    try { await akun.hapus(); } catch (g) { setGalat(pesan(`akun.galat.${g instanceof AkunError ? g.jenis : 'server'}`)); }
  };

  return (
    <section className="profil__bagian" aria-labelledby="profil-akun">
      <h2 id="profil-akun" className="judul">{pesan('akun.judul')}</h2>
      <Kartu kelas="profil__kartu">
        <p className="profil__judul-kecil">{pesan('akun.sebagai', { email: samarkan ? emailSamar(akun.email) : akun.email })}</p>
        <p className="teks-kedua" role="status">{pesan(`akun.status.${akun.status}`)}</p>
        {akun.status === 'pindah' ? <Tombol onKlik={() => { void akun.pakaiDiSini(); }}>{pesan('akun.pakaiDiSini')}</Tombol> : null}
        {galat ? <Peringatan>{galat}</Peringatan> : null}
        <Tombol gaya="berbahaya" onKlik={() => { void hapus(); }}>{pesan('akun.hapus')}</Tombol>
      </Kartu>
    </section>
  );
}
