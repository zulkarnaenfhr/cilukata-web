// Kotak tanya modal ("Keluar dulu?", "Lompat ke sini?"). Dipasang di dalam halaman yang memintanya,
// jadi ikut hilang bila halaman diganti (mis. tombol kembali browser). Keadaannya dari hook `useTanya`.
import { Tombol } from '@base/components/atoms';
import type { KeadaanTanya } from '@base/hooks/use-tanya.hook';
import { pesan } from '@base/helper/message/id.message';
import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import './kotak-tanya.component.css';

/**
 * Kotak tanya. Fokus awal di tombol batal (pilihan aman) dan kembali ke pemicu saat ditutup;
 * Esc sama dengan batal; Tab berputar di dalam kotak.
 */
export function KotakTanya({ pilihan, onJawab }: KeadaanTanya) {
  const id = useId();
  const kotak = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sebelumnya = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Tombol ada dua: setuju lalu batal (urutan di layar); fokus awal di batal.
    kotak.current?.querySelectorAll('button')[1]?.focus();
    return () => sebelumnya?.focus({ preventScroll: true });
  }, []);

  const tekan = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      // Esc hanya menutup kotak ini, tidak ikut menutup panel atau halaman di bawahnya.
      e.preventDefault();
      e.stopPropagation();
      onJawab(false);
    }
    if (e.key === 'Tab') {
      // Fokus berputar antara dua tombol supaya tidak keluar dari kotak.
      const urutan = [...(kotak.current?.querySelectorAll('button') ?? [])];
      const i = urutan.indexOf(document.activeElement as HTMLButtonElement);
      const ke = e.shiftKey ? (i <= 0 ? urutan.length - 1 : i - 1) : (i + 1) % urutan.length;
      e.preventDefault();
      urutan[ke]?.focus();
    }
  };

  return (
    <div className="dialog-latar" onKeyDown={tekan}>
      <div ref={kotak} className="dialog-kotak" role="alertdialog" aria-modal="true" aria-labelledby={`${id}j`} aria-describedby={`${id}p`}>
        <h2 id={`${id}j`}>{pilihan.judul}</h2>
        <p id={`${id}p`}>{pilihan.pesan}</p>
        <Tombol gaya={pilihan.berbahaya ? 'berbahaya' : 'utama'} onKlik={() => onJawab(true)}>{pilihan.ya}</Tombol>
        <Tombol gaya={pilihan.berbahaya ? 'utama' : 'kedua'} kelas={pilihan.berbahaya ? 'dialog__aman' : undefined} onKlik={() => onJawab(false)}>{pilihan.batal ?? pesan('umum.batal')}</Tombol>
      </div>
    </div>
  );
}
