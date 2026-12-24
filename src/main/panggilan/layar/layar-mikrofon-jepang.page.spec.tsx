// Tes Video Call Jepang dengan pengenal ucapan ASLI (`RecognitionService`) dan mesin peramban palsu yang meniru Safari:
// mikrofon dinyalakan dengan bahasa ja-JP, dilepas tiap giliran, dan panggilan tetap jalan. Juga diuji bila tidak ada
// ucapan sama sekali (layar tidak menggantung) dan bila ucapan salah (ditolak, lalu diulang).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from '@testing-library/react';
import { bukaAlamat, ketuk, majuWaktu, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { tulisanJepang } from '@base/helper/util/furigana.util';
import { RecognitionService, TUNGGU_SELESAI, type MesinPengenal, type PeristiwaHasil } from '@service/recognition.service';
import { LAMA_PIKIR } from './telepon.hook';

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

/** Sesi Jepang dengan mode dewasa (mikrofon boleh dipakai) dan pengenal ucapan asli. */
function sesiJepang() {
  const sesi = sesiUji({ recognizer: pengenal() });
  sesi.suara.suara.add('ja-JP');
  sesi.setLanguage('japanese');
  sesi.modes.chooseAdult();
  return sesi;
}

/** Kalimat tokoh yang tampil, tanpa bacaan ruby. */
function tulisanTampil(akar: HTMLElement): string {
  const hz = akar.querySelector('.telepon__hz')!.cloneNode(true) as HTMLElement;
  hz.querySelectorAll('rt').forEach((rt) => rt.remove());
  return hz.textContent ?? '';
}

describe('Video Call Jepang dengan pengenal ucapan asli (Safari)', () => {
  beforeEach(() => { mesin = []; });

  it('tiga giliran lewat mikrofon: tiap giliran memakai ja-JP, mikrofon dilepas, dan tokoh tetap menjawab', async () => {
    const sesi = sesiJepang();
    const { akar } = await bukaAlamat(sesi, '/panggilan/yui/ja-perkenalan');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    const jawaban = [
      'はじめまして。わたしはアンディです。',
      'わたしはインドネシア人です。',
      '十二歳です。',
    ];
    for (const [i, kalimat] of jawaban.entries()) {
      expect(tulisanTampil(akar)).not.toBe('');
      ketuk(akar.querySelector('.tombol-mik'));

      // Giliran ini mendengarkan dengan mesin baru, memakai bahasa Jepang.
      expect(mesin).toHaveLength(i + 1);
      const m = mesin[i]!;
      expect(m.lang).toBe('ja-JP');
      expect(m.dimulai).toBe(1);

      // Pelajar bicara, lalu mengetuk selesai. Safari tidak mengirim onend setelah stop.
      act(() => { m.bicara(tulisanJepang(kalimat)); });
      majuWaktu(1000);
      ketuk(akar.querySelector('.tombol-mik'));
      expect(m.dihentikan).toBe(1);
      majuWaktu(TUNGGU_SELESAI);
      await mikrotask();
      majuWaktu(LAMA_PIKIR);

      // Mikrofon dilepas, jawaban tercatat, dan tokoh bicara lagi.
      expect(m.dibatalkan).toBeGreaterThanOrEqual(1);
      expect(akar.querySelector('.telepon__jawabanmu')!.textContent).toContain(tulisanJepang(kalimat));
      act(() => { sesi.suara.selesaiBicara(); });
      expect(akar.querySelector('.tombol-mik')).not.toBeNull();
    }
    expect(mesin.every((m) => m.dimulai === 1 && m.dibatalkan >= 1)).toBe(true);
    expect(akar.textContent).not.toContain('Aku belum mendengar apa-apa');
  });

  it('ucapan yang jelas salah ditolak lewat mikrofon: ada koreksi dan tokoh meminta ulang', async () => {
    const sesi = sesiJepang();
    const { akar } = await bukaAlamat(sesi, '/panggilan/yui/ja-perkenalan');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    ketuk(akar.querySelector('.tombol-mik'));
    act(() => { mesin[0]!.bicara('はい、わかりました'); });
    majuWaktu(1000);
    ketuk(akar.querySelector('.tombol-mik'));
    majuWaktu(TUNGGU_SELESAI);
    await mikrotask();
    majuWaktu(LAMA_PIKIR);

    expect(akar.querySelector('.telepon__koreksi')!.textContent).toContain('Hampir');
    expect(tulisanTampil(akar)).toBe('うーん、もう一度言ってみてください。');
  });

  it('tidak ada ucapan sama sekali dan Safari diam: layar tidak menggantung, pesan muncul, dan bisa coba lagi', async () => {
    const sesi = sesiJepang();
    const { akar } = await bukaAlamat(sesi, '/panggilan/yui/ja-perkenalan');
    majuWaktu(1800);
    act(() => { sesi.suara.selesaiBicara(); });

    ketuk(akar.querySelector('.tombol-mik'));
    majuWaktu(10000);
    ketuk(akar.querySelector('.tombol-mik'));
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
});
