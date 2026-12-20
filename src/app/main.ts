// Titik masuk aplikasi: memasang tema, membuat sesi, dan menjalankan router di elemen `#app`.
import '@assets/styles/app.css';
import { pasangTema } from '@base/helper/constants/tema.constants';
import { buatAplikasi } from './app.routes';
import type { Router } from './router';
import { buatSesiBrowser } from '@service/browser-session.service';

/** Teks sapaan awal, dipisah supaya bisa dites tanpa membuka halaman. */
export function sapaan(): string {
  return 'Cilukata';
}

/** Menjalankan aplikasi di elemen `#app` bila elemen itu ada (di tes tidak ada, jadi tidak terjadi apa-apa). */
export function mulai(akar: HTMLElement | null = document.getElementById('app')): Router | null {
  if (!akar) return null;
  pasangTema();
  const { session, pasangPembukaSuara } = buatSesiBrowser();
  pasangPembukaSuara();
  const router = buatAplikasi(akar, session);
  router.start();
  return router;
}

mulai();
