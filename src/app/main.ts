// Titik masuk aplikasi: memasang tema, membuat sesi, dan menjalankan router di elemen `#app`.
import '../styles/app.css';
import { defaultStorage } from '../services/key-value-store';
import { pasangTema } from '../styles/tema';
import { buatAplikasi } from './app';
import type { Router } from './router';
import { Session } from './session';

/** Teks sapaan awal, dipisah supaya bisa dites tanpa membuka halaman. */
export function sapaan(): string {
  return 'Cilukata';
}

/** Menjalankan aplikasi di elemen `#app` bila elemen itu ada (di tes tidak ada, jadi tidak terjadi apa-apa). */
export function mulai(akar: HTMLElement | null = document.getElementById('app')): Router | null {
  if (!akar) return null;
  pasangTema();
  const router = buatAplikasi(akar, new Session({ storage: defaultStorage() }));
  router.start();
  return router;
}

mulai();
