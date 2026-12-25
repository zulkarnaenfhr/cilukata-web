// Tes layar telepon Video Call (T30): berdering, giliran bicara, jawab (pilih, ketik, suara), babak cerita, ringkasan,
// XP, Mode Anak tanpa mikrofon, dan alamat yang tidak sah. Dijalankan lewat aplikasi lengkap dengan data nyata.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bukaAlamat, ketuk, klik, majuWaktu, tombolBerteks, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { cssMedia, cssSemua } from '@base/helper/testing/css.testing';
import { PengenalPalsu, sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { act, fireEvent, within } from '@testing-library/react';
import { LAMA_PIKIR, LAMA_SENANG } from './telepon.hook';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(async () => { vi.useRealTimers(); await tutupSemua(); });

type Sesi = ReturnType<typeof sesiUji>;

/** Menirukan mesin suara yang selesai membaca, sehingga giliran pindah ke pelajar. */
const selesaiBicara = (sesi: Sesi): void => { act(() => { sesi.suara.selesaiBicara(); }); };

/** Membuka alamat telepon dan melewati nada dering serta ucapan pertama. */
async function telepon(sesi: Sesi, alamat: string): Promise<HTMLElement> {
  const { akar } = await bukaAlamat(sesi, alamat);
  majuWaktu(1800);
  selesaiBicara(sesi);
  return akar;
}

/** Kalimat tokoh yang sedang tampil. */
const ucapan = (akar: HTMLElement): string => akar.querySelector('.telepon__hz')?.textContent ?? '';

/** Mengetik jawaban lalu mengirimnya. */
function ketik(akar: HTMLElement, teks: string): void {
  if (!akar.querySelector('.telepon__kolom')) klik(akar, 'Ketik');
  fireEvent.change(akar.querySelector('.telepon__kolom')!, { target: { value: teks } });
  fireEvent.submit(akar.querySelector('.telepon__form')!);
  majuWaktu(LAMA_PIKIR);
}

/** Menjawab dengan contoh pertama. */
function pakaiContoh(akar: HTMLElement): void {
  if (!akar.querySelector('.telepon__contoh')) klik(akar, 'Bantuan');
  klik(akar.querySelector('.telepon__contoh')!, 'Pakai');
  majuWaktu(LAMA_PIKIR);
}

/** Menjawab dengan contoh sampai layar giliran hilang (babak selesai atau panggilan usai). */
function sampaiSelesai(sesi: Sesi, akar: HTMLElement): number {
  let jawaban = 0;
  while (akar.querySelector('.telepon__hz') && !akar.querySelector('.ringkasan, .jeda') && jawaban < 30) {
    pakaiContoh(akar);
    jawaban++;
    selesaiBicara(sesi);
  }
  return jawaban;
}

describe('layar telepon: berdering dan giliran', () => {
  it('berdering menyebut nama dan topik, lalu kalimat pertama dibacakan santai', async () => {
    const sesi = sesiUji();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    expect(akar.querySelector('h1')!.textContent).toBe('Li Na · 李娜');
    expect(document.title).toBe('Panggilan Li Na - Cilukata');
    expect(akar.textContent).toContain('Memanggil…');
    expect(sesi.suara.catatan.filter((c) => c.startsWith('speak:'))).toEqual([]);
    majuWaktu(1800);
    expect(sesi.suara.catatan).toContain(`speak:${ucapan(akar)}`);
    expect(sesi.suara.santai).toBe(true);
    expect(akar.querySelector('.tokoh')!.getAttribute('data-bicara')).toBe('ya');
    expect(tombolBerteks(akar, 'Bantuan')!.disabled).toBe(true);
    selesaiBicara(sesi);
    expect(akar.querySelector('.tokoh')!.getAttribute('data-bicara')).toBe('tidak');
    expect(tombolBerteks(akar, 'Bantuan')!.disabled).toBe(false);
    expect(akar.textContent).toContain('Skenario');
  });

  it('fokus tidak hilang saat tersambung dan sesudah menjawab (pembaca layar dan keyboard)', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    expect(document.activeElement).toBe(akar.querySelector('h1'));
    klik(akar, 'Bantuan');
    const pakai = tombolBerteks(akar, 'Pakai')!;
    pakai.focus();
    ketuk(pakai);
    selesaiBicara(sesi);
    expect(document.activeElement).toBe(akar.querySelector('h1'));
  });

  it('tiap giliran baru digulir sampai kartu ucapannya terlihat (layar pendek)', async () => {
    const gulir = vi.fn();
    // jsdom tidak punya `scrollIntoView`.
    Element.prototype.scrollIntoView = gulir;
    try {
      const sesi = sesiUji();
      const akar = await telepon(sesi, '/panggilan/lina/b1');
      expect(gulir.mock.contexts.at(-1)).toBe(akar.querySelector('.telepon__kartu'));
      expect(gulir).toHaveBeenLastCalledWith({ block: 'nearest' });
      const sebelum = gulir.mock.calls.length;
      pakaiContoh(akar);
      expect(gulir.mock.calls.length).toBe(sebelum + 1);
      expect(gulir.mock.contexts.at(-1)).toBe(akar.querySelector('.telepon__kartu'));
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  it('tokoh tetap tampil di layar pendek: panggungnya mengecil, tidak disembunyikan', () => {
    const pendek = cssMedia(cssSemua(), '(max-height: 700px)');
    expect(pendek).not.toMatch(/\.telepon__panggung\s*\{[^}]*display:\s*none/);
    expect(pendek).toMatch(/\.telepon__panggung\s*\{[^}]*flex-basis/);
  });

  it('akhiri saat berdering kembali ke daftar tanpa menambah apa pun', async () => {
    const sesi = sesiUji();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    klik(akar, 'Akhiri');
    await act(async () => {});
    expect(window.location.hash).toBe('#/panggilan');
    expect(sesi.progress.callDone('b1')).toBe(false);
  });

  it('suara yang tidak pernah selesai tetap diteruskan sesudah perkiraan lamanya', async () => {
    const sesi = sesiUji();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    majuWaktu(40_000);
    expect(tombolBerteks(akar, 'Bantuan')!.disabled).toBe(false);
  });

  it('teks dan arti bisa disembunyikan; pinyin mengikuti pengaturan', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    expect(akar.querySelector('.telepon__py')!.textContent).not.toBe('');
    expect(akar.querySelector('.telepon__id')!.textContent).not.toBe('');
    klik(akar, 'Arti');
    expect(akar.querySelector('.telepon__id')).toBeNull();
    klik(akar, 'Teks');
    expect(akar.querySelector('.telepon__hz')).toBeNull();
    expect(tombolBerteks(akar, 'Teks')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('suara dimatikan: tidak ada yang dibacakan dan giliran tetap jalan', async () => {
    const sesi = sesiUji();
    sesi.userListeningOff = true;
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(1800);
    majuWaktu(600);
    expect(sesi.suara.catatan.filter((c) => c.startsWith('speak:'))).toEqual([]);
    expect(tombolBerteks(akar, 'Bantuan')!.disabled).toBe(false);
    expect(akar.querySelector('.telepon__hz')).not.toBeNull();
  });
});

describe('layar telepon: menjawab', () => {
  it('jawaban yang cocok memajukan naskah, tampil sebagai jawabanmu, dan dihitung belajar', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    const pertama = ucapan(akar);
    klik(akar, 'Bantuan');
    const contoh = akar.querySelector('.telepon__contoh .hanzi')!.textContent!;
    pakaiContoh(akar);
    expect(akar.querySelector('.telepon__jawabanmu')!.textContent).toContain(contoh);
    expect(ucapan(akar)).not.toBe(pertama);
    expect(sesi.progress.streak).toBe(1);
    expect(akar.querySelector('.telepon__contoh')).toBeNull();
  });

  it('suara yang selesai seketika tetap menutup contoh jawaban giliran sebelumnya', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    sesi.suara.speak = (_teks, opsi) => { opsi?.selesai?.(); };
    pakaiContoh(akar);
    expect(akar.querySelector('.telepon__jawabanmu')).not.toBeNull();
    expect(akar.querySelector('.telepon__contoh')).toBeNull();
  });

  it('jawaban kosong diberi tahu dan tidak memajukan; yang meleset dikoreksi', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    ketik(akar, '   ');
    expect(akar.textContent).toContain('Jawabannya masih kosong');
    ketik(akar, '香蕉');
    selesaiBicara(sesi);
    expect(akar.querySelector('.telepon__koreksi')!.textContent).not.toBe('');
  });

  it('Mode Anak: tanpa mikrofon sama sekali, ketikan langsung terbuka dan dibatasi 200 huruf', async () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiUji({ recognizer: pengenal });
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    expect(akar.querySelector('.tombol-mik')).toBeNull();
    expect(akar.querySelector<HTMLInputElement>('.telepon__kolom')!.maxLength).toBe(200);
    expect(pengenal.mulai).toEqual([]);
  });

  it('Mode Dewasa: jawab lewat suara dalam bahasa kursus', async () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiUji({ recognizer: pengenal });
    sesi.modes.chooseAdult();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    klik(akar, 'Bantuan');
    const contoh = akar.querySelector('.telepon__contoh .hanzi')!.textContent!;
    ketuk(akar.querySelector('.tombol-mik'));
    expect(pengenal.mulai).toEqual(['zh-CN']);
    act(() => { pengenal.teksSementara('ni'); });
    expect(akar.textContent).toContain('ni');
    await act(async () => { pengenal.selesaikan({ status: 'ok', heard: [contoh] }); });
    expect(akar.querySelector('.telepon__jawabanmu')!.textContent).toContain(contoh);
  });

  it('mikrofon tidak terdengar atau ditolak: diberi tahu, dan bisa tetap mengetik', async () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiUji({ recognizer: pengenal });
    sesi.modes.chooseAdult();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    ketuk(akar.querySelector('.tombol-mik'));
    await act(async () => { pengenal.selesaikan({ status: 'tidakAda' }); });
    expect(akar.textContent).toContain('Aku belum mendengar apa-apa');
    ketuk(akar.querySelector('.tombol-mik'));
    await act(async () => { pengenal.selesaikan({ status: 'ditolak' }); });
    expect(akar.textContent).toContain('Mikrofon tidak diizinkan');
    expect(akar.querySelector('.tombol-mik')).toBeNull();
    expect(akar.querySelector('.telepon__kolom')).not.toBeNull();
  });

  it('putar ulang dan tombol suara di Bantuan mematikan mikrofon dulu, baru membunyikan suara', async () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiUji({ recognizer: pengenal });
    sesi.modes.chooseAdult();
    const akar = await telepon(sesi, '/panggilan/lina/b1');

    ketuk(akar.querySelector('.tombol-mik'));
    sesi.suara.catatan.length = 0;
    klik(akar, 'Putar ulang');
    expect(pengenal.dibatalkan).toBe(1);
    expect(akar.querySelector('.tombol-mik')!.getAttribute('data-merekam')).toBe('tidak');
    expect(sesi.suara.catatan.at(-1)).toBe(`speak:${ucapan(akar)}`);

    ketuk(akar.querySelector('.tombol-mik'));
    klik(akar, 'Bantuan');
    ketuk(akar.querySelector('.telepon__contoh .tombol-suara'));
    expect(pengenal.dibatalkan).toBe(2);
    expect(akar.querySelector('.tombol-mik')!.getAttribute('data-merekam')).toBe('tidak');
    expect(sesi.suara.catatan.at(-1)).toMatch(/^speak:/);
  });

  it('ucapan memakai suara rekaman tokoh; "Pelan-pelan" mengulang dengan lambat', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    expect(sesi.suara.suaraTokoh).toBe('zh-w');
    klik(akar, 'Pelan-pelan');
    expect(sesi.suara.catatan.at(-1)).toBe(`pelan:${ucapan(akar)}`);
    expect(sesi.suara.suaraTokoh).toBe('zh-w');
  });

  it('obrolan bebas Mandarin berlabel Obrolan dan menerima jawaban apa pun', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    const akar = await telepon(sesi, '/panggilan/panda/free');
    expect(akar.textContent).toContain('Obrolan');
    const pertama = ucapan(akar);
    ketik(akar, '我很好');
    expect(ucapan(akar)).not.toBe(pertama);
  });
});

