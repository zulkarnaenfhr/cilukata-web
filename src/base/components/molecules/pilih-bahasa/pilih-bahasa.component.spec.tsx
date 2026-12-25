// Tes molekul PilihBahasa.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PilihBahasa } from './pilih-bahasa.component';

describe('PilihBahasa', () => {
  it('menampilkan bahasa sekarang dan memberi tahu pilihan baru', () => {
    const pilih = vi.fn();
    render(<PilihBahasa bahasa="english" onPilih={pilih} />);
    const kotak = screen.getByRole('combobox', { name: 'Bahasa yang dipelajari' }) as HTMLSelectElement;
    expect(kotak.value).toBe('english');
    fireEvent.change(kotak, { target: { value: 'japanese' } });
    expect(pilih).toHaveBeenCalledWith('japanese');
  });
});
