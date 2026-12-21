// Tes atom TokohPanggilan: nama untuk pembaca layar, hiasan, mulut bicara, dan panda.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TokohPanggilan, type RupaTokoh } from './tokoh-panggilan.component';

const ORANG: RupaTokoh = { nama: 'Li Na', kulit: '#F8D9C0', rambut: '#3B2A20', baju: '#FF86D0', rambutPanjang: true, kacamata: false, panda: false };

describe('TokohPanggilan', () => {
  it('bernama tokohnya; diam tersenyum, bicara mulutnya terbuka', () => {
    const { container, rerender } = render(<TokohPanggilan tokoh={ORANG} />);
    expect(screen.getByRole('img', { name: 'Li Na' })).toBeTruthy();
    expect(container.querySelector('.tokoh__senyum')).not.toBeNull();
    rerender(<TokohPanggilan tokoh={ORANG} bicara mendengar />);
    expect(container.querySelector('.tokoh__mulut')).not.toBeNull();
    expect(container.querySelector('.tokoh')!.getAttribute('data-mendengar')).toBe('ya');
  });

  it('hiasan disembunyikan dari pembaca layar; kacamata dan panda punya bentuk sendiri', () => {
    const { container, rerender } = render(<TokohPanggilan tokoh={{ ...ORANG, kacamata: true }} hiasan />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('.tokoh__kacamata')).not.toBeNull();
    rerender(<TokohPanggilan tokoh={{ ...ORANG, panda: true }} />);
    expect(container.querySelector('.tokoh__kepala-panda')).not.toBeNull();
  });
});
