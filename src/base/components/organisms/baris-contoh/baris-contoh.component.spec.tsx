// Tes molekul BarisContoh: tombol suara hanya untuk teks yang layak, pinyin mengikuti pengaturan.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SuaraPalsu } from '@base/helper/testing/sesi.testing';
import { BarisContoh } from './baris-contoh.component';

const suara = new SuaraPalsu();

describe('BarisContoh', () => {
  it('Hanzi punya tombol suara dan pinyin tampil; teks Latin di kursus Mandarin tanpa tombol', () => {
    const a = render(<BarisContoh contoh={{ hz: '你好', py: 'nǐ hǎo', id: 'halo' }} speech={suara} showPinyin kursusInggris={false} />);
    expect(a.container.querySelector('.tombol-suara')).not.toBeNull();
    expect(a.container.querySelector('.contoh__py')?.textContent).toBe('nǐ hǎo');
    const b = render(<BarisContoh contoh={{ hz: 'Apa kabar', id: 'x' }} speech={suara} showPinyin kursusInggris={false} />);
    expect(b.container.querySelector('.tombol-suara')).toBeNull();
  });

  it('kursus Inggris membacakan kalimat berhuruf; pinyin disembunyikan bila pengaturan mati; bentuk kartu', () => {
    const { container } = render(<BarisContoh contoh={{ hz: 'Good morning', py: 'x' }} speech={suara} showPinyin={false} kursusInggris kartu role="listitem" />);
    expect(container.querySelector('.tombol-suara')).not.toBeNull();
    expect(container.querySelector('.contoh__py')).toBeNull();
    expect(container.firstElementChild?.className).toBe('contoh contoh--kartu');
    expect(container.firstElementChild?.getAttribute('role')).toBe('listitem');
  });
});
