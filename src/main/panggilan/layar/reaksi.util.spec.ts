// Tes aturan reaksi tokoh: kapan jawaban pelajar dianggap diterima (wajah senang).
import { describe, expect, it } from 'vitest';
import type { Giliran } from '@base/entity/panggilan.model';
import { pesan } from '@base/helper/message/id.message';
import { jawabanDiterima } from './reaksi.util';

const MINTA = { zh: ['再说一次'], en: ['again'] };

/** Satu giliran tokoh dengan contoh jawaban tertentu. */
const giliran = (contoh: string, ubah: Partial<Giliran> = {}): Giliran => ({
  hz: '', py: '', id: '', koreksi: '', saran: [{ hz: contoh, py: '', id: '' }], tamat: false, akhirBabak: false, rangkuman: [], ...ubah,
});

describe('jawabanDiterima', () => {
  it('skenario dan obrolan: diterima bila tidak ada koreksi', () => {
    for (const jenis of ['skenario', 'obrolan'] as const) {
      expect(jawabanDiterima(jenis, giliran('a'), giliran('b'), '我很好', MINTA)).toBe(true);
      expect(jawabanDiterima(jenis, giliran('a'), giliran('a', { koreksi: 'Hampir!' }), '香蕉', MINTA)).toBe(false);
    }
  });

  it('minta diulang bukan jawaban', () => {
    expect(jawabanDiterima('skenario', giliran('a'), giliran('a'), '请再说一次', MINTA)).toBe(false);
    expect(jawabanDiterima('bercerita', giliran('a'), giliran('a'), 'Again, please', MINTA)).toBe(false);
  });

  it('bercerita: umpan balik tetap diterima; yang terlalu singkat atau dilewati tidak', () => {
    expect(jawabanDiterima('bercerita', giliran('a'), giliran('b', { koreksi: 'Bagus!' }), 'I went home', MINTA)).toBe(true);
    expect(jawabanDiterima('bercerita', giliran('a'), giliran('a', { koreksi: 'Terlalu singkat' }), 'no', MINTA)).toBe(false);
    expect(jawabanDiterima('bercerita', giliran('a'), giliran('b', { koreksi: pesan('cerita.lewati', { contoh: 'a' }) }), 'no', MINTA)).toBe(false);
    expect(jawabanDiterima('bercerita', giliran('a'), giliran('a', { tamat: true, saran: [] }), 'That was fun', MINTA)).toBe(true);
  });
});
