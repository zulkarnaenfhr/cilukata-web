// Tirukan: rekam suara sendiri, putar, dan bersih-bersih mikrofon.
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ketuk } from '@base/helper/testing/main-soal.testing';
import { Tirukan } from './simak/tirukan.component';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function pasangPerekam(izin = true) {
  const matikan = vi.fn();
  class Perekam {
    state = 'inactive';
    mimeType = 'audio/mp4';
    ondataavailable: ((e: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start(): void { this.state = 'recording'; }
    stop(): void { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['x']) }); this.onstop?.(); }
  }
  vi.stubGlobal('MediaRecorder', Perekam);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: izin ? async () => ({ getTracks: () => [{ stop: matikan }] }) : async () => { throw new Error('ditolak'); } } });
  URL.createObjectURL = vi.fn(() => 'blob:suaraku');
  URL.revokeObjectURL = vi.fn();
  return { matikan };
}
const tombol = (nama: string) => screen.getByRole('button', { name: nama });
const tekan = async (nama: string): Promise<void> => { await act(async () => { ketuk(tombol(nama)); }); };

describe('tirukan', () => {
  it('tanpa perekam di browser tidak menampilkan apa pun', () => {
    vi.stubGlobal('MediaRecorder', undefined);
    expect(render(<Tirukan contoh={() => {}} />).container.innerHTML).toBe('');
  });

  it('merekam, mematikan mikrofon, lalu bisa membandingkan contoh dan suara sendiri', async () => {
    const { matikan } = pasangPerekam();
    const contoh = vi.fn();
    const { unmount } = render(<Tirukan contoh={contoh} />);
    await tekan('Tirukan');
    expect(matikan).not.toHaveBeenCalled();
    await tekan('Selesai merekam');
    expect(matikan).toHaveBeenCalledTimes(1);
    await tekan('Contoh');
    expect(contoh).toHaveBeenCalled();
    expect(tombol('Suaraku')).toBeTruthy();
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:suaraku');
  });

  it('pergi di tengah merekam tetap mematikan mikrofon; izin ditolak diberi tahu', async () => {
    const { matikan } = pasangPerekam();
    const t = render(<Tirukan contoh={() => {}} />);
    await tekan('Tirukan');
    t.unmount();
    expect(matikan).toHaveBeenCalledTimes(1);

    pasangPerekam(false);
    render(<Tirukan contoh={() => {}} />);
    await tekan('Tirukan');
    expect(screen.getByRole('alert').textContent).toBe('Mikrofon tidak bisa dipakai.');
  });
});
