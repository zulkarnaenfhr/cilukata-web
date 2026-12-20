// Tes template TataLetakPelajaran.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BawahPelajaran, IsiPelajaran, TataLetakPelajaran } from './tata-letak-pelajaran.component';

describe('TataLetakPelajaran', () => {
  it('kerangka main dengan isi dan bawah; bawah memakai gaya tombol kecuali saat panel umpan', () => {
    const { container, rerender } = render(<TataLetakPelajaran><IsiPelajaran>soal</IsiPelajaran><BawahPelajaran>tombol</BawahPelajaran></TataLetakPelajaran>);
    expect(screen.getByRole('main').className).toBe('layar pelajaran-layar');
    expect(container.querySelector('.pel__isi')?.textContent).toBe('soal');
    expect(container.querySelector('.pel__bawah')?.textContent).toBe('tombol');
    rerender(<TataLetakPelajaran><BawahPelajaran umpan>panel</BawahPelajaran></TataLetakPelajaran>);
    expect(container.querySelector('.pel__bawah')).toBeNull();
  });
});
