// Tes atom Cincin.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Cincin } from './cincin.component';

describe('Cincin', () => {
  it('garis terisi sebanding dengan nilai dan huruf tampil di tengah', () => {
    const { container } = render(<Cincin nilai={0.5} huruf="中" />);
    const panjang = Number(container.querySelector('.cincin__isi')!.getAttribute('stroke-dasharray')!.split(' ')[0]);
    expect(panjang).toBeCloseTo(Math.PI * 15, 0);
    expect(container.querySelector('.cincin__huruf')?.textContent).toBe('中');
  });

  it('nilai di luar 0..1 dipotong', () => {
    const { container } = render(<Cincin nilai={3} huruf="En" />);
    const [isi, total] = container.querySelector('.cincin__isi')!.getAttribute('stroke-dasharray')!.split(' ');
    expect(isi).toBe(total);
  });
});
