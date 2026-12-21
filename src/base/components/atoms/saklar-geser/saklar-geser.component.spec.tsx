// Tes atom SaklarGeser: peran, keadaan, ketukan, dan keadaan nonaktif.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SaklarGeser } from './saklar-geser.component';

describe('SaklarGeser', () => {
  it('berperan saklar dengan keadaan dan nama untuk pembaca layar', () => {
    render(<SaklarGeser aktif label="Efek suara" onUbah={() => {}} />);
    const s = screen.getByRole('switch', { name: 'Efek suara' });
    expect(s.getAttribute('aria-checked')).toBe('true');
  });

  it('mengetuk mengirim nilai kebalikannya', () => {
    const ubah = vi.fn();
    const { rerender } = render(<SaklarGeser aktif label="X" onUbah={ubah} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(ubah).toHaveBeenLastCalledWith(false);
    rerender(<SaklarGeser aktif={false} label="X" onUbah={ubah} />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByRole('switch'));
    expect(ubah).toHaveBeenLastCalledWith(true);
  });

  it('nonaktif tidak bisa diketuk', () => {
    const ubah = vi.fn();
    render(<SaklarGeser aktif={false} label="X" disabled onUbah={ubah} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(ubah).not.toHaveBeenCalled();
  });
});
