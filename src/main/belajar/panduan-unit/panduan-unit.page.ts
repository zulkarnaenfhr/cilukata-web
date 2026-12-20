// Layar Panduan unit: ringkasan tata bahasa dan catatan budaya dari buku modul, dengan contoh yang bisa didengar.
// Padanan `GuideView` di iOS. Dibuka dari tombol "Panduan" di spanduk unit.
import type { Layar, Router } from '@app/router';
import type { Session } from '@service/session.service';
import type { GuideEntry } from '@base/entity/course.model';
import { warnaUnit } from '@base/helper/constants/tema.constants';
import { barisContoh } from '@base/components/contoh.component';
import { el } from '@base/helper/util/dom.util';
import { tombol } from '@base/components/komponen.component';
import { mdNodes } from '@base/components/markdown.component';
import { adaHanzi } from '@base/helper/util/teks.util';
import { cariUnit } from '@base/helper/util/unit.util';

/** Satu kartu panduan (judul, isi, contoh). */
function kartuPanduan(session: Session, g: GuideEntry): HTMLElement {
  const k = el('article', { kelas: 'kartu kartu-panduan' }, el('h2', {}, g.title));
  if (g.body) k.appendChild(el('p', { kelas: 'teks-isi' }, ...mdNodes(g.body)));
  for (const c of g.examples ?? []) {
    k.appendChild(barisContoh(c, { speech: session.speech, showPinyin: session.showPinyin, kursusInggris: session.language === 'english' }));
  }
  return k;
}

/** Membuat layar panduan untuk unit `unitId`. Unit yang tidak ada (mis. tertutup di Mode Anak) tampil sebagai "tidak ada". */
export async function panduanLayar(session: Session, router: Router, unitId: string): Promise<Layar> {
  const course = await session.course();
  const temu = cariUnit(course, unitId);
  const kembali = tombol('Tutup', { gaya: 'kedua', ikon: 'kembali', onKlik: () => router.go('/peta') });
  kembali.classList.add('btn--kecil');
  if (!temu) {
    return {
      judul: 'Panduan tidak ada',
      el: el('main', { kelas: 'layar layar--tengah' }, el('h1', { tabindex: -1 }, 'Panduan ini tidak ada'),
        el('p', {}, 'Unit ini tidak tersedia di mode yang sedang dipakai.'), kembali),
    };
  }
  const { unit } = temu;
  const hanzi = unit.zh && adaHanzi(unit.zh) ? unit.zh : null;
  // Judul Inggris terlalu panjang untuk hiasan besar, jadi ikut di baris label.
  const label = `Panduan ${unit.title}${!hanzi && unit.zh ? ` · ${unit.zh}` : ''}`;
  const spanduk = el('div', { kelas: 'panduan__spanduk', style: `--warna-unit:${warnaUnit(temu.indeks)}` },
    el('div', {}, el('div', { kelas: 'panduan__label' }, label), el('h1', { kelas: 'judul', tabindex: -1 }, unit.subtitle)),
    hanzi ? el('span', { kelas: 'panduan__hiasan hanzi', 'aria-hidden': 'true' }, hanzi) : null);
  const isi = el('div', { kelas: 'panduan__isi' }, spanduk,
    el('p', { kelas: 'teks-kedua' }, 'Baca sebelum atau sesudah berlatih. Ketuk ikon suara untuk mendengar contohnya.'),
    ...(unit.guide ?? []).map((g) => kartuPanduan(session, g)));
  return {
    judul: `Panduan ${unit.title}`,
    el: el('main', { kelas: 'layar panduan' }, el('div', { kelas: 'panduan__bar' }, kembali), isi),
    destroy: () => session.speech.stop(),
  };
}
