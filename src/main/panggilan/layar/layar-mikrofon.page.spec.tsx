// Tes Video Call dengan pengenal ucapan ASLI (`RecognitionService`) dan mesin peramban palsu yang meniru Safari:
// setelah diminta berhenti, mesin kadang tidak pernah mengirim `onend`. Yang diuji: giliran tetap berjalan, mikrofon
// dinyalakan lagi di tiap giliran dan dilepas sesudahnya, dan layar tidak menggantung bila tidak ada ucapan sama sekali.
// Tes ini menangkap bug "kadang bisa kadang tidak merespons" yang tidak terlihat di tes dengan pengenal palsu.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { bukaAlamat, ketuk, klik, majuWaktu, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { JEDA_DIAM, RecognitionService, TUNGGU_BICARA, TUNGGU_SELESAI, type MesinPengenal, type PeristiwaHasil } from '@service/recognition.service';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(async () => { vi.useRealTimers(); await tutupSemua(); });

/** Mesin peramban palsu. `stop` tidak mengirim `onend`, seperti yang terjadi di Safari (iPhone). */
class MesinSafari implements MesinPengenal {
  lang = '';
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((e: PeristiwaHasil) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  /** Berapa kali mikrofon dinyalakan, diminta berhenti, dan dilepas. */
  dimulai = 0;
  dihentikan = 0;
  dibatalkan = 0;
  start(): void { this.dimulai++; }
  stop(): void { this.dihentikan++; }
  abort(): void { this.dibatalkan++; }
  /** Pelajar mengucapkan sesuatu. */
  bicara(teks: string): void { this.onresult?.({ results: [[{ transcript: teks }]] }); }
}

/** Semua mesin yang pernah dibuat selama tes (satu per giliran). */
let mesin: MesinSafari[] = [];
const pengenal = (): RecognitionService => new RecognitionService(() => { const m = new MesinSafari(); mesin.push(m); return m; }, () => {});

/** Membiarkan promise yang menunggu hasil mikrofon berjalan sampai selesai. */
const mikrotask = (): Promise<void> => act(async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); });

describe('Video Call dengan pengenal ucapan asli (Safari)', () => {
  beforeEach(() => { mesin = []; });

  it('tiga giliran berturut-turut: tiap giliran mendengar, mikrofon dilepas, dan tokoh tetap menjawab', async () => {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    // Panggilan b1 berakhir sendiri setelah beberapa giliran; tes berhenti saat layar "Panggilan selesai" muncul.
    let giliran = 0;
    while (!akar.textContent?.includes('Panggilan selesai') && giliran < 10) {
      giliran++;
      klik(akar, 'Bantuan');
      const contoh = akar.querySelector('.telepon__contoh .hanzi')!.textContent!;
      ketuk(akar.querySelector('.tombol-mik'));

      // Giliran ini mendengarkan dengan mesin baru.
      expect(mesin).toHaveLength(giliran);
      const m = mesin[giliran - 1]!;
      expect(m.dimulai).toBe(1);

      // Pelajar bicara, lalu diam. Safari tidak mengirim onend setelah stop.
      act(() => { m.bicara(contoh); });
      majuWaktu(JEDA_DIAM);
      expect(m.dihentikan).toBe(1);
      majuWaktu(TUNGGU_SELESAI);
      await mikrotask();

      // Mikrofon dilepas, jawaban tercatat, dan tokoh bicara lagi.
      expect(m.dibatalkan).toBeGreaterThanOrEqual(1);
      expect(akar.querySelector('.telepon__jawabanmu')!.textContent).toContain(contoh);
      act(() => { sesi.suara.selesaiBicara(); });
      if (akar.textContent?.includes('Panggilan selesai')) break;
      expect(akar.querySelector('.tombol-mik')).not.toBeNull();
    }
    // Setiap giliran pelajar punya mesin sendiri dan dilepas; panggilan memang sampai selesai.
    expect(giliran).toBeGreaterThanOrEqual(2);
    expect(mesin).toHaveLength(giliran);
    expect(mesin.every((m) => m.dimulai === 1 && m.dibatalkan >= 1)).toBe(true);
    expect(akar.textContent).toContain('Panggilan selesai');
  });

  it('tidak ada ucapan sama sekali dan Safari diam: layar tidak menggantung, pesan muncul, dan bisa coba lagi', async () => {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    ketuk(akar.querySelector('.tombol-mik'));
    majuWaktu(TUNGGU_BICARA);
    majuWaktu(TUNGGU_SELESAI);
    await mikrotask();

    expect(mesin[0]!.dihentikan).toBe(1);
    expect(mesin[0]!.dibatalkan).toBeGreaterThanOrEqual(1);
    expect(akar.textContent).toContain('Aku belum mendengar apa-apa');
    // Masih bisa mencoba lagi.
    ketuk(akar.querySelector('.tombol-mik'));
    expect(mesin).toHaveLength(2);
    expect(mesin[1]!.dimulai).toBe(1);
  });

  it.each(['audio-capture', 'service-not-allowed'])('galat %s: pesan muncul, tombol mikrofon tetap ada dan bisa dipakai lagi', async (galat) => {
    const sesi = sesiUji({ recognizer: pengenal() });
    sesi.modes.chooseAdult();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    ketuk(akar.querySelector('.tombol-mik'));
    act(() => { mesin[0]!.onerror?.({ error: galat }); mesin[0]!.onend?.(); });
    await mikrotask();

    expect(akar.textContent).toContain('Mikrofon belum bisa dipakai');
    ketuk(akar.querySelector('.tombol-mik'));
    expect(mesin).toHaveLength(2);
  });
});
