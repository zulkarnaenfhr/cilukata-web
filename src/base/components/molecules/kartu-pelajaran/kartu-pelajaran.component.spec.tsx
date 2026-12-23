// Tes molekul KartuPelajaran: nama untuk pembaca layar, status, kata intip, dan panda hanya di kartu "Sekarang".
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KartuPelajaran } from './kartu-pelajaran.component';

const l = { id: 'b1-u1-l1', title: 'Salam', icon: 'book.fill' };

describe('KartuPelajaran', () => {
  it('nama jelas untuk pembaca layar, status lewat data-status, dan klik memanggil onPilih', () => {
    const pilih = vi.fn();
    render(<KartuPelajaran lesson={l} status="sekarang" kata="你好" pelajarBaru={false} onPilih={pilih} />);
    const k = screen.getByRole('button', { name: 'Salam, sekarang' });
    expect(k.getAttribute('data-status')).toBe('sekarang');
    expect(k.getAttribute('data-pelajaran')).toBe('b1-u1-l1');
    expect(k.className).toContain('kartu--sekarang');
    expect(k.querySelector('.panda')).not.toBeNull();
    fireEvent.click(k);
    expect(pilih).toHaveBeenCalled();
  });

  it('pelajaran selesai menyebut kata di nama; kata tertutup bila belum selesai; tanpa kata memakai ikon', () => {
    const { container, rerender } = render(<KartuPelajaran lesson={l} status="selesai" kata="你好" pelajarBaru={false} onPilih={() => {}} />);
    expect(screen.getByRole('button').getAttribute('aria-label')).toBe('Salam, selesai, kata 你好');
    expect(container.querySelector('.kata-intip--tutup')).toBeNull();
    rerender(<KartuPelajaran lesson={l} status="terkunci" kata="你好" pelajarBaru onPilih={() => {}} />);
    expect(container.querySelector('.kata-intip--tutup')).not.toBeNull();
    expect(container.querySelector('.kata-intip--hanzi')).not.toBeNull();
    rerender(<KartuPelajaran lesson={l} status="terbuka" kata={null} pelajarBaru onPilih={() => {}} />);
    expect(container.querySelector('.kartu-pelajaran__kanan .ikon')).not.toBeNull();
  });

  it('pelajar baru: kartu "Sekarang" tanpa panda (panda ada di sapaan)', () => {
    const { container } = render(<KartuPelajaran lesson={l} status="sekarang" kata={null} pelajarBaru onPilih={() => {}} />);
    expect(container.querySelector('.panda')).toBeNull();
  });

  it('batu di jalur: ikon menurut status, ajakan hanya di pelajaran sekarang, stiker bila sudah didapat', () => {
    const { container, rerender } = render(<KartuPelajaran lesson={l} status="sekarang" kata={null} pelajarBaru={false} onPilih={() => {}} />);
    const batu = () => container.querySelector('.batu')!;
    expect(batu().getAttribute('aria-hidden')).toBe('true');
    expect(batu().querySelector('.ikon')).not.toBeNull();
    expect(container.querySelector('.batu__ajakan')?.textContent).toBe('Ayo!');
    expect(container.querySelector('.batu__stiker')).toBeNull();
    rerender(<KartuPelajaran lesson={l} status="selesai" kata={null} pelajarBaru={false} stiker="bambu" onPilih={() => {}} />);
    expect(container.querySelector('.batu__ajakan')).toBeNull();
    expect(container.querySelector('.batu__stiker .stiker')).not.toBeNull();
  });
});
