// Tes molekul BarisPengaturan: judul, keterangan, dan kendali di kanan.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SaklarGeser } from '@base/components/atoms';
import { BarisPengaturan } from './baris-pengaturan.component';

describe('BarisPengaturan', () => {
  it('menampilkan judul, keterangan, dan kendali', () => {
    render(<BarisPengaturan judul="Efek suara" keterangan="Bunyi saat benar"><SaklarGeser aktif label="Efek suara" onUbah={() => {}} /></BarisPengaturan>);
    expect(screen.getByText('Efek suara', { selector: 'p' })).toBeTruthy();
    expect(screen.getByText('Bunyi saat benar')).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Efek suara' })).toBeTruthy();
  });

  it('tanpa keterangan tidak membuat paragraf kosong; penekanan memakai kelas sendiri', () => {
    const { container, rerender } = render(<BarisPengaturan judul="A" />);
    expect(container.querySelectorAll('p').length).toBe(1);
    rerender(<BarisPengaturan judul="A" keterangan="B" tekankan />);
    expect(container.querySelector('.baris-pengaturan__ket--tekan')).toBeTruthy();
  });
});