describe('layar telepon: selesai', () => {
  it('naskah sampai habis: ringkasan, topik tercatat selesai, XP masuk sekali begitu ringkasan tampil', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    const jawaban = sampaiSelesai(sesi, akar);
    const ringkasan = akar.querySelector<HTMLElement>('.ringkasan')!;
    expect(ringkasan.querySelector('h1')!.textContent).toBe('Panggilan selesai.');
    expect(document.activeElement).toBe(ringkasan.querySelector('h1'));
    expect(ringkasan.textContent).toContain('再见！ Zàijiàn!');
    expect(ringkasan.textContent).toContain(`${jawaban} jawaban`);
    expect(ringkasan.textContent).toContain(`+${Math.min(30, jawaban * 3)} poin`);
    expect(sesi.progress.callDone('b1')).toBe(true);
    expect(sesi.progress.xp).toBe(Math.min(30, jawaban * 3));
    const selesai = tombolBerteks(akar, 'Selesai')!;
    ketuk(selesai);
    ketuk(selesai);
    await act(async () => {});
    expect(sesi.progress.xp).toBe(Math.min(30, jawaban * 3));
    expect(window.location.hash).toBe('#/panggilan');
  });

  it('diakhiri setelah tiga jawaban: topik dianggap selesai; kurang dari itu tidak', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    let akar = await telepon(sesi, '/panggilan/lina/free');
    ketik(akar, '我很好');
    selesaiBicara(sesi);
    klik(akar, 'Akhiri');
    expect(akar.querySelector('.ringkasan')!.textContent).toContain('1 jawaban');
    expect(sesi.progress.callDone('free')).toBe(false);

    akar = await telepon(sesi, '/panggilan/wangming/free');
    for (let i = 0; i < 3; i++) { ketik(akar, '我很好'); selesaiBicara(sesi); }
    klik(akar, 'Akhiri');
    expect(sesi.progress.callDone('free')).toBe(true);
  });

  it('ringkasan ditinggal lewat Back: XP tetap masuk, juga bila panggilan diakhiri sendiri', async () => {
    const sesi = sesiUji();
    let akar = await telepon(sesi, '/panggilan/lina/b1');
    const jawaban = sampaiSelesai(sesi, akar);
    await bukaAlamat(sesi, '/panggilan');
    expect(sesi.progress.xp).toBe(Math.min(30, jawaban * 3));

    akar = await telepon(sesi, '/panggilan/lina/b1');
    pakaiContoh(akar);
    selesaiBicara(sesi);
    klik(akar, 'Akhiri');
    await bukaAlamat(sesi, '/panggilan');
    expect(sesi.progress.xp).toBe(Math.min(30, jawaban * 3) + 3);
  });

  it('Back saat kalimat penutup masih dibacakan: XP sudah masuk, tepat sekali', async () => {
    const latihan = sesiUji();
    const jumlah = sampaiSelesai(latihan, await telepon(latihan, '/panggilan/lina/b1'));

    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    for (let i = 1; i < jumlah; i++) { pakaiContoh(akar); selesaiBicara(sesi); }
    expect(sesi.progress.xp).toBe(0);
    pakaiContoh(akar);
    expect(akar.querySelector('.ringkasan')).toBeNull();
    await bukaAlamat(sesi, '/panggilan');
    expect(sesi.progress.xp).toBe(Math.min(30, jumlah * 3));
  });

  it('Back saat kalimat penutup masih dibacakan: topik sudah tercatat selesai, tepat sekali', async () => {
    const latihan = sesiUji();
    const jumlah = sampaiSelesai(latihan, await telepon(latihan, '/panggilan/lina/b1'));

    const sesi = sesiUji();
    const catat = vi.spyOn(sesi.progress, 'finishCall');
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    for (let i = 1; i < jumlah; i++) { pakaiContoh(akar); selesaiBicara(sesi); }
    expect(sesi.progress.callDone('b1')).toBe(false);
    pakaiContoh(akar);
    expect(akar.querySelector('.ringkasan')).toBeNull();
    expect(sesi.progress.callDone('b1')).toBe(true);
    selesaiBicara(sesi);
    expect(akar.querySelector('.ringkasan')).not.toBeNull();
    expect(catat).toHaveBeenCalledTimes(1);
  });

  it('aplikasi disembunyikan saat merekam: mikrofon dibatalkan dan suara dihentikan', async () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiUji({ recognizer: pengenal });
    sesi.modes.chooseAdult();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    const keadaan = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const ubah = (): void => { act(() => { document.dispatchEvent(new Event('visibilitychange')); }); };
    sesi.suara.catatan.length = 0;

    // Tidak sedang merekam: tidak ada yang diganggu.
    ubah();
    expect(sesi.suara.catatan).toEqual([]);

    ketuk(akar.querySelector('.tombol-mik'));
    keadaan.mockReturnValue('visible');
    ubah();
    expect(pengenal.dibatalkan).toBe(0);

    keadaan.mockReturnValue('hidden');
    ubah();
    expect(pengenal.dibatalkan).toBe(1);
    expect(sesi.suara.catatan).toContain('stop');
    expect(akar.querySelector('.tombol-mik')!.getAttribute('data-merekam')).toBe('tidak');
    keadaan.mockRestore();
  });

  it('pergi dari halaman menghentikan suara dan mikrofon', async () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiUji({ recognizer: pengenal });
    sesi.modes.chooseAdult();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    ketuk(akar.querySelector('.tombol-mik'));
    sesi.suara.catatan.length = 0;
    await bukaAlamat(sesi, '/panggilan');
    expect(pengenal.dibatalkan).toBe(1);
    expect(sesi.suara.catatan).toContain('stop');
  });
});

