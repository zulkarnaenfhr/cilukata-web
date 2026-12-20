// Tes molekul OpsiJawaban: keadaan, tanda benar/salah, teks pembaca layar, dan atribut aksesibilitas.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OpsiJawaban } from './opsi-jawaban.component';

describe('OpsiJawaban', () => {
  it('menampilkan teks dan pinyin, keadaan lewat data-keadaan, dan memanggil onKlik', () => {
    const klik = vi.fn();
    render(<OpsiJawaban teks="你好" sub="nǐ hǎo" keadaan="terpilih" ditekan kelasTeks="opsi__hz hanzi" onKlik={klik} />);
    const b = screen.getByRole('button');
    expect(b.getAttribute('data-keadaan')).toBe('terpilih');
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(b.querySelector('.opsi__sub')?.textContent).toBe('nǐ hǎo');
    expect(b.querySelector('.opsi__teks')?.className).toContain('hanzi');
    fireEvent.click(b);
    expect(klik).toHaveBeenCalled();
  });

  it('tanda centang atau silang disertai teks untuk pembaca layar; tempat tanda kosong sebelum diperiksa', () => {
    const { container, rerender } = render(<OpsiJawaban teks="Halo" keadaan="normal" tanda="kosong" ditekan={false} />);
    expect(container.querySelector('.opsi__tanda')?.children).toHaveLength(0);
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('false');
    rerender(<OpsiJawaban teks="Halo" keadaan="benar" tanda="periksa" srTeks="Benar" disabled />);
    expect(container.querySelector('.opsi__tanda svg')).not.toBeNull();
    expect(screen.getByRole('button').textContent).toContain('Benar');
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);
    rerender(<OpsiJawaban teks="Halo" keadaan="salah" />);
    expect(container.querySelector('.opsi__tanda')).toBeNull();
    expect(screen.getByRole('button').hasAttribute('aria-pressed')).toBe(false);
  });

  it('ubin hantu disembunyikan dari pembaca layar', () => {
    render(<OpsiJawaban teks="我" keadaan="hantu" tersembunyi disabled />);
    expect(document.querySelector('button')?.getAttribute('aria-hidden')).toBe('true');
  });
});
