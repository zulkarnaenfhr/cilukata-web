// Tes halaman Kamus (K10): mencari, keadaan kosong dan gagal, Mode Anak, kata kunci diingat, kamus Inggris, dan kamus Jepang.
// Lewat aplikasi lengkap dengan potongan kamus nyata.
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { berkasUji, sesiUji } from '@base/helper/testing/sesi.testing';
import { kamusNyata } from '@base/helper/testing/kamus.testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

afterEach(tutupSemua);

/** Mengetik di kotak pencarian. */
const ketik = (teks: string): void => { fireEvent.change(screen.getByRole('searchbox'), { target: { value: teks } }); };
/** Menunggu daftar hasil yang memuat tulisan `simp`. */
const hasil = async (simp: string): Promise<HTMLElement> => waitFor(() => {
  const daftar = screen.getByRole('list', { name: 'Hasil pencarian' });
  within(daftar).getAllByText(simp, { selector: '.baris-kata__simp' });
  return daftar;
}, { timeout: 3000 });

describe('Kamus Mandarin', () => {
  it('halaman awal berisi tips dan sumber data; judul tab dan navigasi menandai Kamus', async () => {
    const { akar } = await bukaAlamat(sesiUji(), '/kamus');
    expect(document.title).toBe('Kamus - Cilukata');
    expect(akar.querySelector('h1')!.textContent).toBe('Kamus');
    expect(screen.getByRole('link', { name: 'Kamus' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('Tips mencari')).toBeTruthy();
    expect(screen.getByText(/CC-CEDICT/)).toBeTruthy();
  });

  it('mencari dengan pinyin lalu membuka detail kata, dan kata kunci masih ada saat kembali', async () => {
    const sesi = sesiUji();
    await bukaAlamat(sesi, '/kamus');
    ketik('xuesheng');
    const daftar = await hasil('学生');
    const tautan = within(daftar).getAllByRole('link')[0]!;
    expect(tautan.getAttribute('href')).toContain('#/kamus/kata/');
    await bukaAlamat(sesi, '/kamus');
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('xuesheng');
  });

  it('pindah ke halaman lain lalu kembali ke Kamus: kolom kosong, tidak menyimpan teks lama', async () => {
    const sesi = sesiUji();
    await bukaAlamat(sesi, '/kamus');
    ketik('猫');
    await hasil('猫');
    ketuk(screen.getByRole('link', { name: 'Profil' }));
    await waitFor(() => expect(screen.queryByRole('searchbox')).toBeNull());
    await bukaAlamat(sesi, '/kamus');
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
    ketik('猫');
    await hasil('猫');
  });

  it('tanpa hasil menawarkan mencari kata lain', async () => {
    await bukaAlamat(sesiUji(), '/kamus');
    ketik('qqqqzzzz');
    await waitFor(() => expect(screen.getByText('Belum ketemu. Coba ejaan lain.')).toBeTruthy(), { timeout: 3000 });
    ketuk(screen.getByRole('button', { name: 'Cari kata lain' }));
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
  });

  it('gagal memuat memberi keterangan dan bisa dicoba lagi', async () => {
    let putus = true;
    const sesi = sesiUji({ fetcher: (url) => (putus ? Promise.reject(new Error('putus')) : kamusNyata(url)) });
    await bukaAlamat(sesi, '/kamus');
    ketik('谢谢');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Kamus belum bisa dimuat'), { timeout: 3000 });
    putus = false;
    ketuk(screen.getByRole('button', { name: 'Coba lagi' }));
    await hasil('谢谢');
  });

  it('Mode Anak (bawaan) tidak menampilkan kata yang disembunyikan; Mode Dewasa menampilkannya', async () => {
    const sesi = sesiUji();
    await bukaAlamat(sesi, '/kamus');
    ketik('交媾');
    await waitFor(() => expect(screen.queryByText('Mencari...')).toBeNull(), { timeout: 3000 });
    expect(screen.queryByText('交媾', { selector: '.baris-kata__simp' })).toBeNull();
    sesi.modes.chooseAdult();
    await bukaAlamat(sesi, '/kamus');
    await hasil('交媾');
  });
});

describe('Kamus Inggris', () => {
  it('daftar kosakata materi bisa dicari dan dibacakan; tidak ada tab Menulis', async () => {
    const sesi = sesiUji();
    sesi.setLanguage('english');
    await bukaAlamat(sesi, '/kamus');
    await waitFor(() => screen.getByRole('list', { name: 'Hasil pencarian' }), { timeout: 3000 });
    expect(document.querySelector('h1')!.textContent).toBe('Kamus Inggris');
    expect(screen.queryByRole('link', { name: 'Menulis' })).toBeNull();
    const semua = screen.getAllByRole('button', { name: 'Putar audio' }).length;
    ketik('hello');
    const sesudah = screen.getAllByRole('button', { name: 'Putar audio' });
    expect(sesudah.length).toBeLessThan(semua);
    ketuk(sesudah[0]);
    expect(sesi.suara.catatan.at(-1)).toMatch(/^speak:.*[Hh]ello/);
  });
});

describe('Kamus Jepang', () => {
  /** Membuka kamus Jepang dengan sesi bahasa Jepang (Mode Anak bawaan). */
  const bukaJepang = async (sesi = sesiUji()) => {
    sesi.setLanguage('japanese');
    return bukaAlamat(sesi, '/kamus');
  };
  /** Menunggu daftar hasil yang memuat tulisan `tulisan` (kata Jepang). */
  const hasilJepang = async (tulisan: string): Promise<HTMLElement> => waitFor(() => {
    const daftar = screen.getByRole('list', { name: 'Hasil pencarian' });
    within(daftar).getAllByText(tulisan, { selector: '.kamus__kata' });
    return daftar;
  }, { timeout: 3000 });

  it('halaman awal: judul Kamus, sumber data JMdict, dan tautan kartu hafalan; tanpa keterangan "belum ada"', async () => {
    const { akar } = await bukaJepang();
    expect(akar.querySelector('h1')!.textContent).toBe('Kamus');
    expect(screen.queryByText(/belum ada/)).toBeNull();
    expect(screen.getByText(/JMdict/)).toBeTruthy();
    expect(document.querySelector('a[href="#/kartu"]')).not.toBeNull();
  });

  it('mencari kana, romaji, kanji, dan arti menemukan kata yang sama; hasil menampilkan kana dan arti Indonesia', async () => {
    const sesi = sesiUji();
    await bukaJepang(sesi);
    for (const kunci of ['がくせい', 'gakusei', '学', 'pelajar']) {
      ketik(kunci);
      const daftar = await hasilJepang('学生');
      expect(within(daftar).getByText('がくせい', { selector: '.kamus__baca' })).toBeTruthy();
      expect(within(daftar).getByText('pelajar')).toBeTruthy();
    }
  });

  it('ikon suara membacakan bacaan kana dengan bahasa Jepang (ja-JP)', async () => {
    const sesi = sesiUji();
    await bukaJepang(sesi);
    ketik('gakusei');
    const daftar = await hasilJepang('学生');
    fireEvent.click(within(daftar).getAllByRole('button', { name: 'Putar audio' })[0]!);
    expect(sesi.suara.catatan.at(-1)).toBe('speak:がくせい');
    expect(sesi.suara.bahasaTerakhir).toBe('ja-JP');
  });

  it('Mode Anak menyembunyikan kata yang tidak pantas, Mode Dewasa menampilkannya', async () => {
    const sesi = sesiUji();
    await bukaJepang(sesi);
    ketik('ビール');
    await waitFor(() => expect(screen.queryByText('Mencari...')).toBeNull(), { timeout: 3000 });
    expect(screen.queryByText('ビール', { selector: '.kamus__kata' })).toBeNull();
    sesi.modes.chooseAdult();
    await bukaAlamat(sesi, '/kamus');
    await hasilJepang('ビール');
  });

  it('tanpa hasil menampilkan pesan kosong dan tombol cari kata lain', async () => {
    await bukaJepang();
    ketik('zzqxwv');
    await waitFor(() => expect(screen.getByText('Belum ketemu. Coba ejaan lain.')).toBeTruthy(), { timeout: 3000 });
    ketuk(screen.getByRole('button', { name: 'Cari kata lain' }));
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('');
  });

  it('gagal memuat memberi keterangan dan bisa dicoba lagi', async () => {
    let putus = true;
    const sesi = sesiUji({ fetcher: (url) => (putus ? Promise.reject(new Error('putus')) : Promise.resolve(berkasUji(url))) });
    await bukaJepang(sesi);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Kamus bahasa Jepang belum bisa dimuat'), { timeout: 3000 });
    putus = false;
    ketuk(screen.getByRole('button', { name: 'Coba lagi' }));
    await waitFor(() => screen.getByRole('searchbox'), { timeout: 3000 });
    ketik('gakusei');
    await hasilJepang('学生');
  });
});
