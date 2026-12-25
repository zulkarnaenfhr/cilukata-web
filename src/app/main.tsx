// Titik masuk aplikasi: memasang tema, membuat sesi browser, dan menggambar React di elemen `#app`.
import '@assets/styles/app.css';
import '@fontsource-variable/plus-jakarta-sans';
import { pasangTema } from '@base/helper/constants/tema.constants';
import { buatSesiBrowser } from '@service/browser-session.service';
import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { App } from './app.component';

/** Teks sapaan awal, dipisah supaya bisa dites tanpa membuka halaman. */
export function sapaan(): string {
  return 'Cilukata';
}

/** Menjalankan aplikasi di elemen `#app` bila elemen itu ada (di tes tidak ada, jadi tidak terjadi apa-apa). */
export function mulai(akar: HTMLElement | null = document.getElementById('app')): Root | null {
  if (!akar) return null;
  pasangTema();
  const { session, pasangPembukaSuara, mulaiPwa, mulaiPengingat, mulaiAkun } = buatSesiBrowser();
  pasangPembukaSuara();
  mulaiPengingat();
  mulaiAkun();
  // Service worker hanya ada pada hasil bangun; server pengembangan tidak boleh menyimpan berkas ke cache.
  if (import.meta.env.PROD) mulaiPwa();
  const root = createRoot(akar);
  root.render(<StrictMode><App sesi={session} /></StrictMode>);
  return root;
}

mulai();
