// Tes atom TeksMarkdown: tebal, miring, coret, baris baru, bersarang, dan teks materi tidak bisa menyelipkan tag.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { materiNyata, semuaSoal } from '@base/helper/testing/materi.testing';
import { mdPolos } from '@base/helper/util/markdown.util';
import { TeksMarkdown } from './teks-markdown.component';

/** HTML hasil markdown, untuk dibandingkan. */
function html(teks: string): string {
  return render(<TeksMarkdown teks={teks} />).container.innerHTML;
}

describe('TeksMarkdown', () => {
  it('tebal, miring, coret, dan baris baru', () => {
    expect(html('a **tebal** b')).toBe('a <strong>tebal</strong> b');
    expect(html('*Wǒ hǎo*')).toBe('<em>Wǒ hǎo</em>');
    expect(html('~~我是好~~ salah')).toBe('<del>我是好</del> salah');
    expect(html('satu\nbaris')).toBe('satu<br>baris');
  });

  it('bersarang dan campuran, serta garis bawah isian tidak dianggap penekanan', () => {
    expect(html('**tebal *miring* lagi**')).toBe('<strong>tebal <em>miring</em> lagi</strong>');
    expect(html('这个苹果 ____ 贵')).toBe('这个苹果 ____ 贵');
    expect(html('2 * 3 = 6')).toBe('2 * 3 = 6');
  });

  it('tag HTML di materi tetap menjadi teks', () => {
    const { container } = render(<TeksMarkdown teks="<img src=x onerror=alert(1)> **b**" />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toBe('<img src=x onerror=alert(1)> b');
  });

  it('mdPolos membuang tanda; seluruh teks materi bisa diproses tanpa galat', () => {
    expect(mdPolos('**a** *b* ~~c~~')).toBe('a b c');
    for (const l of ['mandarin', 'english'] as const) {
      for (const e of semuaSoal(materiNyata(l)).slice(0, 3000)) {
        for (const t of [e.body, e.explanation, e.title, e.prompt]) if (t) expect(() => html(t)).not.toThrow();
      }
    }
  });
});
