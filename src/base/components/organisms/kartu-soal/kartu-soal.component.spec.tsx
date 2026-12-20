// Tes organisme KartuSoal.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SuaraPalsu } from '@base/helper/testing/sesi.testing';
import { KartuSoal } from './kartu-soal.component';

describe('KartuSoal', () => {
  it('Hanzi pendek tampil besar dengan pinyin dan tombol suara yang membacakan audio', () => {
    const suara = new SuaraPalsu();
    const { container } = render(<KartuSoal speech={suara} teks="你好" sub="nǐ hǎo" showPinyin audio="你好" besar />);
    expect(container.querySelector('.kartu-soal__isi--besar')).not.toBeNull();
    expect(container.querySelector('.kartu-soal__sub')?.textContent).toBe('nǐ hǎo');
    fireEvent.click(screen.getByRole('button', { name: 'Putar audio' }));
    expect(suara.catatan).toEqual(['speak:你好']);
  });

  it('pinyin disembunyikan bila pengaturan mati; teks panjang atau Latin tidak besar; tanpa audio tanpa tombol', () => {
    const suara = new SuaraPalsu();
    const { container } = render(<KartuSoal speech={suara} teks="Apa kabar" sub="x" showPinyin={false} besar />);
    expect(container.querySelector('.kartu-soal__sub')).toBeNull();
    expect(container.querySelector('.kartu-soal__isi--besar')).toBeNull();
    expect(container.querySelector('.tombol-suara')).toBeNull();
  });
});
