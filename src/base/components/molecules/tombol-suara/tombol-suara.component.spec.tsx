// Tes molekul TombolSuara: ukuran minimal 44, nama jelas, dan memanggil speak saat diketuk.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SuaraPalsu } from '@base/helper/testing/sesi.testing';
import { TombolSuara } from './tombol-suara.component';

describe('TombolSuara', () => {
  it('ukuran minimal 44, nama jelas, dan memanggil speak (normal dan pelan)', () => {
    const suara = new SuaraPalsu();
    render(<><TombolSuara speech={suara} teks="你好" ukuran={20} /><TombolSuara speech={suara} teks="你好" pelan /></>);
    const normal = screen.getByRole('button', { name: 'Putar audio' });
    const pelan = screen.getByRole('button', { name: 'Putar pelan' });
    expect(normal.style.width).toBe('44px');
    fireEvent.click(normal);
    fireEvent.click(pelan);
    expect(suara.catatan).toEqual(['speak:你好', 'pelan:你好']);
  });

  it('tombol pelan yang cukup besar diberi tulisan "Pelan"; yang kecil tidak', () => {
    const suara = new SuaraPalsu();
    const { container, rerender } = render(<TombolSuara speech={suara} teks="a" pelan ukuran={60} />);
    expect(container.querySelector('.tombol-suara__teks')?.textContent).toBe('Pelan');
    rerender(<TombolSuara speech={suara} teks="a" pelan ukuran={44} />);
    expect(container.querySelector('.tombol-suara__teks')).toBeNull();
  });
});
