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
/** Peristiwa penunjuk dengan `pointerId` (jsdom tidak punya `PointerEvent`). */
const sentuh = (jenis: string, id: number, x: number, y: number): void => {
  const e = new MouseEvent(jenis, { bubbles: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(e, 'pointerId', { value: id });
  fireEvent(papan(), e);
};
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

  it('papan yang diperkecil dan bergeser (ponsel miring) tetap memetakan goresan dengan benar', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 40, top: 60, width: 232, height: 232, right: 272, bottom: 292, x: 40, y: 60, toJSON: () => ({}) });
    const selesai = vi.fn();
    render(<PapanTulis ch="二" data={DATA} mode="ingatan" ukuran={300} onSelesai={selesai} />);
    for (const garis of DATA.medians) gores(papan(), garis.map((t) => ({ x: 40 + t.x * 232 / 1024, y: 60 + t.y * 232 / 1024 })));
    expect(selesai).toHaveBeenCalledWith(0);
  });

  it('jari atau telapak kedua diabaikan selama satu goresan', () => {
    const { container } = render(<PapanTulis ch="二" data={DATA} mode="jiplak" ukuran={300} onSelesai={vi.fn()} />);
    sentuh('pointerdown', 1, 100, 200);
    sentuh('pointermove', 1, 400, 200);
    sentuh('pointerdown', 2, 900, 950);
    sentuh('pointermove', 2, 920, 990);
    sentuh('pointerup', 2, 920, 990);
    sentuh('pointerdown', 3, 50, 900);
    sentuh('pointercancel', 3, 50, 900);
    sentuh('pointermove', 1, 800, 200);
    sentuh('pointerup', 1, 800, 200);
    expect(container.querySelectorAll('.goresan--tinta')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toBe('Goresan 2 dari 2');
  });

  it('penunjuk yang hilang tanpa diangkat tidak mengunci papan', () => {
    const { container } = render(<PapanTulis ch="二" data={DATA} mode="jiplak" ukuran={300} onSelesai={vi.fn()} />);
    sentuh('pointerdown', 1, 100, 200);
    sentuh('lostpointercapture', 1, 100, 200);
    sentuh('pointerdown', 2, 100, 200);
    sentuh('pointermove', 2, 800, 200);
    sentuh('pointerup', 2, 800, 200);
    expect(container.querySelectorAll('.goresan--tinta')).toHaveLength(1);
  });

  it('median yang rusak (sangat pendek) tidak dibuang sebagai sentuhan', () => {
    const selesai = vi.fn();
    const rusak = { outlines: ['M0 0Z'], medians: [[{ x: 453, y: 355 }, { x: 446, y: 360 }]] };
    render(<PapanTulis ch="二" data={rusak} mode="jiplak" ukuran={300} onSelesai={selesai} />);
    gores(papan(), rusak.medians[0]!);
    expect(selesai).toHaveBeenCalledWith(0);
  });

  it('goresan yang dimulai saat tinta merah masih tampil tetap dinilai, dan jadwal lama tidak mengganggu', () => {
    const { container } = render(<PapanTulis ch="二" data={DATA} mode="jiplak" ukuran={300} onSelesai={vi.fn()} />);
    const lewat = (md: number): void => { act(() => { vi.advanceTimersByTime(md); }); };
    const merah = (): Element | null => container.querySelector('.papan__jari--salah');
    gores(papan(), DATA.medians[1]!);
    lewat(200);
    gores(papan(), DATA.medians[1]!);
    lewat(200);
    expect(merah()).not.toBeNull();
    // Goresan benar langsung sesudah salah: tinta merah hilang dan goresannya diterima.
    gores(papan(), DATA.medians[0]!);
    expect(merah()).toBeNull();
    expect(container.querySelectorAll('.goresan--tinta')).toHaveLength(1);
    // Jadwal lama tidak menghapus goresan yang sedang dibuat.
    sentuh('pointerdown', 1, 100, 800);
    sentuh('pointermove', 1, 400, 800);
    lewat(500);
    expect(container.querySelector('.papan__jari')).not.toBeNull();
    expect(container.querySelector('.goresan__topeng')).toBeNull();
  });
});
