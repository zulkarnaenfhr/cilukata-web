// Tes aplikasi utuh untuk bahasa tampilan: memilih di layar awal dan Profil, tersimpan, atribut lang, cadangan,
// dan layar utama dalam bahasa Inggris tanpa sisa teks Indonesia di antarmuka.
import { cssSemua } from '@base/helper/testing/css.testing';
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { pakaiBahasaTampilan } from '@base/helper/message/tampilan.message';
import { MemoryStorage } from '@base/security/storage.service';
import { buatCadangan, namaBerkasCadangan, periksaCadangan, teksCadangan } from '@service/backup.service';
import { act } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

afterEach(async () => { await tutupSemua(); pakaiBahasaTampilan('id'); });

/** Kata Indonesia yang tidak ada padanannya dalam ejaan Inggris. */
const INDONESIA = /(?<![\p{L}])(yang|dan|kamu|belum|tidak|bisa|untuk|dengan|pelajaran|selesai|mulai|dari|ini|itu|atau|sudah|lagi|buka|tutup|kata|soal|bahasa|latihan|ulangan|belajar|pilih|ketuk|bagian|kemajuan|terkunci)(?![\p{L}])/giu;

/** Semua teks yang dilihat atau dibacakan: isi, judul tab, dan atribut aksesibilitas. */
function teksLayar(akar: HTMLElement): string {
  const salinan = akar.cloneNode(true) as HTMLElement;
  // Yang sengaja tetap Indonesia: pilihan bahasa tampilan (dwibahasa), contoh pencarian, dan judul buku sumber.
  salinan.querySelectorAll('.pilih-tampilan, #profil-tampilan, .kamus__tips').forEach((e) => e.remove());
  const atribut = [...salinan.querySelectorAll('*')].flatMap((e) => ['aria-label', 'placeholder', 'title', 'alt', 'aria-valuetext'].map((a) => e.getAttribute(a) ?? ''));
  // Tiap elemen dipisah spasi supaya kata dari dua elemen tidak menyambung.
  const isi = [...salinan.querySelectorAll('*')].flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent));
  return [document.title, ...atribut, ...isi].join(' | ').replace(/"Bahasa (Mandarin|Inggris) dari Nol"/g, '').replace(/Bahasa tampilan/g, '');
}

const sisa = (akar: HTMLElement): string[] => teksLayar(akar).match(INDONESIA) ?? [];

/** Sesi berbahasa tampilan Inggris. */
function sesiInggris(pilihan: Parameters<typeof sesiUji>[0] = {}) {
  const sesi = sesiUji(pilihan);
  sesi.tampilan.pilih('en');
  return sesi;
}

describe('memilih bahasa tampilan', () => {
  it('pengunjung baru langsung melihat bahasa Indonesia; yang pernah memilih Inggris tetap Inggris', async () => {
    const storage = new MemoryStorage();
    const { akar } = await bukaAlamat(sesiUji({ storage, pengunjungBaru: true, bahasaBawaan: true }), '/peta');
    expect([akar.querySelector('h1')!.textContent, document.documentElement.lang]).toEqual(['Mau belajar gimana?', 'id']);
    await act(async () => { ketuk(akar.querySelector('button[lang="en"]')); });
    expect(sesiUji({ storage, pengunjungBaru: true, bahasaBawaan: true }).tampilan.bahasa).toBe('en');
  });

  it('di layar pilih mode: langsung berganti, lang ikut, dan tersimpan', async () => {
    const storage = new MemoryStorage();
    const { akar } = await bukaAlamat(sesiUji({ storage, pengunjungBaru: true }), '/peta');
    expect([akar.querySelector('h1')!.textContent, document.documentElement.lang]).toEqual(['Mau belajar gimana?', 'id']);
    await act(async () => { ketuk(akar.querySelector('button[lang="en"]')); });
    expect([akar.querySelector('h1')!.textContent, document.documentElement.lang, document.title]).toEqual(['How do you want to learn?', 'en', 'Choose mode - Cilukata']);
    expect(sisa(akar)).toEqual([]);
    expect(sesiUji({ storage, pengunjungBaru: true }).tampilan.bahasa).toBe('en');
  });

  it('di Profil: berganti tanpa membuat ulang halaman, tidak mengubah bahasa yang dipelajari', async () => {
    const sesi = sesiUji();
    const { akar } = await bukaAlamat(sesi, '/profil');
    const main = akar.querySelector('main');
    expect(akar.querySelector('#profil-bahasa')!.textContent).toBe('Bahasa yang dipelajari');
    await act(async () => { ketuk(akar.querySelector('button[lang="en"]')); });
    expect(akar.querySelector('main')).toBe(main);
    expect(akar.querySelector('#profil-bahasa')!.textContent).toBe('Language you are learning');
    expect([akar.querySelector('.profil__nama')!.textContent, sesi.progress.userName, sesi.language]).toEqual(['Learner', 'Pelajar', 'mandarin']);
    await act(async () => { ketuk(akar.querySelector('button[lang="id"]')); });
    expect(akar.querySelector('#profil-bahasa')!.textContent).toBe('Bahasa yang dipelajari');
  });

  it('atur ulang kemajuan tidak mengubah bahasa tampilan', () => {
    const sesi = sesiInggris();
    sesi.resetBelajar();
    expect(sesi.tampilan.bahasa).toBe('en');
  });
});