describe('layar telepon: cerita panjang', () => {
  /** Sesi dengan cerita b2 terbuka. */
  function sesiCerita(): Sesi {
    const sesi = sesiUji();
    sesi.progress.finishCall('b1');
    return sesi;
  }

  it('babak selesai menunggu pilihan; Lanjut meneruskan dan menyimpan babak', async () => {
    const sesi = sesiCerita();
    const akar = await telepon(sesi, '/panggilan/wangming/b2/1');
    expect(akar.querySelector('.telepon__babak')!.textContent).toContain('Babak 1 dari 5');
    sampaiSelesai(sesi, akar);
    const jeda = akar.querySelector<HTMLElement>('.jeda')!;
    expect(jeda.querySelector('h1')!.textContent).toBe('Babak 1 selesai');
    expect(document.activeElement).toBe(jeda.querySelector('h1'));
    expect(jeda.textContent).toContain('Berikutnya, babak 2');
    expect(sesi.progress.storyChapter('b2')).toBe(2);
    expect(sesi.progress.callDone('b2')).toBe(false);
    const lanjut = tombolBerteks(akar, 'Lanjut')!;
    ketuk(lanjut);
    ketuk(lanjut);
    expect(akar.querySelector('.telepon__babak')!.textContent).toContain('Babak 2 dari 5');
  });

  it('Back saat kalimat penutup babak masih dibacakan: babak sudah tersimpan, tepat sekali', async () => {
    const latihan = sesiCerita();
    const jumlah = sampaiSelesai(latihan, await telepon(latihan, '/panggilan/wangming/b2/1'));

    const sesi = sesiCerita();
    const simpan = vi.spyOn(sesi.progress, 'finishStoryChapter');
    const akar = await telepon(sesi, '/panggilan/wangming/b2/1');
    for (let i = 1; i < jumlah; i++) { pakaiContoh(akar); selesaiBicara(sesi); }
    expect(sesi.progress.storyChapter('b2')).toBeNull();
    pakaiContoh(akar);
    expect(akar.querySelector('.jeda')).toBeNull();
    expect(sesi.progress.storyChapter('b2')).toBe(2);
    selesaiBicara(sesi);
    expect(akar.querySelector('.jeda')).not.toBeNull();
    expect(simpan).toHaveBeenCalledTimes(1);
    await bukaAlamat(sesi, '/panggilan');
    expect(sesi.progress.storyChapter('b2')).toBe(2);
  });

  it('Back saat jeda antar-babak: XP babak itu sudah masuk', async () => {
    const sesi = sesiCerita();
    const akar = await telepon(sesi, '/panggilan/wangming/b2/1');
    const jumlah = sampaiSelesai(sesi, akar);
    expect(akar.querySelector('.jeda')).not.toBeNull();
    await bukaAlamat(sesi, '/panggilan');
    expect(sesi.progress.xp).toBe(Math.min(30, jumlah * 3));
  });

  it('XP beberapa babak dalam satu telepon tidak terhitung dua kali', async () => {
    const sesi = sesiCerita();
    const akar = await telepon(sesi, '/panggilan/wangming/b2/1');
    const satu = sampaiSelesai(sesi, akar);
    klik(akar, 'Lanjut');
    selesaiBicara(sesi);
    const dua = sampaiSelesai(sesi, akar);
    klik(akar, 'Berhenti dulu');
    expect(akar.querySelector('.ringkasan')!.textContent).toContain(`+${Math.min(30, (satu + dua) * 3)} poin`);
    expect(sesi.progress.xp).toBe(Math.min(30, (satu + dua) * 3));
  });

  it('Berhenti dulu: ringkasan menyebut babak yang akan dilanjutkan', async () => {
    const sesi = sesiCerita();
    const akar = await telepon(sesi, '/panggilan/wangming/b2/1');
    sampaiSelesai(sesi, akar);
    klik(akar, 'Berhenti dulu');
    const ringkasan = within(akar.querySelector<HTMLElement>('.ringkasan')!);
    expect(ringkasan.getByText(/Nanti lanjut dari babak 2/)).toBeTruthy();
  });

  it('babak terakhir: cerita tamat dan tercatat selesai', async () => {
    const sesi = sesiCerita();
    for (let n = 1; n <= 4; n++) sesi.progress.finishStoryChapter('b2', n);
    const akar = await telepon(sesi, '/panggilan/wangming/b2/5');
    sampaiSelesai(sesi, akar);
    expect(akar.querySelector('.ringkasan h1')!.textContent).toBe('Cerita tamat!');
    expect(sesi.progress.storyFinished('b2')).toBe(true);
    expect(sesi.progress.callDone('b2')).toBe(true);
  });

  it('kursus Inggris: latihan bercerita berakhir dengan rangkuman cerita pelajar', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('english');
    const akar = await telepon(sesi, '/panggilan/emma/en-story-1');
    expect(akar.textContent).toContain('Bercerita');
    const cerita = 'Yesterday I went to the park with my friends and we played football together';
    for (let i = 0; i < 20 && !akar.querySelector('.ringkasan'); i++) {
      ketik(akar, cerita);
      selesaiBicara(sesi);
    }
    const ringkasan = akar.querySelector('.ringkasan')!;
    expect(ringkasan.textContent).toContain('Ceritamu');
    expect(ringkasan.textContent).toContain(cerita);
    expect(ringkasan.textContent).toContain('Goodbye! See you soon!');
  });
});

