// Tes organisme PanelMulai: pelajaran terbuka, selesai (Ulangi, +5 XP), dan terkunci (Lompat ke sini).
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PanelMulai, type PropsPanelMulai } from './panel-mulai.component';

const dasar: PropsPanelMulai = {
  judul: 'Salam', subjudul: 'Sapaan dasar', ikon: 'book.fill', unit: 'Unit 1 · Salam', warna: '#123456', jumlahSoal: 8,
  terbuka: true, selesai: false, kali: 0, dilewati: 0, onMulai: () => {}, onLompat: () => {}, onTutup: () => {},
};

describe('PanelMulai', () => {
  it('pelajaran terbuka: judul sebagai tujuan fokus, jumlah soal, +10 XP, dan tombol Mulai', () => {
    const mulai = vi.fn();
    const { container } = render(<PanelMulai {...dasar} onMulai={mulai} />);
    expect(container.querySelector('[data-fokus]')?.textContent).toBe('Salam');
    expect(container.textContent).toContain('8 soal');
    expect(container.textContent).toContain('+10 XP');
    fireEvent.click(screen.getByRole('button', { name: 'Mulai' }));
    expect(mulai).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Lompat ke sini' })).toBeNull();
  });

  it('pelajaran selesai: Ulangi pelajaran, +5 XP, dan hitungan kali selesai', () => {
    const { container } = render(<PanelMulai {...dasar} selesai kali={2} />);
    expect(screen.getByRole('button', { name: 'Ulangi pelajaran' })).toBeTruthy();
    expect(container.textContent).toContain('+5 XP');
    expect(container.textContent).toContain('2×');
  });

  it('pelajaran terkunci: menyebut jumlah yang dilewati, tanpa Mulai, dan Lompat ke sini bekerja; tutup bernama', () => {
    const lompat = vi.fn();
    const tutup = vi.fn();
    const { container } = render(<PanelMulai {...dasar} terbuka={false} dilewati={5} onLompat={lompat} onTutup={tutup} />);
    expect(container.textContent).toContain('Terkunci · 5 pelajaran sebelumnya belum selesai');
    expect(screen.queryByRole('button', { name: 'Mulai' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lompat ke sini' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }));
    expect(lompat).toHaveBeenCalled();
    expect(tutup).toHaveBeenCalled();
  });
});
