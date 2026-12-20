// Tes atom Ikon: semua ikon punya gambar, disembunyikan dari pembaca layar, dan ikon materi punya padanan.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { daftarIkon, ikonDariMateri } from '@base/helper/constants/ikon.constants';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { Ikon } from './ikon.component';

describe('Ikon', () => {
  it('disembunyikan dari pembaca layar dan berisi svg berukuran yang diminta', () => {
    const { container } = render(<Ikon nama="periksa" ukuran={18} />);
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('18');
  });

  it('semua ikon punya bentuk; nama yang tidak dikenal memakai ikon buku', () => {
    for (const n of daftarIkon()) {
      const { container, unmount } = render(<Ikon nama={n} />);
      expect(container.querySelector('svg path, svg rect, svg circle'), n).not.toBeNull();
      unmount();
    }
    const a = render(<Ikon nama="tidak-ada" />).container.innerHTML;
    const b = render(<Ikon nama="buku" />).container.innerHTML;
    expect(a).toBe(b);
  });

  it('semua ikon pelajaran di materi punya ikon (yang tak dikenal memakai buku)', () => {
    const nama = new Set<string>();
    for (const l of ['mandarin', 'english'] as const) {
      for (const s of materiNyata(l).sections) for (const u of s.units) for (const p of u.lessons) nama.add(p.icon);
    }
    expect(nama.size).toBeGreaterThan(5);
    const ada = new Set(daftarIkon());
    for (const n of nama) expect(ada.has(ikonDariMateri(n)), n).toBe(true);
    expect(ikonDariMateri('tidak.dikenal')).toBe('buku');
  });
});
