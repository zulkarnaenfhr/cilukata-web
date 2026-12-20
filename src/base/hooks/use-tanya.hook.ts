// Kotak tanya modal ("Keluar dulu?", "Lompat ke sini?") berbasis janji: `await tanya(...)` mengembalikan true bila setuju.
// Hook hanya menyimpan keadaannya; halaman menggambar `<KotakTanya {...dialog} />` (molecules/kotak-tanya).
import { useCallback, useState } from 'react';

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

/** Yang diberikan ke komponen `KotakTanya` selama kotak terbuka. */
export interface KeadaanTanya {
  pilihan: PilihanTanya;
  /** Dipanggil komponen saat pelajar memilih; menutup kotak dan menyelesaikan janji. */
  onJawab: (setuju: boolean) => void;
}

/** Mengembalikan `tanya()` dan keadaan kotak (null bila tertutup). */
export function useTanya(): { tanya: (pilihan: PilihanTanya) => Promise<boolean>; dialog: KeadaanTanya | null } {
  const [dialog, setDialog] = useState<KeadaanTanya | null>(null);
  const tanya = useCallback((pilihan: PilihanTanya) => new Promise<boolean>((selesai) => {
    setDialog({ pilihan, onJawab: (setuju) => { setDialog(null); selesai(setuju); } });
  }), []);
  return { tanya, dialog };
}
