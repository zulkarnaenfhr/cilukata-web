// Tes atom desa: setiap latar dan tokoh punya gambar, dan tersembunyi dari pembaca layar.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LatarDesa, TokohDesa, type NamaLatar, type NamaTokoh } from './desa.component';
import { LATAR, TOKOH, TOKOH_BICARA } from './desa.data';

describe('desa', () => {
  it('semua latar dan tokoh tergambar dan hanya hiasan', () => {
    for (const k of Object.keys(LATAR) as NamaLatar[]) {
      const { container, unmount } = render(<LatarDesa tempat={k} />);
      expect(container.querySelector('svg[aria-hidden="true"]')!.childElementCount).toBeGreaterThan(3);
      unmount();
    }
    for (const k of Object.keys(TOKOH) as NamaTokoh[]) {
      const { container, unmount } = render(<TokohDesa nama={k} ukuran={96} />);
      expect(container.querySelector('svg')!.getAttribute('width')).toBe('80');
      expect(TOKOH_BICARA[k]).not.toBe(TOKOH[k]);
      unmount();
    }
  });
});
