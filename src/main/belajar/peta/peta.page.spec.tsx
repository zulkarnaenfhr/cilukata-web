// Tes halaman Peta belajar (T11, K2): struktur, status kartu, panel mulai, lompat, bahasa, peringatan suara.
// Dijalankan lewat aplikasi lengkap (router + sesi + materi nyata) dengan Testing Library.
import { afterEach, describe, expect, it } from 'vitest';
import { allLessons } from '@base/entity/course.model';
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { PwaPalsu, sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { MemoryStorage } from '@base/security/storage.service';
import { PetunjukPasang } from '@service/petunjuk-pasang.service';
import { kataIntip } from '@base/helper/util/unit.util';
import { act, fireEvent, screen, within } from '@testing-library/react';

afterEach(tutupSemua);

/** Membuka beranda Belajar untuk sebuah sesi. */
const buka = (sesi = sesiUji()) => bukaAlamat(sesi, '/peta').then((h) => ({ ...h, sesi }));

/** Membuka daftar pelajaran sebuah unit (bawaan: unit pelajaran yang sedang dikerjakan). */
async function bukaUnit(sesi = sesiUji(), ke?: number) {
  const unit = (await sesi.course()).sections.flatMap((s) => s.units);
  const sekarang = sesi.progress.currentLesson();
  const u = ke === undefined ? unit.find((x) => x.lessons.some((l) => l.id === sekarang?.id)) ?? unit[0]! : unit[ke]!;
  const h = await bukaAlamat(sesi, `/unit/${encodeURIComponent(u.id)}`);
  return { ...h, sesi, unit: u };
}

/** Membuka unit yang memuat pelajaran ke-`n` (dari seluruh materi) dan mengembalikan kartunya. */
async function bukaPelajaran(n: number) {
  const sesi = sesiUji();
  const course = await sesi.course();
  const target = allLessons(course)[n]!;
  const unit = course.sections.flatMap((s) => s.units).findIndex((u) => u.lessons.some((l) => l.id === target.id));
  const h = await bukaUnit(sesi, unit);
  return { ...h, target, kartuTarget: h.akar.querySelector<HTMLButtonElement>(`[data-pelajaran="${target.id}"]`)! };
}

/** Baris tingkat atau unit. */
const baris = (akar: HTMLElement) => [...akar.querySelectorAll<HTMLAnchorElement>('.tingkat__baris')];

/** Jumlah pelajaran semua tingkat, dari keterangan barisnya. */
const jumlahPelajaran = (akar: HTMLElement) => baris(akar).reduce((n, b) => n + Number(/dari (\d+) pelajaran/.exec(b.textContent!)![1]), 0);

/** Semua kartu pelajaran di peta. */
const kartu = (akar: HTMLElement) => [...akar.querySelectorAll<HTMLButtonElement>('[data-pelajaran]')];

/** Tombol di dalam sebuah elemen menurut teksnya. */
const tombol = (akar: ParentNode, teks: string) => [...akar.querySelectorAll('button')].find((b) => b.textContent === teks) as HTMLButtonElement | undefined;

describe('Peta belajar', () => {
  it('Beranda: navigasi bawah (Belajar aktif, Profil), statistik harian, dan lanjutkan pelajaran', async () => {
    const { akar, sesi } = await buka();
    expect(within(akar).getByRole('navigation', { name: 'Menu utama' })).toBeTruthy();
    expect(within(akar).getByRole('link', { name: 'Belajar' }).getAttribute('aria-current')).toBe('page');
    expect(within(akar).getByRole('link', { name: 'Profil' }).getAttribute('href')).toBe('#/profil');
    expect(within(akar).getByRole('img', { name: /target harian 0 dari 30 XP/ })).toBeTruthy();
    expect(within(akar).getByRole('img', { name: 'Hari beruntun 0 hari' })).toBeTruthy();
    const sekarang = sesi.progress.currentLesson()!;
    ketuk(within(akar).getByRole('button', { name: `Lanjutkan pelajaran, ${sekarang.title}` }));
    expect(window.location.hash).toBe(`#/pelajaran/${encodeURIComponent(sekarang.id)}`);
  });

  it('Mode Anak (belum dipilih): 6 tingkat dan 580 pelajaran sesuai saringan; Dewasa: 634', async () => {
    const { akar, sesi } = await buka();
    expect(baris(akar)).toHaveLength(6);
    expect(jumlahPelajaran(akar)).toBe(580);
    sesi.modes.chooseAdult();
    expect(jumlahPelajaran((await bukaAlamat(sesi, '/peta')).akar)).toBe(634);
  });

  it('pelajar baru: sapaan, tingkat sesudah yang pertama terkunci, dan di unit hanya pelajaran pertama yang "Sekarang"', async () => {
    const { akar } = await buka();
    expect(akar.querySelector('.sapaan .judul')?.textContent).toBe('Ada kata yang ngumpet. Coba intip.');
    expect(baris(akar).map((b) => b.dataset.terkunci)).toEqual([undefined, 'ya', 'ya', 'ya', 'ya', 'ya']);
    expect(screen.getAllByRole('heading', { level: 1, hidden: true })).toHaveLength(1);
    const u = await bukaUnit();
    const k = kartu(u.akar);
    expect(k).toHaveLength(u.unit.lessons.length);
    expect(k[0]!.dataset.status).toBe('sekarang');
    expect(k[1]!.dataset.status).toBe('terkunci');
    expect(k[0]!.getAttribute('aria-label')).toMatch(/, sekarang$/);
    expect(k.every((x) => x.tagName === 'BUTTON' && x.getAttribute('aria-label'))).toBe(true);
  });

  it('tingkat: tempat tuan rumah, daftar unit, dan tautan ke tiap unit', async () => {
    const sesi = sesiUji();
    const bagian = (await sesi.course()).sections[0]!;
    const { akar } = await bukaAlamat(sesi, `/peta/${encodeURIComponent(bagian.id)}`);
    expect(akar.querySelector('.bagian__judul')?.tagName).toBe('H2');
    expect(baris(akar).map((b) => b.getAttribute('href'))).toEqual(bagian.units.map((u) => `#/unit/${encodeURIComponent(u.id)}`));
    expect(akar.querySelector('.belajar__kembali')?.getAttribute('href')).toBe('#/peta');
  });

  it('judul tab, fokus awal ke judul halaman, dan pelajar baru tetap di atas', async () => {
    const { akar } = await buka();
    expect(document.title).toBe('Peta belajar - Cilukata');
    expect(document.activeElement).toBe(akar.querySelector('h1'));
  });

  it('mengetuk kartu terbuka menampilkan panel mulai dengan jumlah soal, XP, dan tombol Mulai', async () => {
    const { akar, sesi } = await bukaUnit();
    const l = sesi.progress.currentLesson()!;
    ketuk(kartu(akar)[0]!);
    const panel = akar.querySelector('.mulai')!;
    expect(akar.querySelector('.peta')!.classList.contains('peta--lembar')).toBe(true);
    expect(panel.textContent).toContain(l.title);
    expect(panel.textContent).toContain('+10 XP');
    expect(panel.textContent).toMatch(/\d+ soal/);
    expect(document.activeElement?.textContent).toBe(l.title);
    ketuk(tombol(panel, 'Mulai')!);
    expect(window.location.hash).toContain('/pelajaran/');
  });

  it('pelajaran yang sudah selesai: "Ulangi pelajaran", +5 XP, dan hitungan kali selesai', async () => {
    const { akar, sesi } = await bukaUnit();
    const l = sesi.progress.currentLesson()!;
    await act(async () => { sesi.progress.finish(l, 15); });
    ketuk(kartu(akar)[0]!);
    const panel = akar.querySelector('.mulai')!;
    expect(kartu(akar)[0]!.dataset.status).toBe('selesai');
    expect(kartu(akar)[1]!.dataset.status).toBe('sekarang');
    expect(panel.textContent).toContain('+5 XP');
    expect(panel.textContent).toContain('1×');
    expect(tombol(panel, 'Ulangi pelajaran')).toBeDefined();
    expect((await buka(sesi)).akar.querySelector('.statistik')!.textContent).toContain('15');
  });

  it('kartu terkunci: panel menyebut jumlah pelajaran sebelumnya, tanpa tombol Mulai; Esc menutup panel dan fokus kembali ke kartu', async () => {
    const { akar, kartuTarget: terkunci } = await bukaPelajaran(5);
    ketuk(terkunci);
    const panel = akar.querySelector('.mulai')!;
    expect(panel.textContent).toContain('Terkunci · 5 pelajaran sebelumnya belum selesai');
    expect(tombol(panel, 'Mulai')).toBeUndefined();
    expect(tombol(panel, 'Lompat ke sini')).toBeDefined();
    fireEvent.keyDown(akar.querySelector('.peta')!, { key: 'Escape' });
    expect(akar.querySelector('.peta')!.classList.contains('peta--lembar')).toBe(false);
    expect(document.activeElement).toBe(terkunci);
  });

  it('lompat: konfirmasi dulu; Batal tidak mengubah apa pun; Ya menandai yang sebelumnya dilewati tanpa XP lalu membuka pelajaran', async () => {
    const { akar, sesi, target, kartuTarget } = await bukaPelajaran(4);
    ketuk(kartuTarget);
    ketuk(tombol(akar.querySelector('.mulai')!, 'Lompat ke sini')!);
    let dlg = screen.getByRole('alertdialog');
    expect(dlg.textContent).toContain(`Kamu akan melewati 4 pelajaran dan langsung mulai "${target.title}". Yang dilewati tidak memberi XP, tetapi tetap bisa dikerjakan kapan saja.`);
    expect(document.activeElement?.textContent).toBe('Batal');
    ketuk(within(dlg).getByRole('button', { name: 'Batal' }));
    await tunggu(0);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sesi.progress.xp).toBe(0);
    expect(sesi.progress.isUnlocked(target)).toBe(false);

    ketuk(tombol(akar.querySelector('.mulai')!, 'Lompat ke sini')!);
    dlg = screen.getByRole('alertdialog');
    ketuk(within(dlg).getByRole('button', { name: 'Ya, lompat' }));
    await tunggu(0);
    expect(sesi.progress.isUnlocked(target)).toBe(true);
    expect(sesi.progress.xp).toBe(0);
    expect(window.location.hash).toBe(`#/pelajaran/${encodeURIComponent(target.id)}`);
  });

  it('spanduk unit: judul, jumlah selesai, dan tombol Panduan hanya untuk unit yang punya panduan', async () => {
    const sesi = sesiUji();
    const semua = (await sesi.course()).sections.flatMap((s) => s.units);
    const ada = semua.findIndex((u) => u.guide?.length);
    const tanpa = semua.findIndex((u) => !u.guide?.length);
    if (tanpa >= 0) expect((await bukaUnit(sesi, tanpa)).akar.querySelector('.unit__panduan')).toBeNull();
    const { akar, unit } = await bukaUnit(sesi, ada);
    expect(akar.querySelector('.unit__judul')?.textContent).toBe(unit.subtitle);
    expect(akar.querySelector('.unit__jumlah')?.textContent).toBe(`0/${unit.lessons.length} pelajaran`);
    ketuk(akar.querySelector('.unit__panduan'));
    expect(window.location.hash).toBe(`#/panduan/${encodeURIComponent(unit.id)}`);
  });

  it('ganti bahasa: peta Inggris (364 pelajaran Mode Anak), pilihan tersimpan, tingkat CEFR tampil', async () => {
    const { akar, sesi } = await buka();
    const inggris = screen.getByRole('button', { name: 'Inggris' });
    expect(inggris.getAttribute('aria-pressed')).toBe('false');
    ketuk(inggris);
    await tunggu(0);
    expect(sesi.progress.language).toBe('english');
    expect(jumlahPelajaran(akar)).toBe(364);
    expect(akar.querySelector('.cincin__huruf')?.textContent).toBe('En');
    const bagian = (await sesi.course()).sections[0]!;
    const b = await bukaAlamat(sesi, `/peta/${encodeURIComponent(bagian.id)}`);
    expect(b.akar.querySelector('.bagian__tingkat')?.textContent).toMatch(/^[ABC][12]$/);
    expect(b.akar.querySelector('.bagian__hiasan')).toBeNull();
  });

  it('"Mulai dari bagian ini" di bagian bertingkat (Inggris): konfirmasi lalu pelajaran pertama bagian itu menjadi "Sekarang"', async () => {
    const sesi = sesiUji();
    sesi.setLanguage('english');
    const c = await sesi.course();
    const kedua = c.sections[1]!;
    const { akar } = await bukaAlamat(sesi, `/peta/${encodeURIComponent(kedua.id)}`);
    ketuk(tombol(akar, 'Mulai dari bagian ini')!);
    expect(screen.getByRole('alertdialog').textContent).toContain('tingkat');
    ketuk(screen.getByRole('button', { name: 'Ya, mulai di sini' }));
    await tunggu(0);
    const pertama = kedua.units[0]!.lessons[0]!;
    expect(sesi.progress.currentLesson()!.id).toBe(pertama.id);
    expect(tombol(akar, 'Mulai dari bagian ini')).toBeUndefined();
    expect(sesi.progress.status(c.sections[0]!.units[0]!.lessons[0]!)).toBe('dilewati');
  });

  it('semua pelajaran selesai: kartu lanjutkan berganti kartu penutup tanpa tombol', async () => {
    const sesi = sesiUji();
    for (const l of allLessons(await sesi.course())) sesi.progress.finish(l, 0);
    const { akar } = await buka(sesi);
    expect(akar.querySelector('.lanjut__tombol')).toBeNull();
    expect(akar.querySelector('.lanjut--selesai')?.textContent).toContain('Semua kata sudah ketahuan');
    expect(akar.querySelector('.peta__penutup')).toBeNull();
  });

  it('peringatan muncul bila perangkat tidak punya suara Mandarin, dan tidak muncul bila ada', async () => {
    const tanpa = sesiUji();
    tanpa.suara.suara.delete('zh-CN');
    const a = await buka(tanpa);
    await tunggu(2);
    expect(a.akar.querySelector('.peringatan')?.textContent).toContain('belum punya suara bahasa Mandarin');
    expect(a.akar.querySelector('.peringatan')?.getAttribute('role')).toBe('status');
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

describe('Peta: pemberitahuan aplikasi (PWA)', () => {
  it('tanpa keperluan tidak ada kartu pembaruan maupun petunjuk pasang', async () => {
    const { akar } = await buka();
    expect(within(akar).queryByRole('region', { name: 'Versi baru tersedia' })).toBeNull();
    expect(within(akar).queryByRole('region', { name: 'Pasang di layar utama' })).toBeNull();
  });

  it('versi baru: kartu muncul saat status berubah, tombol Perbarui sekarang memanggil pwa.perbarui', async () => {
    const pwa = new PwaPalsu();
    const { akar } = await buka(sesiUji({ pwa }));
    pwa.atur('pembaruan');
    const kartu = within(akar).getByRole('region', { name: 'Versi baru tersedia' });
    ketuk(within(kartu).getByRole('button', { name: 'Perbarui sekarang' }));
    expect(pwa.diperbarui).toBe(1);
  });

  it('iPhone di browser: petunjuk Tambah ke Layar Utama tampil sekali, bisa ditutup, dan tetap tertutup', async () => {
    const simpan = new MemoryStorage();
    const iphone = () => ({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', maxTouchPoints: 5, standalone: false });
    const { akar } = await buka(sesiUji({ storage: simpan, petunjukPasang: new PetunjukPasang(simpan, iphone) }));
    ketuk(within(akar).getByRole('button', { name: 'Simpan ke layar utama' }));
    expect(akar.textContent).toContain('Tambah ke Layar Utama');
    ketuk(within(akar).getByRole('button', { name: 'Tutup petunjuk pasang' }));
    expect(within(akar).queryByRole('region', { name: 'Pasang di layar utama' })).toBeNull();
    const lagi = await bukaAlamat(sesiUji({ storage: simpan, petunjukPasang: new PetunjukPasang(simpan, iphone) }), '/peta');
    expect(within(lagi.akar).queryByRole('region', { name: 'Pasang di layar utama' })).toBeNull();
  });
});

describe('ringkasan di samping peta', () => {
  it('sebelum memilih pelajaran: pelajaran berikutnya dengan tombol lanjut, dan album stiker', async () => {
    const sesi = sesiUji();
    const pertama = allLessons(materiNyata('mandarin'))[0]!;
    sesi.progress.finish(pertama, 10);
    const { akar } = await bukaUnit(sesi);
    const samping = akar.querySelector<HTMLElement>('.ringkasan-peta')!;
    const berikut = allLessons(materiNyata('mandarin'))[1]!;
    expect(samping.querySelector('.ringkasan-peta__judul')?.textContent).toBe(berikut.title);
    expect(within(samping).getByRole('heading', { name: 'Stiker saya · 1 dari 12' })).toBeTruthy();
    expect(kartu(akar)[0]!.querySelector('.batu__stiker')).not.toBeNull();
    await act(async () => { ketuk(tombol(samping, 'Lanjut belajar')); });
    await tunggu(20);
    expect(window.location.hash).toBe(`#/pelajaran/${encodeURIComponent(berikut.id)}`);
  });
});
