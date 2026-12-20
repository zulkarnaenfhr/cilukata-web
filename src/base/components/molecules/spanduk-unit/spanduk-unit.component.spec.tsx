// Tes molekul SpandukUnit.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SpandukUnit } from './spanduk-unit.component';

describe('SpandukUnit', () => {
  it('menampilkan nama, Hanzi, judul, jumlah selesai; tombol Panduan hanya bila ada aksinya', () => {
    const panduan = vi.fn();
    const { container, rerender } = render(<SpandukUnit nama="Unit 1" zh="你好" judul="Salam" selesai={2} total={5} warna="#abcdef" onPanduan={panduan} />);
    expect(container.querySelector('.unit__nama')?.textContent).toBe('Unit 1· 你好');
    expect(container.querySelector('.unit__jumlah')?.textContent).toBe('2/5 pelajaran');
    fireEvent.click(screen.getByRole('button', { name: 'Buka panduan Unit 1' }));
    expect(panduan).toHaveBeenCalled();
    rerender(<SpandukUnit nama="Unit 1" judul="Salam" selesai={0} total={5} warna="#abcdef" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
