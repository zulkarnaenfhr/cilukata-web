// Tes halaman detail aksara (K10): goresan, fakta aksara, komponen yang bisa dibuka, dan aksara yang tidak ada.
import { bukaAlamat, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji } from '@base/helper/testing/sesi.testing';
import { alamatHuruf } from '@base/helper/util/alamat-kamus.util';
import { kamusNyata } from '@base/helper/testing/kamus.testing';
import type { DaftarHuruf } from '@base/entity/kamus.model';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { asalUsul } from './huruf.page';

afterEach(tutupSemua);

describe('detail aksara', () => {
  it('menampilkan animasi goresan, pinyin, jumlah goresan, radikal, komponen, dan kata yang memuatnya', async () => {
    const { akar } = await bukaAlamat(sesiUji(), alamatHuruf('好'));
    await waitFor(() => expect(screen.getByRole('img', { name: 'Urutan goresan 好, 6 goresan' })).toBeTruthy(), { timeout: 3000 });
    expect(akar.querySelector('h1')!.textContent).toBe('好');
    expect(akar.querySelectorAll('.goresan--bayang, .goresan--tinta')).toHaveLength(6);
    expect(screen.getByText('Jumlah goresan').nextElementSibling!.textContent).toBe('6');
    expect([...akar.querySelectorAll('a.keping')].map((a) => a.textContent)).toContain('子');
    expect(screen.getByRole('heading', { name: 'Kata dengan 好' })).toBeTruthy();
    expect(akar.querySelectorAll('.baris-kata').length).toBeGreaterThan(5);
  });

  it('aksara yang disembunyikan di Mode Anak memberi keterangan', async () => {
    const ch = [...((await kamusNyata('kamus/daftar-huruf.json')) as DaftarHuruf).anakTersembunyi][0]!;
    const { akar } = await bukaAlamat(sesiUji(), alamatHuruf(ch));
    await waitFor(() => expect(akar.querySelector('h1')!.textContent).toBe('Kata ini tidak ada'), { timeout: 3000 });
  });

  it('asal-usul dirangkai dari jenis, makna, dan bunyi; kosong bila tidak diketahui', () => {
    const dasar = { ch: '妈', py: 'mā', strokeCount: 6 };
    expect(asalUsul({ ...dasar, etype: 'pictophonetic', semantic: '女', phonetic: '马' })).toBe('Fonetik-semantik · makna dari 女 · bunyi dari 马');
    expect(asalUsul(dasar)).toBe('');
  });
});
