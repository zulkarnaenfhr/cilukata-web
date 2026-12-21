// Tes atom TeksFurigana: kanji diberi <ruby> dengan bacaannya; teks tanpa kurung (Hanzi) tidak berubah.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TeksFurigana } from './teks-furigana.component';

describe('TeksFurigana', () => {
  it('kanji dengan bacaan tampil sebagai ruby; kana di sekitarnya tetap', () => {
    const { container } = render(<TeksFurigana teks="わたしは学生[がくせい]です。" />);
    const ruby = container.querySelector('ruby')!;
    expect(ruby.textContent).toBe('学生がくせい');
    expect(ruby.querySelector('rt')!.textContent).toBe('がくせい');
    expect(container.textContent).toBe('わたしは学生がくせいです。');
  });

  it('teks tanpa kurung (Hanzi) tidak punya ruby', () => {
    const { container } = render(<TeksFurigana teks="你好，我叫安迪。" />);
    expect(container.querySelector('ruby')).toBeNull();
    expect(container.textContent).toBe('你好，我叫安迪。');
  });
});
