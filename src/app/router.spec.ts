// Tes router (T10): pencocokan rute, pemasangan dan pembersihan layar, rute tak dikenal, galat, balapan.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Router, cocokkan, dariHash, type Rute } from './router';
import { el } from '@base/helper/util/dom.util';
import { tunggu } from '@base/helper/testing/sesi.testing';

describe('cocokkan dan dariHash', () => {
  it('mencocokkan pola dengan parameter dan mendekode alamat', () => {
    expect(cocokkan('/pelajaran/:id', '/pelajaran/b1-u1-l1')).toEqual({ id: 'b1-u1-l1' });
    expect(cocokkan('/pelajaran/:id', '/pelajaran/a%20b')).toEqual({ id: 'a b' });
    expect(cocokkan('/peta', '/peta/')).toEqual({});
    expect(cocokkan('/peta', '/lain')).toBeNull();
    expect(cocokkan('/pelajaran/:id', '/pelajaran')).toBeNull();
    expect(cocokkan('/pelajaran/:id', '/pelajaran/%E0%A4%A')).toBeNull();
  });

  it('dariHash mengubah hash menjadi alamat', () => {
    expect(dariHash('#/peta')).toBe('/peta');
    expect(dariHash('#peta')).toBe('/peta');
    expect(dariHash('')).toBe('');
    expect(dariHash('#')).toBe('');
  });
});

describe('Router', () => {
  // jsdom mengirim `hashchange` secara tidak serempak; tunggu supaya kejadian sisa tidak bocor ke tes berikutnya.
  afterEach(async () => { window.location.hash = ''; document.title = ''; await tunggu(5); });

  /** Router uji dengan dua rute dan catatan pembersihan. */
  function siapkan(tambahan: Rute[] = []) {
    const akar = document.createElement('div');
    document.body.appendChild(akar);
    const catatan: string[] = [];
    const rute: Rute[] = [
      { pola: '/peta', buat: () => ({ judul: 'Peta', el: el('main', {}, el('h1', {}, 'Peta')), destroy: () => catatan.push('bersih-peta') }) },
      { pola: '/pelajaran/:id', buat: (p) => ({ el: el('main', {}, el('h1', {}, `Pelajaran ${p.id}`)), destroy: () => catatan.push('bersih-pel') }) },
      ...tambahan,
    ];
    const router = new Router(akar, rute, '/peta', window);
    return { akar, catatan, router };
  }

  it('hash kosong memasang rute bawaan dan mengisi hash', async () => {
    const { akar, router } = siapkan();
    router.start();
    await router.ready;
    expect(akar.querySelector('h1')?.textContent).toBe('Peta');
    expect(window.location.hash).toBe('#/peta');
    expect(document.title).toBe('Peta - Cilukata');
    router.stop();
  });

  it('pindah rute membersihkan layar lama, memasang yang baru, dan memindahkan fokus ke judul', async () => {
    const { akar, catatan, router } = siapkan();
    router.start();
    await router.ready;
    router.go('/pelajaran/abc');
    await tunggu(5);
    await router.ready;
    expect(akar.querySelector('h1')?.textContent).toBe('Pelajaran abc');
    expect(catatan).toEqual(['bersih-peta']);
    expect(document.activeElement).toBe(akar.querySelector('h1'));
    expect(document.title).toBe('Cilukata');
    router.stop();
    expect(catatan).toEqual(['bersih-peta', 'bersih-pel']);
  });

  it('alamat tak dikenal menampilkan layar "tidak ketemu" dengan tombol kembali ke peta', async () => {
    const { akar, router } = siapkan();
    window.location.hash = '#/ngawur';
    router.start();
    await router.ready;
    expect(akar.textContent).toContain('ngumpet');
    akar.querySelector<HTMLButtonElement>('button')!.click();
    await tunggu(5);
    await router.ready;
    expect(akar.querySelector('h1')?.textContent).toBe('Peta');
    router.stop();
  });

  it('galat saat membuat layar menampilkan pesan dan tombol "Coba lagi" yang mencoba ulang', async () => {
    let gagal = true;
    const { akar, router } = siapkan([{
      pola: '/rapuh',
      buat: async () => {
        if (gagal) throw new Error('materi tidak bisa dimuat');
        return { el: el('main', {}, el('h1', {}, 'Berhasil')) };
      },
    }]);
    window.location.hash = '#/rapuh';
    router.start();
    await router.ready;
    expect(akar.textContent).toContain('materi tidak bisa dimuat');
    gagal = false;
    akar.querySelector<HTMLButtonElement>('button')!.click();
    await router.ready;
    expect(akar.querySelector('h1')?.textContent).toBe('Berhasil');
    router.stop();
  });

  it('pindah alamat saat layar masih dimuat: layar yang terlambat dibuang dan dibersihkan', async () => {
    vi.useFakeTimers();
    try {
      const catatan: string[] = [];
      const { akar, router } = siapkan([{
        pola: '/lambat',
        buat: () => new Promise((selesai) => setTimeout(() => selesai({ el: el('main', {}, el('h1', {}, 'Lambat')), destroy: () => catatan.push('bersih-lambat') }), 100)),
      }]);
      window.location.hash = '#/lambat';
      router.start();
      router.go('/peta');
      await vi.advanceTimersByTimeAsync(200);
      await router.ready;
      expect(akar.querySelector('h1')?.textContent).toBe('Peta');
      expect(catatan).toEqual(['bersih-lambat']);
      router.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('selagi menunggu tampil keterangan "memuat" yang dibaca pembaca layar', async () => {
    const { akar, router } = siapkan([{ pola: '/tunda', buat: () => new Promise(() => {}) }]);
    window.location.hash = '#/tunda';
    router.start();
    await tunggu(1);
    expect(akar.querySelector('[role="status"]')?.textContent).toContain('disiapkan');
    router.stop();
  });
});
