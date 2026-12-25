// Tes router (T10): pemasangan dan penggantian halaman, rute tak dikenal, galat, balapan, dan keterangan memuat.
import { PenandaMemuat } from '@base/components/atoms';
import { usePemuat } from '@base/hooks';
import { useHalaman } from '@base/hooks/use-halaman.hook';
import { tunggu } from '@base/helper/testing/sesi.testing';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Router, type Rute } from './router';

// jsdom mengirim `hashchange` secara tidak serempak; tunggu supaya kejadian sisa tidak bocor ke tes berikutnya.
afterEach(async () => { cleanup(); window.location.hash = ''; document.title = ''; await tunggu(5); });

/** Halaman uji: satu judul, ikut mengatur judul tab dan fokus seperti halaman asli. */
function Halaman({ judul, tab, catatan, tanda }: { judul: string; tab?: string; catatan?: string[]; tanda?: string }) {
  const akar = useHalaman<HTMLElement>(tab);
  useEffect(() => () => { if (tanda) catatan?.push(tanda); }, [catatan, tanda]);
  return <main ref={akar}><h1>{judul}</h1></main>;
}

/** Memasang router dengan dua rute bawaan ditambah rute tambahan. */
function siapkan(tambahan: Rute[] = []) {
  const catatan: string[] = [];
  const rute: Rute[] = [
    { pola: '/peta', tampil: () => <Halaman judul="Peta" tab="Peta" catatan={catatan} tanda="bersih-peta" /> },
    { pola: '/pelajaran/:id', tampil: (p) => <Halaman judul={`Pelajaran ${p.id}`} catatan={catatan} tanda="bersih-pel" /> },
    ...tambahan,
  ];
  const hasil = render(<Router rute={rute} bawaan="/peta" win={window} />);
  return { ...hasil, catatan, akar: hasil.container };
}

describe('Router', () => {
  it('hash kosong memasang rute bawaan dan mengisi hash', async () => {
    const { akar } = siapkan();
    await tunggu(1);
    expect(akar.querySelector('h1')?.textContent).toBe('Peta');
    expect(window.location.hash).toBe('#/peta');
    expect(document.title).toBe('Peta - Cilukata');
  });

  it('pindah hash membersihkan halaman lama, memasang yang baru, dan memindahkan fokus ke judul', async () => {
    const { akar, catatan, unmount } = siapkan();
    await tunggu(1);
    await act(async () => { window.location.hash = '#/pelajaran/abc'; });
    await tunggu(5);
    expect(akar.querySelector('h1')?.textContent).toBe('Pelajaran abc');
    expect(catatan).toEqual(['bersih-peta']);
    expect(document.activeElement).toBe(akar.querySelector('h1'));
    expect(document.title).toBe('Cilukata');
    unmount();
    expect(catatan).toEqual(['bersih-peta', 'bersih-pel']);
  });

  it('alamat tak dikenal menampilkan halaman "tidak ketemu" dengan tombol kembali ke peta', async () => {
    window.location.hash = '#/ngawur';
    const { akar } = siapkan([]);
    await tunggu(1);
    expect(akar.textContent).toContain('Halaman ini tidak ada');
    // tombol di halaman "tidak ketemu" butuh router dari konteks, jadi harus lewat Router yang sama
    fireEvent.click(akar.querySelector('button')!);
    await tunggu(5);
    expect(akar.querySelector('h1')?.textContent).toBe('Peta');
  });

  it('galat saat memuat halaman menampilkan pesan dan tombol "Coba lagi" yang mencoba ulang', async () => {
    let gagal = true;
    /** Halaman yang memuat data dan gagal pada percobaan pertama. */
    const Rapuh = () => {
      const data = usePemuat(async () => { if (gagal) throw new Error('materi tidak bisa dimuat'); return 'Berhasil'; }, []);
      return data ? <Halaman judul={data} /> : <PenandaMemuat />;
    };
    window.location.hash = '#/rapuh';
    const { akar } = siapkan([{ pola: '/rapuh', tampil: () => <Rapuh /> }]);
    await tunggu(5);
    expect(akar.textContent).toContain('materi tidak bisa dimuat');
    gagal = false;
    fireEvent.click(akar.querySelector('button')!);
    await tunggu(5);
    expect(akar.querySelector('h1')?.textContent).toBe('Berhasil');
  });

  it.each(['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.'])(
    'gagal jaringan ("%s") menampilkan pesan Indonesia, bukan teks mentah browser', async (mentah) => {
      /** Halaman yang datanya belum tersimpan dan perangkat sedang tidak tersambung. */
      const Putus = () => { usePemuat(async () => { throw new TypeError(mentah); }, []); return <PenandaMemuat />; };
      window.location.hash = '#/putus';
      const { akar } = siapkan([{ pola: '/putus', tampil: () => <Putus /> }]);
      await tunggu(5);
      expect(akar.textContent).toContain('Halaman ini belum tersimpan di perangkat');
      expect(akar.textContent).not.toContain(mentah);
    });

  it('pindah alamat saat halaman masih dimuat: hasil yang terlambat dibuang', async () => {
    vi.useFakeTimers();
    try {
      /** Halaman yang baru siap setelah 100 ms. */
      const Lambat = () => {
        const data = usePemuat(() => new Promise<string>((selesai) => setTimeout(() => selesai('Lambat'), 100)), []);
        return data ? <Halaman judul={data} /> : <PenandaMemuat />;
      };
      window.location.hash = '#/lambat';
      const { akar } = siapkan([{ pola: '/lambat', tampil: () => <Lambat /> }]);
      await act(async () => { window.location.hash = '#/peta'; });
      await act(async () => { await vi.advanceTimersByTimeAsync(200); });
      expect(akar.querySelector('h1')?.textContent).toBe('Peta');
      expect(akar.textContent).not.toContain('Lambat');
    } finally {
      vi.useRealTimers();
    }
  });

  it('selagi menunggu tampil keterangan "memuat" yang dibaca pembaca layar', async () => {
    window.location.hash = '#/tunda';
    const Tunda = () => { usePemuat(() => new Promise<never>(() => {}), []); return <PenandaMemuat />; };
    const { akar } = siapkan([{ pola: '/tunda', tampil: () => <Tunda /> }]);
    await tunggu(1);
    expect(akar.querySelector('[role="status"]')?.textContent).toContain('disiapkan');
  });
});
