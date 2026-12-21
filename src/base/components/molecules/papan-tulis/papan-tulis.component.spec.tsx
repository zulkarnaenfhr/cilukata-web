// Tes molekul PapanTulis: goresan benar maju, salah dihitung dan memunculkan petunjuk, selesai melaporkan kesalahan.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gores, pasangUkuranKisi } from '@base/helper/testing/gores.testing';
import { PapanTulis } from './papan-tulis.component';

/** Dua goresan mendatar, atas lalu bawah. */
const DATA = {
  outlines: ['M0 0Z', 'M1 1Z'],
  medians: [[{ x: 100, y: 200 }, { x: 800, y: 200 }], [{ x: 100, y: 800 }, { x: 800, y: 800 }]],
};

beforeEach(() => { vi.useFakeTimers(); pasangUkuranKisi(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const papan = (): Element => screen.getByRole('img', { name: 'Papan menulis 二' });
const tunggu = (): void => { act(() => { vi.advanceTimersByTime(400); }); };

describe('PapanTulis', () => {
  it('goresan berurutan benar menyelesaikan aksara tanpa kesalahan', () => {
    const selesai = vi.fn();
    const { container } = render(<PapanTulis ch="二" data={DATA} mode="jiplak" ukuran={300} onSelesai={selesai} />);
    expect(screen.getByRole('status').textContent).toBe('Goresan 1 dari 2');
    expect(container.querySelectorAll('.goresan--bayang')).toHaveLength(2);
    gores(papan(), DATA.medians[0]!);
    expect(container.querySelectorAll('.goresan--tinta')).toHaveLength(1);
    gores(papan(), DATA.medians[1]!);
    expect(selesai).toHaveBeenCalledWith(0);
    expect(container.querySelectorAll('.goresan--jadi')).toHaveLength(2);
    expect(screen.getByRole('status').textContent).toBe('Selesai.');
  });

  it('urutan salah memerah sebentar, petunjuk muncul setelah 2 kali saat menjiplak, dan dihitung', () => {
    const selesai = vi.fn();
    const { container } = render(<PapanTulis ch="二" data={DATA} mode="jiplak" ukuran={300} onSelesai={selesai} />);
    gores(papan(), DATA.medians[1]!);
    expect(container.querySelector('.papan__jari--salah')).not.toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Belum tepat, coba lagi.');
    tunggu();
    expect(container.querySelector('.goresan__topeng')).toBeNull();
    gores(papan(), DATA.medians[1]!);
    tunggu();
    expect(container.querySelector('.goresan__topeng')).not.toBeNull();
    gores(papan(), DATA.medians[0]!);
    expect(container.querySelector('.goresan__topeng')).toBeNull();
    gores(papan(), DATA.medians[1]!);
    expect(selesai).toHaveBeenCalledWith(2);
  });

  it('dari ingatan: tanpa bayangan, petunjuk baru setelah 3 kali; sentuhan titik tidak dihitung', () => {
    const selesai = vi.fn();
    const { container } = render(<PapanTulis ch="二" data={DATA} mode="ingatan" ukuran={300} onSelesai={selesai} />);
    expect(container.querySelectorAll('.goresan--bayang')).toHaveLength(0);
    gores(papan(), [{ x: 100, y: 200 }, { x: 105, y: 200 }]);
    fireEvent.pointerUp(papan());
    for (let i = 0; i < 2; i++) { gores(papan(), DATA.medians[1]!); tunggu(); }
    expect(container.querySelector('.goresan__topeng')).toBeNull();
    gores(papan(), DATA.medians[1]!);
    tunggu();
    expect(container.querySelector('.goresan__topeng')).not.toBeNull();
  });
});
