// Satu tombol "Simpan ke layar utama" untuk semua HP. Bila browser punya dialog pasang, tombol langsung membukanya;
// selain itu tombol menampilkan langkah yang sesuai perangkatnya. Tidak tampil bila sudah dibuka dari layar utama.
import { Tombol } from '@base/components/atoms';
import type { CaraPasang } from '@base/entity/pasang.model';
import { pesan } from '@base/helper/message/id.message';
import { useEffect, useRef, useState } from 'react';
import './tombol-pasang.component.css';

/** Pilihan tombol pasang. */
export interface PropsTombolPasang {
  cara: CaraPasang;
  /** Membuka dialog pasang milik browser. */
  pasang: () => void;
}

/** Tombol pasang beserta langkahnya. */
export function TombolPasang({ cara, pasang }: PropsTombolPasang) {
  const [buka, setBuka] = useState(false);
  const [tersalin, setTersalin] = useState(false);
  const langkah = useRef<HTMLDivElement>(null);
  // Langkahnya muncul di bawah tombol, sering di luar layar: digulir supaya terlihat.
  useEffect(() => {
    const el = langkah.current;
    if (buka && el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' });
  }, [buka]);
  if (cara === 'terpasang') return null;

  /** Menyalin alamat aplikasi supaya bisa ditempel di Safari atau Chrome. */
  const salin = (): void => {
    void navigator.clipboard?.writeText(window.location.origin + window.location.pathname).then(() => setTersalin(true), () => {});
  };

  return (
    <div className="ajak-pasang">
      <Tombol gaya="kedua" onKlik={() => (cara === 'langsung' ? pasang() : setBuka((b) => !b))}>{pesan('pwa.pasang.tombol')}</Tombol>
      <div role="status" ref={langkah}>
        {buka && cara !== 'langsung' ? <p className="ajak-pasang__langkah">{pesan(`pwa.pasang.langkah.${cara}`)}</p> : null}
        {buka && cara === 'dalam-aplikasi' ? <Tombol gaya="kedua" kelas="btn--kecil" onKlik={salin}>{pesan(tersalin ? 'pwa.pasang.tersalin' : 'pwa.pasang.salin')}</Tombol> : null}
      </div>
    </div>
  );
}
