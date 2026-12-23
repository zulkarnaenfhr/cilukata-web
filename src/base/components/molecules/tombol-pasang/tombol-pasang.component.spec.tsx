// Tes tombol pasang: satu tombol, dialog browser bila ada, selain itu langkah sesuai perangkat.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TombolPasang } from './tombol-pasang.component';

const tombol = (): HTMLElement => screen.getByRole('button', { name: 'Simpan ke layar utama' });

describe('TombolPasang', () => {
  it('browser dengan dialog pasang: tombol langsung membukanya', () => {
    const pasang = vi.fn();
    render(<TombolPasang cara="langsung" pasang={pasang} />);
    fireEvent.click(tombol());
    expect(pasang).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['ios', /Bagikan.*Tambah ke Layar Utama/],
    ['android', /titik tiga.*Instal aplikasi/],
    ['dalam-aplikasi', /Buka di browser/],
    ['desktop', /ikon pasang/],
  ] as const)('%s: tombol menampilkan langkahnya', (cara, isi) => {
    const pasang = vi.fn();
    render(<TombolPasang cara={cara} pasang={pasang} />);
    expect(screen.queryByText(isi)).toBeNull();
    fireEvent.click(tombol());
    expect(screen.getByText(isi)).toBeTruthy();
    expect(pasang).not.toHaveBeenCalled();
  });

  it('dibuka di dalam aplikasi lain: ada tombol salin alamat', () => {
    render(<TombolPasang cara="dalam-aplikasi" pasang={() => {}} />);
    fireEvent.click(tombol());
    expect(screen.getByRole('button', { name: 'Salin alamat' })).toBeTruthy();
  });

  it('sudah terpasang: tidak ada tombol', () => {
    render(<TombolPasang cara="terpasang" pasang={() => {}} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
