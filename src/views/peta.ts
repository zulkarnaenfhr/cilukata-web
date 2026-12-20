// Layar Peta belajar. (Kerangka T10; isi lengkapnya dibuat di T11.)
import type { Layar, Router } from '../app/router';
import type { Session } from '../app/session';
import { el } from '../ui/dom';

/** Layar peta sementara: hanya judul. */
export async function petaLayar(session: Session, _router: Router): Promise<Layar> {
  await session.course();
  return { judul: 'Peta belajar', el: el('main', { kelas: 'layar' }, el('h1', { kelas: 'judul' }, 'Peta belajar')) };
}
