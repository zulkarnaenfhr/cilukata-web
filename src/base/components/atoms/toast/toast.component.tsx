// Pesan singkat melayang di atas layar pelajaran. Wadahnya berperan status supaya dibacakan.
import './toast.component.css';

/** Pesan singkat; wadah `role="status"` selalu ada agar pembaca layar menangkap pesan yang muncul belakangan. */
export function Toast({ teks }: { teks: string }) {
  return <div role="status">{teks ? <p className="toast">{teks}</p> : null}</div>;
}
