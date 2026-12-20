// Kotak tanya modal ("Keluar dulu?", "Lompat ke sini?"). Dipasang di dalam layar yang memintanya,
// jadi ikut hilang bila layar diganti (mis. tombol kembali browser).
import { el, tambah } from '@base/helper/util/dom.util';

/** Isi kotak tanya. */
export interface PilihanTanya {
  judul: string;
  pesan: string;
  /** Tulisan tombol setuju. */
  ya: string;
  /** Tulisan tombol batal. */
  batal?: string;
  /** Tombol setuju bergaya berbahaya (merah). */
  berbahaya?: boolean;
}

let nomor = 0;

/**
 * Menampilkan kotak tanya di `induk`. Fokus awal di tombol batal (pilihan aman); Esc sama dengan batal;
 * Tab berputar di dalam kotak. Mengembalikan true bila pelajar setuju.
 */
export function tanya(induk: HTMLElement, pilihan: PilihanTanya): Promise<boolean> {
  return new Promise((selesai) => {
    const id = `dlg${++nomor}`;
    const sebelumnya = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const batal = el('button', { type: 'button', kelas: 'btn btn--kedua' }, pilihan.batal ?? 'Batal');
    const ya = el('button', { type: 'button', kelas: `btn ${pilihan.berbahaya ? 'btn--berbahaya' : 'btn--utama'}` }, pilihan.ya);
    const kotak = el('div', { kelas: 'dialog-kotak', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': `${id}j`, 'aria-describedby': `${id}p` },
      el('h2', { id: `${id}j` }, pilihan.judul), el('p', { id: `${id}p` }, pilihan.pesan), ya, batal);
    const latar = el('div', { kelas: 'dialog-latar' }, kotak);
    const tutup = (hasil: boolean): void => {
      latar.remove();
      sebelumnya?.focus({ preventScroll: true });
      selesai(hasil);
    };
    batal.addEventListener('click', () => tutup(false));
    ya.addEventListener('click', () => tutup(true));
    latar.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); tutup(false); }
      if (e.key === 'Tab') {
        // Fokus berputar antara dua tombol supaya tidak keluar dari kotak.
        const urutan = [ya, batal];
        const i = urutan.indexOf(document.activeElement as HTMLButtonElement);
        const ke = e.shiftKey ? (i <= 0 ? urutan.length - 1 : i - 1) : (i + 1) % urutan.length;
        e.preventDefault();
        urutan[ke]!.focus();
      }
    });
    tambah(induk, latar);
    batal.focus();
  });
}
