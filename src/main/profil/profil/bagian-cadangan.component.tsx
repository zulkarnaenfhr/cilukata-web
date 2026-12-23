// Bagian "Cadangan kemajuan" di Profil: simpan berkas cadangan, pulihkan dari berkas (diperiksa dulu, galat jelas),
// dan status penjagaan data oleh browser (`navigator.storage.persist()`). Khusus halaman Profil.
import { Kartu, Peringatan, Tombol } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import { lokalTampilan } from '@base/helper/message/tampilan.message';
import { bacaBerkasTeks } from '@base/helper/util/berkas.util';
import { unduhBerkas } from '@base/helper/util/unduh.util';
import { angka } from '@base/helper/util/teks.util';
import type { PilihanTanya } from '@base/hooks';
import { buatCadangan, namaBerkasCadangan, periksaCadangan, teksCadangan } from '@service/backup.service';
import type { Session } from '@service/session.service';
import { useEffect, useRef, useState } from 'react';

/** Pilihan bagian. */
export interface PropsBagianCadangan {
  session: Session;
  /** Kotak tanya milik halaman (`useTanya`). */
  tanya: (pilihan: PilihanTanya) => Promise<boolean>;
  /** Dipanggil setelah kemajuan diganti dari cadangan (halaman memuat ulang datanya). */
  onDipulihkan: () => void;
}

/** Pesan yang tampil di bawah tombol: info biasa atau galat. */
interface Kabar {
  galat: boolean;
  teks: string;
}

/** Tanggal cadangan untuk kalimat konfirmasi, mis. "21 Desember 2026"; kosong bila tidak diketahui. */
function tanggalCadangan(iso: string): string {
  if (iso === '') return '';
  return new Intl.DateTimeFormat(lokalTampilan(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
}

/** Bagian cadangan dan penjagaan data. */
export function BagianCadangan({ session, tanya, onDipulihkan }: PropsBagianCadangan) {
  const [kabar, setKabar] = useState<Kabar | null>(null);
  /** null: belum diketahui; true/false: janji browser. */
  const [dijaga, setDijaga] = useState<boolean | null>(null);
  const [ditolak, setDitolak] = useState(false);
  const berkas = useRef<HTMLInputElement>(null);
  const hidup = useRef(true);

  useEffect(() => {
    hidup.current = true;
    void session.isPersisted().then((ya) => { if (hidup.current) setDijaga(ya); });
    return () => { hidup.current = false; };
  }, [session]);

  /** Mengunduh berkas cadangan kemajuan sekarang. */
  const ekspor = (): void => {
    const sekarang = new Date();
    const nama = namaBerkasCadangan(sekarang);
    unduhBerkas(nama, teksCadangan(buatCadangan(session.progress.snapshot(), sekarang, session.library.snapshot(), session.tampilan.bahasa)));
    setKabar({ galat: false, teks: pesan('cadangan.diekspor', { nama }) });
  };

  /** Membaca berkas pilihan pelajar, memeriksanya, lalu (setelah konfirmasi) mengganti kemajuan. */
  const impor = async (file: File | undefined): Promise<void> => {
    if (berkas.current) berkas.current.value = ''; // supaya berkas yang sama bisa dipilih lagi
    if (!file) return;
    setKabar(null);
    let teks: string;
    try { teks = await bacaBerkasTeks(file); } catch { setKabar({ galat: true, teks: pesan('cadangan.galat.baca') }); return; }
    const hasil = periksaCadangan(teks, file.size);
    if (!hasil.ok) { setKabar({ galat: true, teks: pesan(`cadangan.galat.${hasil.alasan}`) }); return; }
    const { kemajuan, dibuat } = hasil.cadangan;
    const tanggal = tanggalCadangan(dibuat);
    const setuju = await tanya({
      judul: pesan('cadangan.tanya.judul'),
      pesan: pesan('cadangan.tanya.isi', {
        xp: angka(kemajuan.xp), pelajaran: angka(Object.values(kemajuan.completed).filter((n) => n > 0).length),
        tanggal: tanggal ? pesan('cadangan.tanya.tanggal', { tanggal }) : '',
      }),
      ya: pesan('cadangan.tanya.ya'), batal: pesan('umum.batal'), berbahaya: true,
    });
    if (!setuju) return;
    session.progress.replaceAll(kemajuan);
    // Cadangan lama tanpa catatan menulis tidak menghapus catatan yang ada.
    if (hasil.cadangan.pustaka) session.library.replaceAll(hasil.cadangan.pustaka);
    // Sebelum pesan berhasil, supaya pesannya sudah dalam bahasa cadangan.
    if (hasil.cadangan.tampilan) session.tampilan.pilih(hasil.cadangan.tampilan);
    setKabar({ galat: false, teks: pesan('cadangan.berhasil') });
    onDipulihkan();
  };

  /** Meminta browser menjaga data situs. */
  const mintaJaga = async (): Promise<void> => {
    const ya = await session.requestPersistence();
    if (!hidup.current) return;
    setDijaga(ya);
    setDitolak(!ya);
  };

  return (
    <section className="profil__bagian" aria-labelledby="profil-cadangan">
      <h2 id="profil-cadangan" className="judul">{pesan('cadangan.judul')}</h2>
      {!session.progress.saveOk ? <Peringatan>{pesan('cadangan.penuh')}</Peringatan> : null}
      <Kartu kelas="profil__kartu">
        <p className="teks-kedua">{pesan(session.akun.aktif ? 'cadangan.isi.akun' : 'cadangan.isi')}</p>
        <Tombol gaya="kedua" onKlik={ekspor}>{pesan('cadangan.ekspor')}</Tombol>
        <Tombol gaya="kedua" onKlik={() => berkas.current?.click()}>{pesan('cadangan.impor')}</Tombol>
        <input
          ref={berkas} type="file" accept="application/json,.json" hidden aria-label={pesan('cadangan.pilihBerkas')}
          onChange={(e) => { void impor(e.target.files?.[0]); }}
        />
        <div role="status">
          {kabar && !kabar.galat ? <p className="profil__kabar">{kabar.teks}</p> : null}
        </div>
        <div role="alert">
          {kabar?.galat ? <p className="profil__kabar profil__kabar--galat">{kabar.teks}</p> : null}
        </div>
      </Kartu>
      <Kartu kelas="profil__kartu">
        <p className="profil__judul-kecil">{pesan('cadangan.simpanan.judul')}</p>
        <p className="teks-kedua" role="status">
          {dijaga === true ? pesan('cadangan.simpanan.dijaga') : ditolak ? pesan('cadangan.simpanan.ditolak') : pesan('cadangan.simpanan.belum')}
        </p>
        {dijaga !== true ? <Tombol gaya="kedua" onKlik={() => { void mintaJaga(); }}>{pesan('cadangan.simpanan.minta')}</Tombol> : null}
      </Kartu>
    </section>
  );
}