describe('cadangan', () => {
  it('memuat bahasa tampilan; cadangan lama tanpa kolom itu tidak mengubah apa pun', () => {
    const sesi = sesiInggris();
    const baru = periksaCadangan(teksCadangan(buatCadangan(sesi.progress.snapshot(), new Date(), undefined, sesi.tampilan.bahasa)));
    expect(baru.ok && baru.cadangan.tampilan).toBe('en');
    const lama = periksaCadangan(teksCadangan(buatCadangan(sesi.progress.snapshot())));
    expect(lama.ok && 'tampilan' in lama.cadangan).toBe(false);
    const aneh = periksaCadangan(teksCadangan({ ...buatCadangan(sesi.progress.snapshot()), tampilan: 'fr' as never }));
    expect(aneh.ok && 'tampilan' in aneh.cadangan).toBe(false);
    expect(namaBerkasCadangan(new Date(2026, 11, 22))).toBe('cilukata-backup-2026-12-22.json');
  });

  it('memulihkan dari berkas di Profil memakai bahasa tampilan cadangan', async () => {
    const sumber = sesiInggris();
    const isi = teksCadangan(buatCadangan(sumber.progress.snapshot(), new Date(), undefined, 'en'));
    const sesi = sesiUji();
    const { akar } = await bukaAlamat(sesi, '/profil');
    const masukan = akar.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(masukan, 'files', { value: [new File([isi], 'c.json', { type: 'application/json' })] });
    await act(async () => { masukan.dispatchEvent(new Event('change', { bubbles: true })); });
    await tunggu(50);
    await act(async () => { ketuk([...akar.querySelectorAll('button')].find((b) => b.textContent === 'Ya, ganti')); });
    await tunggu(10);
    expect(sesi.tampilan.bahasa).toBe('en');
    expect(akar.textContent).toContain('Progress restored from the backup file.');
  });
});

describe('layar utama dalam bahasa Inggris', () => {
  it('pencari sisa teks memang menemukan kata Indonesia di tampilan Indonesia', async () => {
    const { akar } = await bukaAlamat(sesiUji(), '/peta');
    expect(sisa(akar).length).toBeGreaterThan(10);
  });

  it.each([
    ['mandarin', '/peta'], ['mandarin', '/panggilan'], ['mandarin', '/kamus'], ['mandarin', '/menulis'], ['mandarin', '/profil'],
    ['mandarin', '/buku'], ['mandarin', '/kartu'], ['mandarin', '/ulangan'], ['mandarin', '/tes-penempatan'], ['mandarin', '/tidak-ada'],
    ['english', '/peta'], ['english', '/panggilan'], ['english', '/profil'], ['english', '/menulis'],
    ['japanese', '/panggilan'], ['japanese', '/profil'], ['japanese', '/menulis'],
  ] as const)('kursus %s, %s tanpa teks Indonesia', async (bahasa, alamat) => {
    const sesi = sesiInggris();
    sesi.modes.chooseAdult();
    sesi.setLanguage(bahasa);
    const { akar } = await bukaAlamat(sesi, alamat);
    await tunggu(30);
    expect(akar.querySelector('h1')).not.toBeNull();
    expect(sisa(akar)).toEqual([]);
  });

  it('peta: nama bagian, unit, dan pelajaran diterjemahkan; panel mulai memakai label Inggris', async () => {
    const sesi = sesiInggris();
    const bagian = (await sesi.course()).sections[0]!;
    expect((await bukaAlamat(sesi, '/peta')).akar.textContent).toContain('Part 1 · Foundations');
    expect((await bukaAlamat(sesi, `/peta/${bagian.id}`)).akar.textContent).toContain('The Four Tones');
    const { akar } = await bukaAlamat(sesi, `/unit/${bagian.units[0]!.id}`);
    await act(async () => { ketuk(akar.querySelector('[data-pelajaran]')); });
    expect(akar.querySelector('.unit__judul')!.textContent).toBe('Mandarin Sounds: Pinyin');
    expect(akar.querySelector('.mulai')!.textContent).toContain('Questions: ');
  });

  it('soal pelajaran: perintahnya Inggris, isi materinya tetap Indonesia', async () => {
    const sesi = sesiInggris();
    const kursus = await sesi.course();
    const pelajaran = kursus.sections[1]!.units[0]!.lessons[0]!;
    sesi.progress.jump(pelajaran);
    const { akar } = await bukaAlamat(sesi, `/pelajaran/${pelajaran.id}`);
    await tunggu(30);
    const petunjuk = akar.querySelector('.soal__petunjuk, h2')!.textContent!;
    expect(petunjuk).not.toMatch(INDONESIA);
    expect(akar.textContent).toContain('Next');
  });
});

describe('tata letak teks Inggris', () => {
  it('pilihan bahasa tidak melebar di Profil, dan kata "Indonesian" tidak terbelah di kiat kamus', () => {
    const css = cssSemua();
    expect(css).toMatch(/\.pilih-tampilan\s*\{[^}]*align-self:\s*center/);
    expect(css).toMatch(/\.kamus__tip dt\s*\{[^}]*width:\s*96px/);
  });
});
