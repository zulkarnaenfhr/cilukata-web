// Tes molekul BarisTopik: terbuka, terkunci, kemajuan, dan tanda selesai.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BarisTopik } from './baris-topik.component';

describe('BarisTopik', () => {
  it('terbuka bisa diketuk dan menuliskan kemajuan serta tanda selesai', () => {
    const pilih = vi.fn();
    render(<BarisTopik judul="Teman Baru" keterangan="Unit 2" terkunci={false} selesai kemajuan="Lanjut babak 2 dari 5" ikon="video" warna="#6B3FE0" onPilih={pilih} />);
    const tombol = screen.getByRole('button', { name: /Teman Baru/ });
    expect(tombol.textContent).toContain('Lanjut babak 2 dari 5');
    expect(tombol.textContent).toContain('Selesai');
    fireEvent.click(tombol);
    expect(pilih).toHaveBeenCalledTimes(1);
  });

  it('terkunci mati dan alasannya tertulis', () => {
    const pilih = vi.fn();
    render(<BarisTopik judul="Keluarga" keterangan="Selesaikan dulu" terkunci selesai={false} ikon="video" warna="#6B3FE0" onPilih={pilih} />);
    const tombol = screen.getByRole<HTMLButtonElement>('button');
    expect(tombol.disabled).toBe(true);
    expect(tombol.textContent).toContain('Terkunci');
    expect(tombol.textContent).toContain('Selesaikan dulu');
    fireEvent.click(tombol);
    expect(pilih).not.toHaveBeenCalled();
  });
});