describe('layar telepon: alamat tidak sah', () => {
  /** Membuka alamat dan mengembalikan judulnya. */
  async function judul(sesi: Sesi, alamat: string): Promise<string> {
    const { akar } = await bukaAlamat(sesi, alamat);
    return akar.querySelector('h1')!.textContent!;
  }

  it('tokoh bahasa lain, topik asing, babak yang tidak ditawarkan, dan obrolan bebas di Mode Anak ditolak', async () => {
    const sesi = sesiUji();
    sesi.progress.finishCall('b1');
    for (const alamat of ['/panggilan/emma/b1', '/panggilan/lina/tidak-ada', '/panggilan/lina/b2/3', '/panggilan/lina/b1/1', '/panggilan/lina/free']) {
      expect(await judul(sesi, alamat), alamat).toBe('Panggilan tidak ketemu');
    }
  });

  it('topik terkunci tidak bisa ditelepon lewat alamat', async () => {
    const sesi = sesiUji();
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b2/1');
    expect(akar.querySelector('h1')!.textContent).toBe('Topik masih terkunci');
    majuWaktu(5000);
    expect(sesi.suara.catatan.filter((c) => c.startsWith('speak:'))).toEqual([]);
    klik(akar, 'Ke daftar Video Call');
    vi.useRealTimers();
    await tunggu(5);
    expect(window.location.hash).toBe('#/panggilan');
  });
});

