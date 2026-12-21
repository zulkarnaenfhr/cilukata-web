// Lembar pilihan sebelum menelepon cerita panjang yang belum tamat: lanjut dari babak tersimpan atau mulai dari awal.
// Menutup lembar tidak memulai telepon dan tidak mengubah kemajuan.
import { Tombol } from '@base/components/atoms';
import { JUMLAH_BABAK } from '@base/entity/panggilan.model';
import { pesan } from '@base/helper/message/id.message';
import { useEffect, useId, useRef, type KeyboardEvent } from 'react';

/** Pilihan lembar. */
export interface PropsPilihCerita {
  judul: string;
  /** Nama teman bicara. */
  nama: string;
  /** Babak tersimpan. */
  babak: number;
  judulBabak: string;
  onPilih: (babak: number) => void;
  onTutup: () => void;
}

/** Lembar pilihan cerita. */
export function PilihCerita({ judul, nama, babak, judulBabak, onPilih, onTutup }: PropsPilihCerita) {
  const id = useId();
  const kotak = useRef<HTMLDivElement>(null);

  // Fokus ke tombol utama, lalu kembali ke pemicunya saat ditutup.
  useEffect(() => {
    const sebelumnya = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    kotak.current?.querySelector('button')?.focus();
    return () => sebelumnya?.focus({ preventScroll: true });
  }, []);

  /** Esc menutup; Tab berputar di dalam lembar. */
  const tekan = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onTutup();
    }
    if (e.key === 'Tab') {
      const urutan = [...(kotak.current?.querySelectorAll('button') ?? [])];
      const i = urutan.indexOf(document.activeElement as HTMLButtonElement);
      const ke = e.shiftKey ? (i <= 0 ? urutan.length - 1 : i - 1) : (i + 1) % urutan.length;
      e.preventDefault();
      urutan[ke]?.focus();
    }
  };

  return (
    <div className="hub__latar" onKeyDown={tekan}>
      <div ref={kotak} className="hub__lembar" role="dialog" aria-modal="true" aria-labelledby={`${id}j`}>
        <h2 id={`${id}j`} className="judul">{judul}</h2>
        <p className="teks-kedua">{pesan('panggilan.pilih.isi', { total: JUMLAH_BABAK, nama })}</p>
        <p className="hub__lembar-babak">{pesan('panggilan.pilih.babak', { n: babak, judul: judulBabak })}</p>
        <Tombol onKlik={() => onPilih(babak)}>{pesan('panggilan.pilih.lanjut', { n: babak })}</Tombol>
        <Tombol gaya="kedua" onKlik={() => onPilih(1)}>{pesan('panggilan.pilih.awal')}</Tombol>
        <Tombol gaya="kedua" onKlik={onTutup}>{pesan('umum.tutup')}</Tombol>
      </div>
    </div>
  );
}
