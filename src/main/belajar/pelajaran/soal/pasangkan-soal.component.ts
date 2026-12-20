// Memasangkan: ketuk satu kotak di kiri dan satu di kanan. Yang cocok terkunci hijau sebentar lalu redup;
// yang tidak cocok berkedip merah. Setelah semuanya terpasang, tombol Lanjut aktif (dihitung benar, seperti iOS).
import { el } from '@base/helper/util/dom.util';
import { ikon } from '@base/components/ikon.component';
import { adaHanzi } from '@base/helper/util/teks.util';
import type { PembuatTampilan } from './soal.model';
import { petunjuk } from './soal-umum.component';

/** Satu kotak di kolom kiri atau kanan. */
interface Kotak {
  teks: string;
  /** Nomor pasangan di data. */
  pasang: number;
  kiri: boolean;
  tombol: HTMLButtonElement;
}

/** Lama kotak cocok/salah menyala. */
const KEDIP_MS = 500;

/** Membuat tampilan soal pasangkan. */
export const pasangkanSoal: PembuatTampilan = (soal, ctx) => {
  const s = ctx.session;
  const inggris = s.language === 'english';
  const data = (soal.pairs ?? []).filter((p) => p.length === 2);
  const akar = el('div', { kelas: 'soal' }, petunjuk(soal.prompt ?? 'Pasangkan yang sesuai'));
  const kabar = el('div', { kelas: 'sr-saja', role: 'status' });
  const kolomKiri = el('ul', { kelas: 'pasang__kolom', 'aria-label': 'Kolom kiri' });
  const kolomKanan = el('ul', { kelas: 'pasang__kolom', 'aria-label': 'Kolom kanan' });
  akar.append(el('div', { kelas: 'pasang' }, kolomKiri, kolomKanan), kabar);

  /** Membuat kotak-kotak satu kolom dalam urutan acak. */
  const buat = (kiri: boolean): Kotak[] => ctx.acak(data.map((p, pasang) => ({ teks: p[kiri ? 0 : 1]!, pasang }))).map(({ teks, pasang }) => {
    const hz = adaHanzi(teks);
    const tombol = el('button', { type: 'button', kelas: `opsi${hz ? ' opsi--hanzi hanzi' : ''}`, 'data-keadaan': 'normal', 'aria-pressed': 'false' },
      el('span', { kelas: 'opsi__teks' }, teks));
    (kiri ? kolomKiri : kolomKanan).appendChild(el('li', {}, tombol));
    return { teks, pasang, kiri, tombol };
  });
  const kiri = buat(true);
  const kanan = buat(false);
  const semua = [...kiri, ...kanan];

  let pilihKiri: Kotak | null = null;
  let pilihKanan: Kotak | null = null;
  const terpasang = new Set<number>();

  const keadaan = (k: Kotak, v: string): void => {
    // Benar dan salah tidak hanya dibedakan oleh warna: ada tanda centang atau silang di sudut kotak.
    k.tombol.querySelector('.opsi__tanda')?.remove();
    if (v === 'benar' || v === 'salah') k.tombol.appendChild(el('span', { kelas: 'opsi__tanda', 'aria-hidden': 'true' }, ikon(v === 'benar' ? 'periksa' : 'silang', 14)));
    k.tombol.setAttribute('data-keadaan', v);
    k.tombol.setAttribute('aria-pressed', String(v === 'terpilih'));
  };

  /** Memeriksa dua kotak yang dipilih. */
  const nilai = (): void => {
    if (!pilihKiri || !pilihKanan) return;
    const [a, b] = [pilihKiri, pilihKanan];
    pilihKiri = null;
    pilihKanan = null;
    if (a.pasang === b.pasang) {
      terpasang.add(a.pasang);
      s.sound.play('match');
      kabar.textContent = `Cocok: ${a.teks} dan ${b.teks}.`;
      for (const k of [a, b]) { keadaan(k, 'benar'); k.tombol.disabled = true; }
      ctx.tunda(KEDIP_MS, () => { for (const k of [a, b]) keadaan(k, 'nonaktif'); });
      if (terpasang.size === data.length) {
        kabar.textContent = 'Semua sudah berpasangan.';
        ctx.ubahDraf({ siap: true, benar: true, jawabanBenar: '' });
      }
    } else {
      s.sound.play('wrong');
      kabar.textContent = 'Belum cocok, coba lagi.';
      for (const k of [a, b]) keadaan(k, 'salah');
      ctx.tunda(KEDIP_MS, () => { for (const k of [a, b]) if (!terpasang.has(k.pasang)) keadaan(k, 'normal'); });
    }
  };

  for (const k of semua) {
    k.tombol.addEventListener('click', () => {
      if (terpasang.has(k.pasang)) return;
      // Hanzi dan kata di kolom kiri kursus Inggris dibacakan; kolom arti (Indonesia) tidak.
      if (adaHanzi(k.teks) || (k.kiri && inggris)) s.speech.speakAuto(k.teks);
      const lama = k.kiri ? pilihKiri : pilihKanan;
      if (lama && lama !== k) keadaan(lama, 'normal');
      if (k.kiri) pilihKiri = k; else pilihKanan = k;
      keadaan(k, 'terpilih');
      nilai();
    });
  }

  return {
    el: akar,
    // Pasangkan tidak punya langkah "periksa"; semua jawabannya sudah diperiksa saat dipasangkan.
    periksa() {},
    destroy() {},
  };
};

