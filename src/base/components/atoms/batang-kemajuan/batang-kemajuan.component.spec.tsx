// Tes atom BatangKemajuan.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BatangKemajuan } from './batang-kemajuan.component';

describe('BatangKemajuan', () => {
  it('melapor nilai ke pembaca layar dan membatasi 0..100', () => {
    const { rerender } = render(<BatangKemajuan nilai={0.5} />);
    const b = screen.getByRole('progressbar', { name: 'Kemajuan' });
    expect(b.getAttribute('aria-valuenow')).toBe('50');
    rerender(<BatangKemajuan nilai={2} />);
    expect(b.getAttribute('aria-valuenow')).toBe('100');
    rerender(<BatangKemajuan nilai={-1} />);
    expect(b.getAttribute('aria-valuetext')).toBe('0 persen');
  });

  it('nama bisa diganti dan isi minimal 4 persen lebarnya', () => {
    const { container } = render(<BatangKemajuan nilai={0} label="Kemajuan Bagian 1" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-label')).toBe('Kemajuan Bagian 1');
    expect((container.querySelector('.batang__isi') as HTMLElement).style.width).toBe('4%');
  });
});
