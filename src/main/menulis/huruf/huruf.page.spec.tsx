// Tes latihan satu aksara (K10): pindah tahap, menulis sampai selesai, dan dicatat.
import { gores, pasangUkuranKisi } from '@base/helper/testing/gores.testing';
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { alamatTulis } from '@base/helper/util/alamat-kamus.util';
import { screen, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(async () => { vi.restoreAllMocks(); await tutupSemua(); });

describe('latihan satu aksara', () => {
  it('lihat, lalu dari ingatan: menulis semua goresan tercatat dan bisa diulang', async () => {
    pasangUkuranKisi();
    const sesi = sesiUji();
    const data = (await sesi.kamus.strokes('人'))!;
    await bukaAlamat(sesi, alamatTulis('人'));
    await waitFor(() => screen.getByRole('img', { name: 'Urutan goresan 人, 2 goresan' }), { timeout: 3000 });
    ketuk(screen.getByRole('radio', { name: 'Dari ingatan' }));
    const papan = screen.getByRole('img', { name: 'Papan menulis 人' });
    for (const m of data.medians) gores(papan, m);
    expect(screen.getByText('Tepat semua.')).toBeTruthy();
    expect(sesi.library.status('人')).toMatchObject({ practiced: 1, bestRecall: 0 });
    expect(sesi.progress.displayStreak).toBe(1);
    expect(sesi.efek.diputar).toEqual(['correct']);
    ketuk(screen.getByRole('button', { name: 'Ulangi' }));
    expect(screen.queryByText('Tepat semua.')).toBeNull();
    expect(screen.getByText('Goresan 1 dari 2')).toBeTruthy();
  });

  it('aksara tanpa data goresan memberi keterangan', async () => {
    const { akar } = await bukaAlamat(sesiUji(), alamatTulis('A'));
    await waitFor(() => expect(akar.textContent).toContain('Tidak ada aksara yang bisa dilatih'), { timeout: 3000 });
  });
});

describe('latihan satu aksara Jepang (data goresan nyata)', () => {
  it('あ: lihat, lalu dari ingatan; goresan benar diterima, goresan salah ditolak, lalu semua tercatat', async () => {
    pasangUkuranKisi();
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    expect(sesi.modes.restricted).toBe(true);
    const data = (await sesi.goresanJepang()).strokes('あ')!;
    await bukaAlamat(sesi, alamatTulis('あ'));
    await waitFor(() => screen.getByRole('img', { name: 'Urutan goresan あ, 3 goresan' }), { timeout: 3000 });
    ketuk(screen.getByRole('radio', { name: 'Dari ingatan' }));
    const papan = screen.getByRole('img', { name: 'Papan menulis あ' });
    // Goresan yang salah: garis mendatar di bagian bawah kotak, jauh dari goresan pertama.
    gores(papan, [{ x: 100, y: 1000 }, { x: 900, y: 1000 }]);
    expect(screen.getByRole('status').textContent).toBe('Belum tepat, coba lagi.');
    await tunggu(400);
    for (const m of data.medians) gores(papan, m);
    expect(screen.getByText('Selesai. 1 goresan meleset.')).toBeTruthy();
    expect(sesi.library.status('あ')).toMatchObject({ practiced: 1, bestRecall: 1 });
    expect(sesi.efek.diputar).toEqual(['correct']);
  });

  it('日: dari ingatan dengan goresan benar tanpa salah, tercatat dikuasai', async () => {
    pasangUkuranKisi();
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    const data = (await sesi.goresanJepang()).strokes('日')!;
    await bukaAlamat(sesi, alamatTulis('日'));
    await waitFor(() => screen.getByRole('img', { name: 'Urutan goresan 日, 4 goresan' }), { timeout: 3000 });
    ketuk(screen.getByRole('radio', { name: 'Dari ingatan' }));
    const papan = screen.getByRole('img', { name: 'Papan menulis 日' });
    for (const m of data.medians) gores(papan, m);
    expect(screen.getByText('Tepat semua.')).toBeTruthy();
    expect(sesi.library.dikuasai('日')).toBe(true);
  });

  it('aksara Jepang tanpa data diberi keterangan, bukan halaman kosong', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('japanese');
    const { akar } = await bukaAlamat(sesi, alamatTulis('龍'));
    await waitFor(() => expect(akar.textContent).toContain('belum punya data goresan'), { timeout: 3000 });
  });
});

/** Isi blok aturan CSS untuk satu selektor di berkas latihan satu aksara (tanpa tanda kurung kurawal). */
function aturanCss(selektor: string): string {
  const css = fs.readFileSync(path.join(process.cwd(), 'src/main/menulis/huruf/huruf.page.css'), 'utf8');
  const cocok = css.match(new RegExp(`(^|\\n)${selektor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`));
  if (!cocok) throw new Error(`aturan ${selektor} tidak ada`);
  return cocok[2]!;
}

describe('tombol tahap (Lihat, Jiplak, Dari ingatan) tidak terpotong di layar sempit', () => {
  // Lebar 320 sampai 1920 px: tiga kolom sama lebar, teks dibungkus, dan tidak tertimpa ujung lipatan kartu (22 px).
  it('tiga kolom sama lebar dan kolom tidak melar mengikuti isi teks', () => {
    expect(aturanCss('.latih__tahap .grup-pilihan')).toMatch(/grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  });

  it('ruang di atas teks melewati ujung lipatan (22 px) dan tombol tidak lebih kecil dari 56 px', () => {
    const butir = aturanCss('.latih__tahap .grup-pilihan__butir');
    const atas = Number(/padding:\s*(\d+)px/.exec(butir)?.[1]);
    expect(atas).toBeGreaterThanOrEqual(22);
    expect(Number(/min-height:\s*(\d+)px/.exec(butir)?.[1])).toBeGreaterThanOrEqual(56);
  });

  it('lipatan kartu tidak menjorok keluar tombol (tidak ada gulir samping)', () => {
    expect(aturanCss('.latih__tahap .grup-pilihan__butir::after')).toMatch(/right:\s*0\b/);
  });

  it('teks tombol dibungkus, tidak dipotong dengan elipsis atau disembunyikan', () => {
    const judul = aturanCss('.latih__tahap .grup-pilihan__judul');
    expect(judul).not.toMatch(/white-space:\s*nowrap/);
    expect(judul).not.toMatch(/text-overflow/);
    expect(judul).not.toMatch(/overflow:\s*hidden/);
    expect(judul).toMatch(/overflow-wrap:\s*anywhere/);
    expect(Number(/font-size:\s*(\d+)px/.exec(judul)?.[1])).toBeLessThanOrEqual(16);
  });

  it('tombol tahap tetap bertuliskan teks yang sama di halaman', async () => {
    pasangUkuranKisi();
    await bukaAlamat(sesiUji(), alamatTulis('人'));
    await waitFor(() => screen.getByRole('radio', { name: 'Dari ingatan' }), { timeout: 3000 });
    const tahap = screen.getAllByRole('radio').map((r) => r.querySelector('.grup-pilihan__judul')?.textContent);
    expect(tahap).toEqual(['Lihat', 'Jiplak', 'Dari ingatan']);
  });
});
