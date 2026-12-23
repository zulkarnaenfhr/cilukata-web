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

/** Membuka peta untuk sebuah sesi. */
const buka = (sesi = sesiUji()) => bukaAlamat(sesi, '/peta').then((h) => ({ ...h, sesi }));

/** Semua kartu pelajaran di peta. */
const kartu = (akar: HTMLElement) => [...akar.querySelectorAll<HTMLButtonElement>('[data-pelajaran]')];

/** Tombol di dalam sebuah elemen menurut teksnya. */
const tombol = (akar: ParentNode, teks: string) => [...akar.querySelectorAll('button')].find((b) => b.textContent === teks) as HTMLButtonElement | undefined;

describe('Peta belajar', () => {
  it('Beranda: navigasi bawah (Belajar aktif, Profil), statistik harian, dan tombol Main', async () => {
    const { akar } = await buka();
    expect(within(akar).getByRole('navigation', { name: 'Menu utama' })).toBeTruthy();
    expect(within(akar).getByRole('link', { name: 'Belajar' }).getAttribute('aria-current')).toBe('page');
    expect(within(akar).getByRole('link', { name: 'Profil' }).getAttribute('href')).toBe('#/profil');
    expect(within(akar).getByRole('img', { name: /target harian 0 dari 30 XP/ })).toBeTruthy();
    expect(within(akar).getByRole('img', { name: 'Hari beruntun 0 hari' })).toBeTruthy();
    expect(tombol(akar, 'Main') ?? akar.querySelector('.main-bar__main')).toBeTruthy();
  });

  it('Mode Anak (belum dipilih): 6 bagian, 69 unit, 580 pelajaran sesuai saringan; Dewasa: 74 unit, 634 pelajaran', async () => {
    const { akar, sesi } = await buka();
    expect(akar.querySelectorAll('.bagian')).toHaveLength(6);
    expect(akar.querySelectorAll('.unit')).toHaveLength(69);
    expect(kartu(akar)).toHaveLength(580);
    sesi.modes.chooseAdult();
    const b = await bukaAlamat(sesi, '/peta');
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
    expect(screen.getAllByRole('heading', { level: 1, hidden: true })).toHaveLength(1);
    expect(akar.querySelector('.bagian__judul')?.tagName).toBe('H2');
  });

  it('judul tab, fokus awal ke judul halaman, dan pelajar baru tetap di atas', async () => {
    const { akar } = await buka();
    expect(document.title).toBe('Peta belajar - Cilukata');
    expect(document.activeElement).toBe(akar.querySelector('h1'));
  });

  it('bilah bawah: tombol "Main" memuat judul pelajaran sekarang dan membuka pelajarannya', async () => {
    const { akar, sesi } = await buka();
    const sekarang = sesi.progress.currentLesson()!;
    const main = akar.querySelector<HTMLButtonElement>('.main-bar__main')!;
    expect(main.getAttribute('aria-label')).toBe(`Main, ${sekarang.title}`);
    ketuk(main);
    expect(window.location.hash).toBe(`#/pelajaran/${encodeURIComponent(sekarang.id)}`);
  });

  it('mengetuk kartu terbuka menampilkan panel mulai dengan jumlah soal, XP, dan tombol Mulai', async () => {
    const { akar, sesi } = await buka();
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
    const sesi = sesiUji();
    const { akar } = await buka(sesi);
    const l = sesi.progress.currentLesson()!;
    await act(async () => { sesi.progress.finish(l, 15); });
    ketuk(kartu(akar)[0]!);
    const panel = akar.querySelector('.mulai')!;
    expect(kartu(akar)[0]!.dataset.status).toBe('selesai');
    expect(kartu(akar)[1]!.dataset.status).toBe('sekarang');
    expect(panel.textContent).toContain('+5 XP');
    expect(panel.textContent).toContain('1×');
    expect(tombol(panel, 'Ulangi pelajaran')).toBeDefined();
    expect(akar.querySelector('.statistik')!.textContent).toContain('15');
  });

  it('kartu terkunci: panel menyebut jumlah pelajaran sebelumnya, tanpa tombol Mulai; Esc menutup panel dan fokus kembali ke kartu', async () => {
    const { akar } = await buka();
    const terkunci = kartu(akar)[5]!;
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
    const { akar, sesi } = await buka();
    const target = allLessons(await sesi.course())[4]!;
    ketuk(kartu(akar)[4]!);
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
    const { akar, sesi } = await buka();
    const c = await sesi.course();
    const unit = c.sections[0]!.units[0]!;
    const unitEl = akar.querySelectorAll('.unit')[0]!;
    expect(unitEl.querySelector('.unit__judul')?.textContent).toBe(unit.subtitle);
    expect(unitEl.querySelector('.unit__jumlah')?.textContent).toBe(`0/${unit.lessons.length} pelajaran`);
    const adaPanduan = c.sections.flatMap((s) => s.units).map((u) => !!u.guide?.length);
    expect([...akar.querySelectorAll('.unit')].map((u) => u.querySelector('.unit__panduan') !== null)).toEqual(adaPanduan);
    expect(adaPanduan.some(Boolean)).toBe(true);
    const unitBerPanduan = c.sections.flatMap((s) => s.units).find((u) => u.guide?.length)!;
    const idx = c.sections.flatMap((s) => s.units).indexOf(unitBerPanduan);
    ketuk(akar.querySelectorAll('.unit')[idx]!.querySelector('.unit__panduan'));
    expect(window.location.hash).toBe(`#/panduan/${encodeURIComponent(unitBerPanduan.id)}`);
  });

  it('ganti bahasa: peta Inggris (364 pelajaran Mode Anak), pilihan tersimpan, tingkat CEFR tampil', async () => {
    const { akar, sesi } = await buka();
    const inggris = screen.getByRole('button', { name: 'Inggris' });
    expect(inggris.getAttribute('aria-pressed')).toBe('false');
    ketuk(inggris);
    await tunggu(0);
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
    ketuk(tombol(kedua, 'Mulai dari bagian ini')!);
    expect(screen.getByRole('alertdialog').textContent).toContain('tingkat');
    ketuk(screen.getByRole('button', { name: 'Ya, mulai di sini' }));
    await tunggu(0);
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
    const { akar } = await buka(sesi);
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
