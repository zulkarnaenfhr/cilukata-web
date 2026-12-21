// Tes unduhan berkas: tautan sementara dibuat, diklik, dibuang, dan alamatnya dilepas; galat tidak keluar.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { unduhBerkas, type JendelaUnduh } from './unduh.util';

/** Jendela tiruan yang mencatat tautan dan alamat yang dibuat. */
function jendelaTiruan(): { win: JendelaUnduh; klik: HTMLAnchorElement[]; lepas: string[] } {
  const klik: HTMLAnchorElement[] = [];
  const lepas: string[] = [];
  const win: JendelaUnduh = {
    document,
    URL: { createObjectURL: () => 'blob:tiruan', revokeObjectURL: (a: string) => { lepas.push(a); } },
  };
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { klik.push(this); });
  return { win, klik, lepas };
}

describe('unduhBerkas', () => {
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

  it('membuat tautan unduhan bernama berkas, mengkliknya, membuangnya, lalu melepas alamat setelah 1 detik', () => {
    vi.useFakeTimers();
    const { win, klik, lepas } = jendelaTiruan();
    expect(unduhBerkas('cadangan.json', '{"a":1}', 'application/json', win)).toBe(true);
    expect(klik).toHaveLength(1);
    expect(klik[0]!.download).toBe('cadangan.json');
    expect(klik[0]!.getAttribute('href')).toBe('blob:tiruan');
    expect(document.body.querySelector('a[download]')).toBeNull();
    expect(lepas).toEqual([]);
    vi.advanceTimersByTime(1000);
    expect(lepas).toEqual(['blob:tiruan']);
  });

  it('browser tanpa dukungan: false, tanpa galat', () => {
    const win: JendelaUnduh = { document, URL: { createObjectURL: () => { throw new Error('tidak ada'); }, revokeObjectURL: () => {} } };
    expect(unduhBerkas('x.json', '{}', 'application/json', win)).toBe(false);
  });
});
