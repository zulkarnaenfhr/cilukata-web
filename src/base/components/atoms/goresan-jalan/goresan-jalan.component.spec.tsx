// Tes atom GoresanJalan: bentuk goresan dan topeng mengikuti median.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GoresanJalan } from './goresan-jalan.component';

describe('GoresanJalan', () => {
  it('menggambar bentuk goresan yang ditopengi garis median dengan lama sebanding panjang', () => {
    const { container } = render(<svg><GoresanJalan outline="M1 1Z" median={[{ x: 0, y: 0 }, { x: 700, y: 0 }]} /></svg>);
    const topeng = container.querySelector<SVGPathElement>('.goresan__topeng')!;
    expect(topeng.getAttribute('d')).toBe('M0 0L700 0');
    expect(topeng.style.animationDuration).toBe('0.75s');
    const mask = container.querySelector('mask')!;
    expect(container.querySelector('g[mask]')!.getAttribute('mask')).toBe(`url(#${mask.id})`);
    expect(container.querySelector('.goresan--aktif')!.getAttribute('d')).toBe('M1 1Z');
  });
});
