// Menyusun aplikasi: daftar rute dan pemasangan router ke elemen akar.
import { panduanLayar } from '@main/belajar/panduan-unit/panduan-unit.page';
import { pelajaranLayar } from '@main/belajar/pelajaran/pelajaran.page';
import { petaLayar } from '@main/belajar/peta/peta.page';
import { Router, type Rute } from './router';
import type { Session } from '@service/session.service';

/** Daftar rute aplikasi. Rute yang belum ada menampilkan layar "tidak ketemu". */
export function ruteAplikasi(session: Session): Rute[] {
  return [
    { pola: '/peta', buat: (_param, router) => petaLayar(session, router) },
    { pola: '/pelajaran/:id', buat: (param, router) => pelajaranLayar(session, router, param.id ?? '') },
    { pola: '/panduan/:unit', buat: (param, router) => panduanLayar(session, router, param.unit ?? '') },
  ];
}

/** Membuat router untuk akar `akar`. Pemanggil menjalankan `start()`. */
export function buatAplikasi(akar: HTMLElement, session: Session, win: Window = window): Router {
  return new Router(akar, ruteAplikasi(session), '/peta', win);
}
