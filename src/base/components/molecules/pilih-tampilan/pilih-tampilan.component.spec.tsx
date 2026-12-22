import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PilihTampilan } from './pilih-tampilan.component';

describe('PilihTampilan', () => {
  it('menandai bahasa yang dipakai, menulis tiap nama dalam bahasanya, dan meneruskan pilihan', () => {
    const onPilih = vi.fn();
    render(<PilihTampilan bahasa="id" onPilih={onPilih} />);
    expect(screen.getByRole('group', { name: 'Bahasa tampilan · App language' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bahasa Indonesia' }).getAttribute('aria-pressed')).toBe('true');
    const en = screen.getByRole('button', { name: 'English' });
    expect([en.getAttribute('aria-pressed'), en.getAttribute('lang')]).toEqual(['false', 'en']);
    fireEvent.click(en);
    expect(onPilih).toHaveBeenCalledWith('en');
  });
});
