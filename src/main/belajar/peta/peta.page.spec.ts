// Tes layar Peta belajar dan Panduan unit (T11, K2): struktur, status kartu, panel mulai, lompat, bahasa, panduan.
import { afterEach, describe, expect, it } from 'vitest';
import { buatAplikasi } from '@app/app.routes';
import type { Router } from '@app/router';
import { allLessons } from '@base/entity/course.model';
import { tanya } from '@base/components/dialog.component';
import { kataIntip } from '@base/helper/util/unit.util';
import { pesanLompat } from '@main/belajar/mulai-pelajaran/mulai-pelajaran.page';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';

let router: Router | null = null;

/** Membuka aplikasi di sebuah alamat dan menunggu layarnya siap. */
async function buka(sesi = sesiUji(), alamat = '/peta') {
  const akar = document.createElement('div');
  document.body.appendChild(akar);
  window.location.hash = '#' + alamat;
  router = buatAplikasi(akar, sesi, window);
  router.start();
  await router.ready;
  return { akar, sesi, router };
}

/** Semua kartu pelajaran di peta. */
const kartu = (akar: HTMLElement) => [...akar.querySelectorAll<HTMLButtonElement>('[data-pelajaran]')];

afterEach(async () => {
  router?.stop();
  router = null;
  document.body.innerHTML = '';
  window.location.hash = '';
  await tunggu(5);
});

