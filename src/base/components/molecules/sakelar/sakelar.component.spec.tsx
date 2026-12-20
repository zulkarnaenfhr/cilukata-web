// Tes molekul Sakelar.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Sakelar } from './sakelar.component';

describe('Sakelar', () => {
  it('aria-pressed mengikuti keadaan dan klik memanggil onUbah', () => {
    const ubah = vi.fn();
    const { rerender } = render(<Sakelar nama="Arti" aktif onUbah={ubah} />);
    expect(screen.getByRole('button', { name: 'Arti' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Arti' }));
    expect(ubah).toHaveBeenCalled();
    rerender(<Sakelar nama="Arti" aktif={false} onUbah={ubah} />);
    expect(screen.getByRole('button', { name: 'Arti' }).getAttribute('aria-pressed')).toBe('false');
  });
});
