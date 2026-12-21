// Tes molekul KolomCari: isian bernama, perubahan dilaporkan, dan tombol hapus hanya saat ada isi.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KolomCari } from './kolom-cari.component';

describe('KolomCari', () => {
  it('melaporkan ketikan; tanpa isi tidak ada tombol hapus', () => {
    const ubah = vi.fn();
    render(<KolomCari nilai="" contoh="Hanzi" onUbah={ubah} />);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Cari kata' }), { target: { value: 'ni' } });
    expect(ubah).toHaveBeenCalledWith('ni');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('tombol hapus mengosongkan', () => {
    const ubah = vi.fn();
    render(<KolomCari nilai="ni" contoh="Hanzi" onUbah={ubah} />);
    fireEvent.click(screen.getByRole('button', { name: 'Hapus pencarian' }));
    expect(ubah).toHaveBeenCalledWith('');
  });
});
