// Tes molekul AnimasiGoresan: goresan muncul satu per satu menurut urutan, lalu bisa diputar ulang.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimasiGoresan } from './animasi-goresan.component';

/** Dua goresan mendatar; panjang median 700, jadi tiap goresan 0,75 detik + jeda. */
const DATA = {
  outlines: ['M0 0Z', 'M1 1Z'],
  medians: [[{ x: 100, y: 100 }, { x: 800, y: 100 }], [{ x: 100, y: 500 }, { x: 800, y: 500 }]],
};

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const hitung = (c: HTMLElement, kelas: string): number => c.querySelectorAll(kelas).length;
const maju = (ms: number): void => { act(() => { vi.advanceTimersByTime(ms); }); };

describe('AnimasiGoresan', () => {
  it('berjalan berurutan: bayangan menjadi tinta, goresan aktif mengikuti mediannya', () => {
    const { container } = render(<AnimasiGoresan ch="二" data={DATA} ukuran={170} />);
    expect(screen.getByRole('img', { name: 'Urutan goresan 二, 2 goresan' })).toBeTruthy();
    expect(hitung(container, '.goresan--tinta')).toBe(0);
    expect(hitung(container, '.goresan--bayang')).toBe(2);
    expect(container.querySelector('.goresan__topeng')!.getAttribute('d')).toBe('M100 100L800 100');
    maju(900);
    expect(hitung(container, '.goresan--tinta')).toBe(1);
    expect(container.querySelector('.goresan__topeng')!.getAttribute('d')).toBe('M100 500L800 500');
    maju(900);
    expect(hitung(container, '.goresan--tinta')).toBe(2);
    expect(hitung(container, '.goresan--aktif')).toBe(0);
  });

  it('tombol putar mengulang dari awal', () => {
    const { container } = render(<AnimasiGoresan ch="二" data={DATA} ukuran={170} />);
    maju(900);
    maju(900);
    fireEvent.click(screen.getByRole('button', { name: 'Putar urutan goresan' }));
    expect(hitung(container, '.goresan--tinta')).toBe(0);
    expect(hitung(container, '.goresan--aktif')).toBe(1);
  });
});
