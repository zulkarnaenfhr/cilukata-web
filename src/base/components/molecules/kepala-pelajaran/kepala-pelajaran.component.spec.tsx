// Tes molekul KepalaPelajaran.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KepalaPelajaran } from './kepala-pelajaran.component';

describe('KepalaPelajaran', () => {
  it('tombol tutup bernama, batang kemajuan mengikuti nilai', () => {
    const tutup = vi.fn();
    render(<KepalaPelajaran nilai={0.25} langkah={{ ke: 1, dari: 5 }} onTutup={tutup} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('25');
    fireEvent.click(screen.getByRole('button', { name: 'Tutup pelajaran' }));
    expect(tutup).toHaveBeenCalled();
  });

  it('pemanasan: judul kecil dan tombol "Lewati" bernama, tanpa tombol tutup', () => {
    const lewati = vi.fn();
    const { container } = render(<KepalaPelajaran nilai={0} langkah={{ ke: 1, dari: 5 }} onTutup={() => {}} onLewati={lewati} />);
    expect(container.textContent).toContain('Pemanasan');
    expect(screen.queryByRole('button', { name: 'Tutup pelajaran' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lewati pemanasan' }));
    expect(lewati).toHaveBeenCalled();
  });
});