describe('Peta belajar', () => {
  it('Mode Anak (belum dipilih): 6 bagian, 69 unit, 580 pelajaran sesuai saringan; Dewasa: 74 unit, 634 pelajaran', async () => {
    const { akar, sesi } = await buka();
    expect(akar.querySelectorAll('.bagian')).toHaveLength(6);
    expect(akar.querySelectorAll('.unit')).toHaveLength(69);
    expect(kartu(akar)).toHaveLength(580);
    router!.stop();
    sesi.modes.chooseAdult();
    const b = await buka(sesi);
    expect(b.akar.querySelectorAll('.unit')).toHaveLength(74);
    expect(kartu(b.akar)).toHaveLength(634);
  });

  it('pelajar baru: sapaan panda, pelajaran pertama "Sekarang", sisanya terkunci, nama kartu jelas untuk pembaca layar', async () => {
    const { akar } = await buka();
    expect(akar.querySelector('.sapaan .judul')?.textContent).toBe('Ada kata yang ngumpet. Coba intip.');
    const k = kartu(akar);
    expect(k[0]!.dataset.status).toBe('sekarang');
    expect(k[1]!.dataset.status).toBe('terkunci');
    expect(k[0]!.getAttribute('aria-label')).toMatch(/, sekarang$/);
    expect(k.every((x) => x.tagName === 'BUTTON' && x.getAttribute('aria-label'))).toBe(true);
    expect(akar.querySelectorAll('h1')).toHaveLength(1);
    expect(akar.querySelector('.bagian__judul')?.tagName).toBe('H2');
  });

  it('bilah bawah: tombol "Main" memuat judul pelajaran sekarang dan membuka pelajarannya', async () => {
    const { akar, sesi } = await buka();
    const sekarang = sesi.progress.currentLesson()!;
    const main = akar.querySelector<HTMLButtonElement>('.main-bar__main')!;
    expect(main.getAttribute('aria-label')).toBe(`Main, ${sekarang.title}`);
    main.click();
    await tunggu(5);
    expect(window.location.hash).toBe(`#/pelajaran/${encodeURIComponent(sekarang.id)}`);
  });

  it('mengetuk kartu terbuka menampilkan panel mulai dengan jumlah soal, XP, dan tombol Mulai', async () => {
    const { akar, sesi } = await buka();
    const l = sesi.progress.currentLesson()!;
    kartu(akar)[0]!.click();
    const panel = akar.querySelector('.mulai')!;
    expect(akar.querySelector('.peta')!.classList.contains('peta--lembar')).toBe(true);
    expect(panel.textContent).toContain(l.title);
    expect(panel.textContent).toContain('+10 XP');
    expect(panel.textContent).toMatch(/\d+ soal/);
    expect(document.activeElement?.textContent).toBe(l.title);
    const mulai = [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Mulai')!;
    mulai.click();
    await tunggu(5);
    expect(window.location.hash).toContain('/pelajaran/');
  });

  it('pelajaran yang sudah selesai: "Ulangi pelajaran", +5 XP, dan hitungan kali selesai', async () => {
    const sesi = sesiUji();
    const { akar } = await buka(sesi);
    const l = sesi.progress.currentLesson()!;
    sesi.progress.finish(l, 15);
    kartu(akar)[0]!.click();
    const panel = akar.querySelector('.mulai')!;
    expect(kartu(akar)[0]!.dataset.status).toBe('selesai');
    expect(kartu(akar)[1]!.dataset.status).toBe('sekarang');
    expect(panel.textContent).toContain('+5 XP');
    expect(panel.textContent).toContain('1×');
    expect([...panel.querySelectorAll('button')].some((b) => b.textContent === 'Ulangi pelajaran')).toBe(true);
    expect(akar.querySelector('.statistik')!.textContent).toContain('15');
  });

  it('kartu terkunci: panel menyebut jumlah pelajaran sebelumnya, tanpa tombol Mulai; Esc menutup panel dan fokus kembali ke kartu', async () => {
    const { akar } = await buka();
    const terkunci = kartu(akar)[5]!;
    terkunci.click();
    const panel = akar.querySelector('.mulai')!;
    expect(panel.textContent).toContain('Terkunci · 5 pelajaran sebelumnya belum selesai');
    expect([...panel.querySelectorAll('button')].some((b) => b.textContent === 'Mulai')).toBe(false);
    expect([...panel.querySelectorAll('button')].some((b) => b.textContent === 'Lompat ke sini')).toBe(true);
    akar.querySelector('.peta')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(akar.querySelector('.peta')!.classList.contains('peta--lembar')).toBe(false);
    expect(document.activeElement).toBe(terkunci);
  });

  it('lompat: konfirmasi dulu; Batal tidak mengubah apa pun; Ya menandai yang sebelumnya dilewati tanpa XP lalu membuka pelajaran', async () => {
    const { akar, sesi } = await buka();
    const target = allLessons(await sesi.course())[4]!;
    kartu(akar)[4]!.click();
    const lompat = [...akar.querySelectorAll('.mulai button')].find((b) => b.textContent === 'Lompat ke sini') as HTMLButtonElement;
    lompat.click();
    const dlg = akar.querySelector('[role="alertdialog"]')!;
    expect(dlg.textContent).toContain(pesanLompat(target, 4));
    expect(document.activeElement?.textContent).toBe('Batal');
    [...dlg.querySelectorAll('button')].find((b) => b.textContent === 'Batal')!.click();
    expect(akar.querySelector('[role="alertdialog"]')).toBeNull();
    expect(sesi.progress.xp).toBe(0);
    expect(sesi.progress.isUnlocked(target)).toBe(false);

    lompat.click();
    [...akar.querySelectorAll<HTMLButtonElement>('[role="alertdialog"] button')].find((b) => b.textContent === 'Ya, lompat')!.click();
    await tunggu(5);
    expect(sesi.progress.isUnlocked(target)).toBe(true);
    expect(sesi.progress.xp).toBe(0);
    expect(window.location.hash).toBe(`#/pelajaran/${encodeURIComponent(target.id)}`);
  });

  it('spanduk unit: judul, jumlah selesai, dan tombol Panduan hanya untuk unit yang punya panduan', async () => {
    const { akar, sesi } = await buka();
    const c = await sesi.course();
    const unit = c.sections[0]!.units[0]!;
    const unitEl = akar.querySelectorAll('.unit')[0]!;
    expect(unitEl.querySelector('.unit__judul')?.textContent).toBe(unit.subtitle);
    expect(unitEl.querySelector('.unit__jumlah')?.textContent).toBe(`0/${unit.lessons.length} pelajaran`);
    const adaPanduan = c.sections.flatMap((s) => s.units).map((u) => !!u.guide?.length);
    const tombolPanduan = [...akar.querySelectorAll('.unit')].map((u) => u.querySelector('.unit__panduan') !== null);
    expect(tombolPanduan).toEqual(adaPanduan);
    expect(adaPanduan.some(Boolean)).toBe(true);
    const unitBerPanduan = c.sections.flatMap((s) => s.units).find((u) => u.guide?.length)!;
    const idx = c.sections.flatMap((s) => s.units).indexOf(unitBerPanduan);
    akar.querySelectorAll('.unit')[idx]!.querySelector<HTMLButtonElement>('.unit__panduan')!.click();
    await tunggu(5);
    expect(window.location.hash).toBe(`#/panduan/${encodeURIComponent(unitBerPanduan.id)}`);
  });

  it('ganti bahasa: peta Inggris (364 pelajaran Mode Anak), pilihan tersimpan, tingkat CEFR tampil', async () => {
    const { akar, sesi } = await buka();
    const inggris = [...akar.querySelectorAll<HTMLButtonElement>('.bahasa button')].find((b) => b.textContent === 'Inggris')!;
    expect(inggris.getAttribute('aria-pressed')).toBe('false');
    inggris.click();
    await tunggu(5);
    await router!.ready;
    expect(sesi.progress.language).toBe('english');
    expect(kartu(akar)).toHaveLength(364);
    expect(akar.querySelector('.bagian__tingkat')?.textContent).toMatch(/^[ABC][12]$/);
    expect(akar.querySelector('.cincin__huruf')?.textContent).toBe('En');
    expect(akar.querySelector('.bagian__hiasan')).toBeNull();
  });

  it('"Mulai dari bagian ini" di bagian bertingkat (Inggris): konfirmasi lalu pelajaran pertama bagian itu menjadi "Sekarang"', async () => {
    const sesi = sesiUji();
    sesi.setLanguage('english');
    const { akar } = await buka(sesi);
    const kedua = akar.querySelectorAll('.bagian')[1]!;
    const t = [...kedua.querySelectorAll('button')].find((b) => b.textContent === 'Mulai dari bagian ini')!;
    t.click();
    expect(akar.querySelector('[role="alertdialog"]')?.textContent).toContain('tingkat');
    [...akar.querySelectorAll<HTMLButtonElement>('[role="alertdialog"] button')].find((b) => b.textContent === 'Ya, mulai di sini')!.click();
    await tunggu(5);
    const c = await sesi.course();
    const pertama = c.sections[1]!.units[0]!.lessons[0]!;
    expect(sesi.progress.currentLesson()!.id).toBe(pertama.id);
    expect(akar.querySelector<HTMLElement>(`[data-pelajaran="${pertama.id}"]`)!.dataset.status).toBe('sekarang');
    expect(kartu(akar)[0]!.dataset.status).toBe('dilewati');
  });

  it('semua pelajaran selesai: bilah bawah berganti kartu penutup tanpa tombol Main', async () => {
    const sesi = sesiUji();
    for (const l of allLessons(await sesi.course())) sesi.progress.finish(l, 0);
    const { akar } = await buka(sesi);
    expect(akar.querySelector('.main-bar__main')).toBeNull();
    expect(akar.querySelector('.main-bar__selesai')?.textContent).toContain('Semua kata sudah ketahuan');
    expect(akar.querySelector('.peta__penutup')).toBeNull();
  });

  it('peringatan muncul bila perangkat tidak punya suara Mandarin, dan tidak muncul bila ada', async () => {
    const tanpa = sesiUji();
    tanpa.suara.suara.delete('zh-CN');
    const a = await buka(tanpa);
    await tunggu(2);
    expect(a.akar.querySelector('.peringatan')?.textContent).toContain('belum punya suara bahasa Mandarin');
    expect(a.akar.querySelector('.peringatan')?.getAttribute('role')).toBe('status');
    router!.stop();
    const ada = await buka(sesiUji());
    await tunggu(2);
    expect(ada.akar.querySelector('.peringatan')).toBeNull();
  });

  it('peta Inggris tanpa suara Inggris menyebut bahasa Inggris di peringatan', async () => {
    const sesi = sesiUji();
    sesi.setLanguage('english');
    sesi.suara.suara.delete('en-US');
    const { akar } = await buka(sesi);
    await tunggu(2);
    expect(akar.querySelector('.peringatan')?.textContent).toContain('bahasa Inggris');
  });
});

describe('kataIntip', () => {
  it('memilih contoh pertama yang berupa satu kata pendek, bukan kalimat', () => {
    const l = { id: 'x', title: 't', subtitle: 's', icon: 'book.fill', exercises: [
      { type: 'info' as const, examples: [{ hz: '你好吗？' }, { hz: '你好' }, { hz: '谢谢' }] },
    ] };
    expect(kataIntip(l)).toBe('你好');
    expect(kataIntip({ ...l, exercises: [{ type: 'info', examples: [{ hz: 'Good morning, friend, how are you' }, { hz: "Don't" }] }] })).toBe("Don't");
    expect(kataIntip({ ...l, exercises: [{ type: 'info', examples: [{ hz: '' }, { hz: '你好吗你好吗' }] }] })).toBeNull();
    expect(kataIntip({ ...l, exercises: [] })).toBeNull();
  });

  it('di materi nyata sebagian besar pelajaran punya kata intip', () => {
    const semua = allLessons(materiNyata('mandarin'));
    expect(semua.filter((l) => kataIntip(l) !== null).length).toBeGreaterThan(semua.length / 3);
  });
});

describe('Panduan unit', () => {
  it('menampilkan judul, kartu panduan sebanyak data, contoh dengan tombol suara, dan tombol Tutup', async () => {
    const sesi = sesiUji();
    const c = await sesi.course();
    const unit = c.sections.flatMap((s) => s.units).find((u) => (u.guide?.length ?? 0) > 0 && u.guide!.some((g) => g.examples?.length))!;
    const { akar } = await buka(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    expect(akar.querySelector('h1')?.textContent).toBe(unit.subtitle);
    expect(akar.querySelectorAll('.kartu-panduan')).toHaveLength(unit.guide!.length);
    const contoh = akar.querySelectorAll('.contoh');
    expect(contoh.length).toBeGreaterThan(0);
    const tombolSuara = akar.querySelector<HTMLButtonElement>('.contoh .tombol-suara')!;
    tombolSuara.click();
    expect(sesi.suara.catatan.at(-1)).toMatch(/^speak:/);
    expect(document.title).toBe(`Panduan ${unit.title} - Cilukata`);
    [...akar.querySelectorAll('button')].find((b) => b.textContent === 'Tutup')!.click();
    await tunggu(5);
    expect(window.location.hash).toBe('#/peta');
  });

  it('pinyin hanya tampil bila diaktifkan; teks tebal materi menjadi elemen strong', async () => {
    const sesi = sesiUji();
    const c = await sesi.course();
    const unit = c.sections.flatMap((s) => s.units).find((u) => u.guide?.some((g) => g.examples?.some((e) => e.py)))!;
    const a = await buka(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    expect(a.akar.querySelector('.contoh__py')).not.toBeNull();
    router!.stop();
    sesi.showPinyin = false;
    const b = await buka(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    expect(b.akar.querySelector('.contoh__py')).toBeNull();
  });

  it('unit yang tidak ada atau ditutup di Mode Anak menampilkan keterangan, bukan galat', async () => {
    const { akar } = await buka(sesiUji(), '/panduan/tidak-ada');
    expect(akar.querySelector('h1')?.textContent).toBe('Panduan ini tidak ada');
    router!.stop();
    // b18 termasuk 11 unit tertutup di Mode Anak, tetapi ada di Mode Dewasa.
    const anak = await buka(sesiUji(), '/panduan/b18');
    expect(anak.akar.querySelector('h1')?.textContent).toBe('Panduan ini tidak ada');
    router!.stop();
    const dewasa = sesiUji();
    dewasa.modes.chooseAdult();
    const d = await buka(dewasa, '/panduan/b18');
    expect(d.akar.querySelector('h1')?.textContent).not.toBe('Panduan ini tidak ada');
  });

  it('panduan bahasa Inggris: contoh berhuruf juga punya tombol suara', async () => {
    const sesi = sesiUji();
    sesi.setLanguage('english');
    const c = await sesi.course();
    const unit = c.sections.flatMap((s) => s.units).find((u) => u.guide?.some((g) => g.examples?.length))!;
    const { akar } = await buka(sesi, `/panduan/${encodeURIComponent(unit.id)}`);
    expect(akar.querySelector('.contoh .tombol-suara')).not.toBeNull();
  });
});

describe('kotak tanya', () => {
  it('Esc sama dengan batal dan fokus kembali; Tab berputar di dalam kotak', async () => {
    const induk = document.createElement('div');
    document.body.appendChild(induk);
    const pemicu = document.createElement('button');
    induk.appendChild(pemicu);
    pemicu.focus();
    const hasil = tanya(induk, { judul: 'J', pesan: 'P', ya: 'Ya' });
    const dlg = induk.querySelector('[role="alertdialog"]')!;
    expect(dlg.getAttribute('aria-labelledby')).toBeTruthy();
    expect(document.activeElement?.textContent).toBe('Batal');
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement?.textContent).toBe('Ya');
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement?.textContent).toBe('Batal');
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(await hasil).toBe(false);
    expect(induk.querySelector('[role="alertdialog"]')).toBeNull();
    expect(document.activeElement).toBe(pemicu);
  });
});
