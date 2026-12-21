// Saklar geser nyala/mati untuk pengaturan (efek suara, mode bebas, ...). Bentuknya tombol `role="switch"`,
// jadi pembaca layar menyebut "menyala" atau "mati" dan papan ketik bisa memakainya (Spasi/Enter).
import './saklar-geser.component.css';

/** Pilihan saklar. */
export interface PropsSaklarGeser {
  /** Nyala (true) atau mati (false). */
  aktif: boolean;
  /** Nama untuk pembaca layar (mis. judul pengaturannya). */
  label: string;
  disabled?: boolean;
  onUbah: (aktif: boolean) => void;
}

/** Saklar geser. Mengirim nilai baru lewat `onUbah`. */
export function SaklarGeser({ aktif, label, disabled, onUbah }: PropsSaklarGeser) {
  return (
    <button type="button" role="switch" aria-checked={aktif} aria-label={label} disabled={disabled} className="saklar-geser" onClick={() => onUbah(!aktif)}>
      <span className="saklar-geser__bulat" />
    </button>
  );
}
