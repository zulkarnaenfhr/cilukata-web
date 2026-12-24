// Bagian Menyimak (ketiga bahasa): daftar percakapan, pemutar beranimasi, kuis, dan tanda sudah disimak.
import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { AppLanguage } from '@base/entity/app-language.model';
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { berkasUji, sesiUji } from '@base/helper/testing/sesi.testing';
import { daftarCerita } from '@base/helper/util/menyimak.util';
import { suaraPembicara } from '@base/helper/util/suara.util';

afterEach(tutupSemua);

function sesiBahasa(bahasa: AppLanguage) {
  const sesi = sesiUji({ fetcher: (url) => Promise.resolve(berkasUji(url)) });
  sesi.suara.suara.add('ja-JP');
  sesi.setLanguage(bahasa);
  return sesi;
}

const AWALAN = { mandarin: 'zh', english: 'en', japanese: 'ja' } as const;
const selesaiBicara = (sesi: ReturnType<typeof sesiBahasa>): void => { act(() => sesi.suara.selesaiBicara()); };
const tombol = (nama: string | RegExp) => screen.getByRole('button', { name: nama });

describe('menyimak', () => {
  it('setiap bahasa punya percakapan dengan id unik', () => {
    for (const bahasa of ['mandarin', 'english', 'japanese'] as const) {
      const cerita = daftarCerita(materiNyata(bahasa));
      expect(cerita.length, bahasa).toBeGreaterThan(20);
      expect(new Set(cerita.map((c) => c.id)).size, bahasa).toBe(cerita.length);
    }
  });

  it('dibuka dari peta', async () => {
    const { akar } = await bukaAlamat(sesiBahasa('mandarin'), '/peta');
    expect(akar.querySelector('a[href="#/menyimak"]')).toBeTruthy();
  });

  it.each(['mandarin', 'english', 'japanese'] as const)('%s: diputar baris demi baris dengan suara pembicaranya, teks tersembunyi, lalu kuis dan tanda selesai', async (bahasa) => {
    const sesi = sesiBahasa(bahasa);
    const { akar } = await bukaAlamat(sesi, '/menyimak');
    const tautan = akar.querySelector<HTMLAnchorElement>('a.simak-daftar__cerita')!;
    const alamat = tautan.getAttribute('href')!.slice(1);
    const layar = (await bukaAlamat(sesi, alamat)).akar;
    const id = decodeURIComponent(alamat.split('/').at(-1)!);
    const cerita = daftarCerita(await sesi.course()).find((c) => c.id === id)!;

    expect(layar.querySelectorAll('.tokoh').length).toBeGreaterThan(1);
    const terbaca = (): string => [...layar.querySelectorAll('.simak__ucapan')].map((e) => e.textContent).join(' ');
    expect(terbaca()).not.toContain(cerita.baris[0]!.id);
    expect(terbaca()).not.toContain(cerita.baris[0]!.hz);

    ketuk(tombol('Putar percakapan'));
    for (const [i, baris] of cerita.baris.entries()) {
      expect(sesi.suara.catatan.at(-1), `baris ${i}`).toContain('speak:');
      expect(sesi.suara.suaraTokoh).toBe(`${AWALAN[bahasa]}-${suaraPembicara(baris.speaker)}`);
      expect(layar.querySelectorAll('.tokoh[data-bicara="ya"]')).toHaveLength(1);
      selesaiBicara(sesi);
    }
    expect(layar.querySelectorAll('.tokoh[data-bicara="ya"]')).toHaveLength(0);
    expect(tombol('Tes dengar')).toBeTruthy();

    ketuk(tombol('Tampilkan teks'));
    expect(terbaca()).toContain(cerita.baris[0]!.hz);
    ketuk(tombol('Arti'));
    expect(terbaca()).toContain(cerita.baris[0]!.id);

    const daftar = (await bukaAlamat(sesi, '/menyimak')).akar;
    expect(daftar.querySelector('a.simak-daftar__cerita')!.textContent).toContain('Sudah disimak');
    expect(sesi.progress.xp).toBe(5);
  });

  it('pergi dari halaman menghentikan suara; percakapan yang tidak ada ditolak', async () => {
    const sesi = sesiBahasa('english');
    const { akar } = await bukaAlamat(sesi, '/menyimak');
    await bukaAlamat(sesi, akar.querySelector<HTMLAnchorElement>('a.simak-daftar__cerita')!.getAttribute('href')!.slice(1));
    ketuk(tombol('Putar percakapan'));
    await bukaAlamat(sesi, '/menyimak/ngawur');
    expect(sesi.suara.catatan.at(-1)).toBe('stop');
    expect(screen.getByRole('heading', { name: 'Percakapan tidak ditemukan' })).toBeTruthy();
  });
});