describe('layar telepon: ponsel dimiringkan', () => {
  // Ukuran nyatanya diperiksa di Chrome oleh `npm run uji:offline`; jsdom tidak menghitung tata letak.
  it('layar percakapan diberi kelas sendiri, dan di layar pendek mendatar menjadi dua kolom', async () => {
    const akar = await telepon(sesiUji(), '/panggilan/lina/b1');
    expect(akar.querySelector('main')!.classList.contains('telepon')).toBe(true);
    expect(cssSemua()).toMatch(/@media \(orientation: landscape\) and \(max-height: 500px\)\s*\{\s*\.layar\.pelajaran-layar\.telepon\s*\{[^}]*grid-template-columns/);
  });

  it('layar kecil mendatar (568x320): ikon tombol disembunyikan supaya "Bantuan" dan isi kolom ketik muat', async () => {
    const kecil = cssMedia(cssSemua(), '(orientation: landscape) and (max-height: 500px) and (max-width: 700px)');
    expect(kecil).toMatch(/\.telepon__kendali \.ikon, \.telepon__form \.ikon \{ display: none; \}/);
    expect(kecil).toMatch(/\.telepon > \.pel__bawah \{[^}]*padding-left: 10px; padding-right: 10px;/);
    expect(kecil).toMatch(/\.telepon__kolom \{[^}]*padding: 0 8px;/);
    // Ikon hanya hiasan: nama tombol tetap dari tulisannya.
    const akar = await telepon(sesiUji(), '/panggilan/lina/b1');
    expect([...akar.querySelectorAll('.telepon__kendali .ikon, .telepon__form .ikon')].every((i) => i.getAttribute('aria-hidden') === 'true')).toBe(true);
  });
});

describe('layar telepon: panggung dan reaksi tokoh', () => {
  const raut = (akar: HTMLElement): string | null => akar.querySelector('.telepon__panggung .tokoh')!.getAttribute('data-ekspresi');
  const bicara = (akar: HTMLElement): string | null => akar.querySelector('.telepon__panggung .tokoh')!.getAttribute('data-bicara');
  const dibacakan = (sesi: Sesi): number => sesi.suara.catatan.filter((c) => c.startsWith('speak:')).length;

  /** Menekan Pakai pada contoh pertama tanpa menunggu tokoh selesai berpikir. */
  function jawabTanpaMenunggu(akar: HTMLElement): void {
    klik(akar, 'Bantuan');
    klik(akar.querySelector('.telepon__contoh')!, 'Pakai');
  }

  it.each([['lina/b1', 'taman'], ['wangming/b1', 'kota'], ['zhang/b1', 'kelas'], ['panda/b1', 'pustaka']])(
    'panggilan %s: tokoh besar di depan latar %s, di luar bagian yang digulir', async (alamat, latar) => {
      const akar = await telepon(sesiUji(), `/panggilan/${alamat}`);
      const panggung = akar.querySelector('.telepon__panggung')!;
      expect(panggung.parentElement).toBe(akar.querySelector('main'));
      expect(panggung.querySelector('.desa__latar')!.getAttribute('data-tempat')).toBe(latar);
      expect(Number(panggung.querySelector('.tokoh svg')!.getAttribute('width'))).toBeGreaterThanOrEqual(200);
      expect(panggung.querySelector('.tokoh svg')!.getAttribute('aria-hidden')).toBe('true');
    });

  it('sesudah menjawab tokoh berpikir dulu, baru bicara dengan wajah senang, lalu biasa lagi', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    expect(raut(akar)).toBe('biasa');
    const pertama = ucapan(akar);
    const sebelum = dibacakan(sesi);
    jawabTanpaMenunggu(akar);
    expect(raut(akar)).toBe('berpikir');
    expect(bicara(akar)).toBe('tidak');
    expect(ucapan(akar)).toBe(pertama);
    expect(dibacakan(sesi)).toBe(sebelum);
    expect(akar.querySelector('.telepon__jawabanmu')).not.toBeNull();
    expect(tombolBerteks(akar, 'Bantuan')!.disabled).toBe(true);
    expect(document.activeElement).toBe(akar.querySelector('h1'));
    majuWaktu(LAMA_PIKIR);
    expect(raut(akar)).toBe('senang');
    expect(bicara(akar)).toBe('ya');
    expect(ucapan(akar)).not.toBe(pertama);
    expect(dibacakan(sesi)).toBe(sebelum + 1);
    majuWaktu(LAMA_SENANG);
    expect(raut(akar)).toBe('biasa');
  });

  it('jawaban yang meleset tidak membuat wajah senang', async () => {
    const akar = await telepon(sesiUji(), '/panggilan/lina/b1');
    ketik(akar, '香蕉');
    expect(akar.querySelector('.telepon__koreksi')).not.toBeNull();
    expect(raut(akar)).toBe('biasa');
  });

  it('diakhiri saat tokoh masih berpikir: ringkasan tampil dan balasannya tidak dibacakan', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    const sebelum = dibacakan(sesi);
    jawabTanpaMenunggu(akar);
    klik(akar, 'Akhiri');
    majuWaktu(LAMA_PIKIR);
    expect(akar.querySelector('.ringkasan')!.textContent).toContain('1 jawaban');
    expect(dibacakan(sesi)).toBe(sebelum);
  });

  it('diakhiri saat tokoh memikirkan kalimat penutup: kalimat penutupnya tetap ada di ringkasan', async () => {
    const latihan = sesiUji();
    const jumlah = sampaiSelesai(latihan, await telepon(latihan, '/panggilan/lina/b1'));
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    for (let i = 1; i < jumlah; i++) { pakaiContoh(akar); selesaiBicara(sesi); }
    jawabTanpaMenunggu(akar);
    klik(akar, 'Akhiri');
    expect(akar.querySelector('.ringkasan .telepon__hz')!.textContent).toContain('再见');
  });

  it('selesai bicara lewat mikrofon: tokoh berpikir sampai hasil dengarnya datang', async () => {
    const pengenal = new PengenalPalsu();
    const sesi = sesiUji({ recognizer: pengenal });
    sesi.modes.chooseAdult();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    ketuk(akar.querySelector('.tombol-mik'));
    expect(raut(akar)).toBe('biasa');
    majuWaktu(1000);
    ketuk(akar.querySelector('.tombol-mik'));
    expect(raut(akar)).toBe('berpikir');
    await act(async () => { pengenal.selesaikan({ status: 'tidakAda' }); });
    expect(raut(akar)).toBe('biasa');
  });

  it('layar pendek mendatar: panggung di kiri atas cara menjawab, percakapan setinggi layar di kanan', () => {
    const miring = cssMedia(cssSemua(), '(orientation: landscape) and (max-height: 500px)');
    expect(miring).toMatch(/\.telepon > \.telepon__panggung \{[^}]*grid-column: 1; grid-row: 2;/);
    expect(miring).toMatch(/\.telepon > \.pel__isi \{[^}]*grid-column: 2; grid-row: 2 \/ 4;/);
    expect(miring).toMatch(/\.telepon > \.pel__bawah \{[^}]*grid-column: 1; grid-row: 3;/);
  });
});

