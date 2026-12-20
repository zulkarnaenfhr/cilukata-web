// Menyusun aplikasi: daftar rute dan pemasangan router ke elemen akar.
import { petaLayar } from '../views/peta';
import { Router, type Rute } from './router';
import type { Session } from './session';

/** Daftar rute aplikasi. Rute yang belum ada menampilkan layar "tidak ketemu". */
export function ruteAplikasi(session: Session): Rute[] {
  return [
    { pola: '/peta', buat: (_param, router) => petaLayar(session, router) },
  ];
}

/** Membuat router untuk akar `akar`. Pemanggil menjalankan `start()`. */
export function buatAplikasi(akar: HTMLElement, session: Session, win: Window = window): Router {
  return new Router(akar, ruteAplikasi(session), '/peta', win);
}
