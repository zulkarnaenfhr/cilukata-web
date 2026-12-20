// Tes molekul KepalaPelajaran.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KepalaPelajaran } from './kepala-pelajaran.component';

describe('KepalaPelajaran', () => {
  it('tombol tutup bernama, batang kemajuan mengikuti nilai', () => {
    const tutup = vi.fn();
    render(<KepalaPelajaran nilai={0.25} onTutup={tutup} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('25');
    fireEvent.click(screen.getByRole('button', { name: 'Tutup pelajaran' }));
    expect(tutup).toHaveBeenCalled();
  });
});