describe('layar telepon: tes dengar di ringkasan', () => {
  /** Menyelesaikan satu panggilan sambil mencatat arti tiap kalimat tokoh. */
  async function sampaiRingkasan(sesi: Sesi): Promise<{ akar: HTMLElement; arti: Map<string, string> }> {
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    const arti = new Map<string, string>();
    const catat = (): void => { if (ucapan(akar)) arti.set(ucapan(akar), akar.querySelector('.telepon__id')!.textContent!); };
    catat();
    while (!akar.querySelector('.ringkasan')) { pakaiContoh(akar); catat(); selesaiBicara(sesi); }
    return { akar, arti };
  }
  const diputar = (sesi: Sesi): string => sesi.suara.catatan.filter((c) => c.startsWith('speak:')).at(-1)!.slice(6);

  it('kalimat diputar tanpa teks, artinya dipilih, lalu nilainya tampil', async () => {
    const sesi = sesiUji();
    const { akar, arti } = await sampaiRingkasan(sesi);
    klik(akar, 'Tes dengar');
    const tes = akar.querySelector<HTMLElement>('.tes-dengar')!;
    const n = Number(/dari (\d+)/.exec(tes.textContent!)![1]);
    expect(n).toBeGreaterThanOrEqual(3);
    const sudah = new Set<string>();
    for (let i = 0; i < n; i++) {
      const hz = diputar(sesi);
      sudah.add(hz);
      expect(sesi.suara.suaraTokoh).toBe('zh-w');
      expect(tes.textContent).not.toContain(hz);
      const pilihan = [...tes.querySelectorAll<HTMLButtonElement>('.opsi')];
      expect(pilihan).toHaveLength(3);
      // Soal pertama sengaja dijawab salah, sisanya benar.
      ketuk(pilihan.find((p) => (p.querySelector('.opsi__teks')!.textContent === arti.get(hz)) === (i > 0))!);
      expect(tes.querySelector('.tes-dengar__jawaban')!.textContent).toContain(hz);
      expect(tes.textContent).toContain(i > 0 ? 'Benar' : 'Salah');
      klik(tes, 'Lanjut');
    }
    expect(sudah.size).toBe(n);
    expect(akar.querySelector('.tes-dengar')!.textContent).toBe(`Benar ${n - 1} dari ${n}.`);
  });

  it('selama soal tampil, ringkasan (yang memuat teks kalimat) disembunyikan', () => {
    expect(cssSemua()).toContain('.ringkasan:has(section.tes-dengar) > :not(.tes-dengar, .btn) { display: none; }');
  });

  it('suara dimatikan: tes dengar tidak ditawarkan', async () => {
    const sesi = sesiUji();
    sesi.userListeningOff = true;
    const { akar } = await bukaAlamat(sesi, '/panggilan/lina/b1');
    majuWaktu(2400);
    while (!akar.querySelector('.ringkasan')) { pakaiContoh(akar); majuWaktu(600); }
    expect(tombolBerteks(akar, 'Tes dengar')).toBeNull();
  });
});

