// Tes molekul GelembungPercakapan.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GelembungPercakapan } from './gelembung-percakapan.component';

describe('GelembungPercakapan', () => {
  it('menampilkan avatar, nama, Hanzi, pinyin, dan arti; nama untuk pembaca layar; klik membacakan', () => {
    const klik = vi.fn();
    const { container } = render(<ul><GelembungPercakapan nama="王明" hz="你好！" py="Nǐ hǎo!" arti="Halo!" kanan={false} warna="#123456" tampilPinyin tampilArti onKlik={klik} /></ul>);
    expect(container.querySelector('.avatar')?.textContent).toBe('王');
    expect(container.querySelector('.gelembung__py')?.textContent).toBe('Nǐ hǎo!');
    expect(container.querySelector('.gelembung__id')?.textContent).toBe('Halo!');
    expect(container.querySelector('li')?.getAttribute('style')).toContain('#123456');
    fireEvent.click(screen.getByRole('button', { name: '王明: 你好！. Ketuk untuk mendengar.' }));
    expect(klik).toHaveBeenCalled();
  });

  it('pinyin dan arti bisa disembunyikan; tokoh utama di kanan', () => {
    const { container } = render(<ul><GelembungPercakapan nama="安迪" hz="好" py="hǎo" arti="baik" kanan warna="#000000" tampilPinyin={false} tampilArti={false} onKlik={() => {}} /></ul>);
    expect(container.querySelector('.gelembung__py')).toBeNull();
    expect(container.querySelector('.gelembung__id')).toBeNull();
    expect(container.querySelector('.gelembung-baris--kanan')).not.toBeNull();
  });
});
