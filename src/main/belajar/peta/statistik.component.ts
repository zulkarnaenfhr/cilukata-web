// Baris statistik di atas peta: target harian, hari beruntun, dan XP. Padanan `StatsBar` di iOS.
import type { ProgressStore } from '@service/progress-store.service';
import { el } from '@base/helper/util/dom.util';
import { ikon } from '@base/components/ikon.component';
import { angka } from '@base/helper/util/teks.util';

/** Keliling lingkaran r=15 (untuk garis cincin target harian). */
const KELILING = 2 * Math.PI * 15;

/** Cincin target harian dengan huruf bahasa di tengah (中 untuk Mandarin, En untuk Inggris). */
function cincin(progress: ProgressStore): HTMLElement {
  const nilai = Math.min(1, progress.todayXP / Math.max(1, progress.dailyGoal));
  const huruf = progress.language === 'english' ? 'En' : '中';
  const kotak = el('span', { kelas: 'cincin' });
  kotak.innerHTML =
    `<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">` +
    `<circle class="cincin__latar" cx="18" cy="18" r="15" fill="none" stroke-width="4"/>` +
    `<circle class="cincin__isi" cx="18" cy="18" r="15" fill="none" stroke-width="4" stroke-linecap="round" ` +
    `stroke-dasharray="${(nilai * KELILING).toFixed(1)} ${KELILING.toFixed(1)}"/></svg>`;
  kotak.appendChild(el('span', { kelas: 'cincin__huruf', 'aria-hidden': 'true' }, huruf));
  return kotak;
}

/** Membuat baris statistik dari kemajuan sekarang. */
export function statistik(progress: ProgressStore): HTMLElement {
  const streak = progress.displayStreak;
  const bahasa = progress.language === 'english' ? 'bahasa Inggris' : 'bahasa Mandarin';
  return el('header', { kelas: 'statistik' },
    el('div', { kelas: 'statistik__item', role: 'img', 'aria-label': `Belajar ${bahasa}, target harian ${progress.todayXP} dari ${progress.dailyGoal} XP` },
      cincin(progress), `${angka(progress.todayXP)}/${progress.dailyGoal}`),
    el('div', { kelas: streak > 0 ? 'statistik__item' : 'statistik__item statistik__redup', role: 'img', 'aria-label': `Hari beruntun ${streak} hari` },
      ikon('periksa', 18), angka(streak)),
    el('div', { kelas: 'statistik__item statistik__xp', role: 'img', 'aria-label': `${progress.xp} XP` },
      ikon('berlian', 17), angka(progress.xp)),
  );
}