describe('layar telepon: misi', () => {
  const tercapai = (akar: HTMLElement): string[] => [...akar.querySelectorAll('.misi li[data-tercapai="ya"]')].map((li) => li.getAttribute('data-misi')!);

  it('tiga misi tampil; sapaan, tiga jawaban pas, dan naskah tamat menyalakan bintangnya', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    expect(akar.querySelectorAll('.misi li')).toHaveLength(3);
    expect(tercapai(akar)).toEqual([]);
    ketik(akar, '你好！');
    selesaiBicara(sesi);
    expect(tercapai(akar)).toContain('sapa');
    sampaiSelesai(sesi, akar);
    expect(akar.querySelector('.ringkasan')).toBeTruthy();
    expect(tercapai(akar)).toEqual(['sapa', 'pas', 'tuntas']);
    expect(akar.querySelector('.ringkasan')!.textContent).toContain('3 dari 3 misi');
  });

  it('jawaban yang meleset tidak menambah hitungan; diakhiri sendiri tidak menyalakan "sampai tamat"', async () => {
    const sesi = sesiUji();
    const akar = await telepon(sesi, '/panggilan/lina/b1');
    for (let i = 0; i < 4; i++) { ketik(akar, 'xyz'); selesaiBicara(sesi); }
    expect(tercapai(akar)).toEqual([]);
    klik(akar, 'Akhiri');
    expect(akar.querySelector('.ringkasan')!.textContent).toContain('0 dari 3 misi');
  });
});
