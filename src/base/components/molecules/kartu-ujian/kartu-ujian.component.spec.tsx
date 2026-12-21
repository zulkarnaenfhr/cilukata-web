// Tes molekul KartuUjian: tombol bernama dengan nilai terbaik.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KartuUjian } from './kartu-ujian.component';

describe('KartuUjian', () => {
  it('tombol menyebut nilai terbaik dan membuka ujian', () => {
    const buka = vi.fn();
    render(<KartuUjian nilai="Lulus 90%" lulus onBuka={buka} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ujian akhir unit, Lulus 90%' }));
    expect(buka).toHaveBeenCalled();
  });
});
