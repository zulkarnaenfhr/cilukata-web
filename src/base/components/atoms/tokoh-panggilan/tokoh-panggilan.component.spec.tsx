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

  it.each([['orang', false], ['panda', true]])('%s senang: mata melengkung, mulut tertawa; sambil bicara mulutnya tetap bergerak', (_nama, panda) => {
    const { container, rerender } = render(<TokohPanggilan tokoh={{ ...ORANG, panda }} ekspresi="senang" />);
    expect(container.querySelector('.tokoh')!.getAttribute('data-ekspresi')).toBe('senang');
    expect(container.querySelectorAll('.tokoh__mata-senang')).toHaveLength(2);
    expect(container.querySelector('.tokoh__pupil')).toBeNull();
    expect(container.querySelector('.tokoh__tawa')).not.toBeNull();
    expect(container.querySelector('.tokoh__senyum')).toBeNull();
    rerender(<TokohPanggilan tokoh={{ ...ORANG, panda }} ekspresi="senang" bicara />);
    expect(container.querySelector('.tokoh__mulut')).not.toBeNull();
    expect(container.querySelector('.tokoh__tawa')).toBeNull();
  });

  it.each([['orang', false], ['panda', true]])('%s berpikir: mata melirik ke atas, alis terangkat, mulut miring, dan gelembung titik tiga', (_nama, panda) => {
    const { container, rerender } = render(<TokohPanggilan tokoh={{ ...ORANG, panda }} ekspresi="berpikir" />);
    expect(container.querySelector('.tokoh')!.getAttribute('data-ekspresi')).toBe('berpikir');
    const mata = container.querySelector('.tokoh__mata .tokoh__putih')!;
    const pupil = container.querySelector('.tokoh__mata .tokoh__pupil')!;
    expect(Number(pupil.getAttribute('cy'))).toBeLessThan(Number(mata.getAttribute('cy')));
    expect(container.querySelector('.tokoh__alis-angkat')).not.toBeNull();
    expect(container.querySelector('.tokoh__gumam')).not.toBeNull();
    expect(container.querySelectorAll('.tokoh__pikir-titik')).toHaveLength(3);
    rerender(<TokohPanggilan tokoh={{ ...ORANG, panda }} />);
    expect(container.querySelector('.tokoh')!.getAttribute('data-ekspresi')).toBe('biasa');
    expect(container.querySelector('.tokoh__pikir-titik')).toBeNull();
    expect(container.querySelector('.tokoh__senyum')).not.toBeNull();
  });
});
