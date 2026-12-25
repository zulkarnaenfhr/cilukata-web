// Tes halaman Profil (T16, K4, K7): ringkasan, bahasa, mode, pengaturan tersimpan, nama, latihan suara, cadangan, atur ulang.
// Dijalankan lewat aplikasi lengkap (router + sesi + materi nyata) dengan Testing Library.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { allLessons } from '@base/entity/course.model';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { MemoryStorage } from '@base/security/storage.service';
import { bukaAlamat, ketuk, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { PengenalPalsu, PwaPalsu, sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { bacaBerkasTeks } from '@base/helper/util/berkas.util';
import { buatCadangan, teksCadangan } from '@service/backup.service';
import { act, fireEvent, screen, within } from '@testing-library/react';

afterEach(async () => { vi.restoreAllMocks(); await tutupSemua(); });

/** Membuka Profil untuk sebuah sesi. */
const buka = (sesi = sesiUji()) => bukaAlamat(sesi, '/profil').then((h) => ({ ...h, sesi }));

/** Mengetuk elemen lalu menunggu antrean janji selesai (kotak tanya dan pemuatan memakai janji). */
async function ketukTunggu(e: Element | null | undefined): Promise<void> {
  ketuk(e);
  await tunggu(5);
}

/** Tombol (atau saklar, radio) menurut nama aksesibelnya. */
const peran = (akar: HTMLElement, role: string, nama: string | RegExp): HTMLElement => within(akar).getByRole(role, { name: nama });

/** Mengisi kotak teks seperti pengetikan. */
function isi(kotak: HTMLElement, teks: string): void {
  fireEvent.change(kotak, { target: { value: teks } });
}

describe('Profil: ringkasan', () => {
  it('judul tab, satu h1, fokus awal ke judul, dan navigasi bawah menandai Profil', async () => {
    const { akar } = await buka();
    expect(document.title).toBe('Profil - Cilukata');
    expect(akar.querySelectorAll('h1')).toHaveLength(1);
    expect(document.activeElement).toBe(akar.querySelector('h1'));
    expect(peran(akar, 'link', 'Profil').getAttribute('aria-current')).toBe('page');
    expect(peran(akar, 'link', 'Belajar').getAttribute('href')).toBe('#/peta');
  });

  it('pelajar baru: nama bawaan, tingkat pemula, statistik nol, pelajaran Mode Anak (580)', async () => {
    const { akar } = await buka();
    expect(akar.querySelector('.profil__nama')?.textContent).toBe('Pelajar');
    expect(akar.querySelector('.profil__avatar')?.textContent).toBe('P');
    expect(akar.querySelector('.profil__tingkat')?.textContent).toBe('Pelajar Mandarin · Pemula 入门');
    expect(peran(akar, 'group', 'Hari beruntun: 0')).toBeTruthy();
    expect(peran(akar, 'group', 'Total poin: 0')).toBeTruthy();
    expect(peran(akar, 'group', 'Pelajaran selesai: 0/580')).toBeTruthy();
    expect(peran(akar, 'progressbar', 'Target harian').getAttribute('aria-valuenow')).toBe('0');
    expect(akar.textContent).toContain('0 / 30 poin hari ini');
  });

  it('statistik mengikuti kemajuan: XP, hari beruntun, pelajaran selesai, target harian, tingkat', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    const kursus = await sesi.course();
    const semua = kursus.sections.flatMap((b) => b.units.flatMap((u) => u.lessons));
    for (let i = 0; i < 13; i++) sesi.progress.finish(semua[i]!, 15);
    sesi.progress.recordStudy();
    const { akar } = await buka(sesi);
    expect(peran(akar, 'group', 'Pelajaran selesai: 13/634')).toBeTruthy();
    expect(peran(akar, 'group', 'Total poin: 195')).toBeTruthy();
    expect(peran(akar, 'group', 'Hari beruntun: 1')).toBeTruthy();
    expect(akar.querySelector('.profil__tingkat')?.textContent).toBe('Pelajar Mandarin · Dasar 初级');
    expect(peran(akar, 'progressbar', 'Target harian').getAttribute('aria-valuenow')).toBe('100');
  });
});

describe('Profil: nama pelajar', () => {
  it('mengubah nama: Enter menyimpan, kosong tidak mengubah, Esc membatalkan', async () => {
    const { akar, sesi } = await buka();
    await ketukTunggu(peran(akar, 'button', 'Ubah nama'));
    const kotak = peran(akar, 'textbox', 'Nama kamu');
    isi(kotak, '  Rani  ');
    fireEvent.keyDown(kotak, { key: 'Enter' });
    expect(sesi.progress.userName).toBe('Rani');
    expect(akar.querySelector('.profil__nama')?.textContent).toBe('Rani');
    expect(akar.querySelector('.profil__avatar')?.textContent).toBe('R');

    await ketukTunggu(peran(akar, 'button', 'Ubah nama'));
    isi(peran(akar, 'textbox', 'Nama kamu'), '   ');
    ketuk(peran(akar, 'button', 'Simpan nama'));
    expect(sesi.progress.userName).toBe('Rani');

    await ketukTunggu(peran(akar, 'button', 'Ubah nama'));
    isi(peran(akar, 'textbox', 'Nama kamu'), 'Batal');
    fireEvent.keyDown(peran(akar, 'textbox', 'Nama kamu'), { key: 'Escape' });
    expect(sesi.progress.userName).toBe('Rani');
    expect(akar.querySelector('.profil__nama')?.textContent).toBe('Rani');
  });

  it('kursus Mandarin: nama Mandarin disaring ke Hanzi, pratinjau pinyin, tersimpan, dan contoh kalimat tampil', async () => {
    const { akar, sesi } = await buka();
    expect(akar.textContent).toContain('Masih memakai Andi (安迪)');
    const kotak = peran(akar, 'textbox', 'Nama Mandarin') as HTMLInputElement;
    isi(kotak, '李 明 abc');
    expect(akar.textContent).toContain('Pinyin: lǐmíng');
    ketuk(peran(akar, 'button', 'Simpan nama Mandarin'));
    expect(sesi.progress.chineseName).toBe('李明');
    expect(kotak.value).toBe('李明');
    expect(akar.textContent).toContain('我叫李明。');
    expect(akar.textContent).toContain('Wǒ jiào Lǐmíng.');
    expect(akar.textContent).toContain('Andi (安迪) di semua pelajaran dan dialog diganti');
  });

  it('kursus Inggris: hanya keterangan, tanpa isian nama Mandarin', async () => {
    const sesi = sesiUji();
    sesi.progress.setLanguage('english');
    const { akar } = await buka(sesi);
    expect(within(akar).queryByRole('textbox', { name: 'Nama Mandarin' })).toBeNull();
    expect(akar.textContent).toContain('Masih memakai Andi. Ganti namamu di atas');
    sesi.progress.setUserName('Rani');
    const lagi = await bukaAlamat(sesi, '/profil');
    expect(lagi.akar.textContent).toContain('Hi, I\'m Rani.');
  });
});

describe('Profil: bahasa dan mode', () => {
  it('ganti bahasa: tersimpan, tingkat dan jumlah pelajaran mengikuti (Inggris 364 di Mode Anak), halaman tidak kosong', async () => {
    const { akar, sesi } = await buka();
    expect(peran(akar, 'radio', 'Belajar Mandarin').getAttribute('aria-checked')).toBe('true');
    await ketukTunggu(peran(akar, 'radio', 'Belajar Inggris'));
    await tunggu(20);
    expect(sesi.progress.language).toBe('english');
    expect(peran(akar, 'radio', 'Belajar Inggris').getAttribute('aria-checked')).toBe('true');
    expect(akar.querySelector('.profil__tingkat')?.textContent).toBe('Pelajar Inggris · Pemula · Beginner');
    expect(peran(akar, 'group', 'Pelajaran selesai: 0/364')).toBeTruthy();
    expect(peran(akar, 'switch', 'Tampilkan Cara baca')).toBeTruthy();
  });

  it('Mode Anak tercentang; ke Dewasa ditanya dulu, batal tidak mengubah', async () => {
    const { akar, sesi } = await buka();
    expect(peran(akar, 'radio', /Tanpa mikrofon/).getAttribute('aria-checked')).toBe('true');
    await ketukTunggu(peran(akar, 'radio', /Dengan mikrofon/));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain('Pindah ke mode dengan mikrofon?');
    await ketukTunggu(within(dialog).getByRole('button', { name: 'Batal' }));
    expect(sesi.modes.mode).toBe('anak');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('pindah ke Dewasa setelah setuju: jumlah pelajaran 634, keterangan Dewasa; kembali ke Anak tanpa tanya', async () => {
    const { akar, sesi } = await buka();
    await ketukTunggu(peran(akar, 'radio', /Dengan mikrofon/));
    await ketukTunggu(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ya, pindah' }));
    await tunggu(20);
    expect(sesi.modes.mode).toBe('dewasa');
    expect(peran(akar, 'radio', /Dengan mikrofon/).getAttribute('aria-checked')).toBe('true');
    expect(peran(akar, 'group', 'Pelajaran selesai: 0/634')).toBeTruthy();
    expect(akar.textContent).toContain('Semua materi dibuka.');
    await ketukTunggu(peran(akar, 'radio', /Tanpa mikrofon/));
    await tunggu(20);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sesi.modes.mode).toBe('anak');
    expect(peran(akar, 'group', 'Pelajaran selesai: 0/580')).toBeTruthy();
  });

  it('keterangan privasi suara selalu tampil dan menyebut server browser dan tanpa rekaman', async () => {
    const { akar } = await buka();
    const teks = akar.textContent ?? '';
    expect(teks).toContain('suaramu dikirim ke server pembuat browser');
    expect(teks).toContain('tidak menyimpan rekaman');
    expect(teks).toContain('Di mode tanpa mikrofon, mikrofon tidak pernah dipakai');
  });
});

describe('Profil: pengaturan', () => {
  it('mode bebas, efek suara, dan pinyin: saklar tersimpan dan terbaca di sesi berikutnya', async () => {
    const simpan = new MemoryStorage();
    const sesi = sesiUji({ storage: simpan });
    const { akar } = await buka(sesi);
    expect(peran(akar, 'switch', 'Mode bebas').getAttribute('aria-checked')).toBe('false');
    expect(peran(akar, 'switch', 'Efek suara').getAttribute('aria-checked')).toBe('true');
    expect(peran(akar, 'switch', 'Tampilkan Pinyin').getAttribute('aria-checked')).toBe('true');
    ketuk(peran(akar, 'switch', 'Mode bebas'));
    ketuk(peran(akar, 'switch', 'Efek suara'));
    ketuk(peran(akar, 'switch', 'Tampilkan Pinyin'));
    expect(peran(akar, 'switch', 'Mode bebas').getAttribute('aria-checked')).toBe('true');
    expect(peran(akar, 'switch', 'Efek suara').getAttribute('aria-checked')).toBe('false');
    const lagi = sesiUji({ storage: simpan });
    expect(lagi.progress.freeMode).toBe(true);
    expect(lagi.soundEffectsOn).toBe(false);
    expect(lagi.showPinyin).toBe(false);
  });

  it('menyalakan efek suara memutar satu bunyi contoh', async () => {
    const sesi = sesiUji();
    sesi.soundEffectsOn = false;
    const { akar } = await buka(sesi);
    ketuk(peran(akar, 'switch', 'Efek suara'));
    expect(sesi.efek.diputar).toEqual(['correct']);
    ketuk(peran(akar, 'switch', 'Efek suara'));
    expect(sesi.efek.diputar).toEqual(['correct']);
  });

  it('mode bebas membuka semua pelajaran di peta', async () => {
    const { akar, sesi } = await buka();
    ketuk(peran(akar, 'switch', 'Mode bebas'));
    const kursus = await sesi.course();
    expect(sesi.progress.isUnlocked(kursus.sections[0]!.units[0]!.lessons[1]!)).toBe(true);
  });
});

describe('Profil: latihan suara', () => {
  /** Sesi Dewasa dengan pengenal ucapan. */
  const dewasa = () => { const s = sesiUji({ recognizer: new PengenalPalsu(), now: () => new Date(2026, 11, 21, 14, 0).getTime() }); s.modes.chooseAdult(); return s; };

  it('Mode Anak: soal berbicara mati dan saklarnya terkunci dengan alasan', async () => {
    const { akar } = await buka(sesiUji({ recognizer: new PengenalPalsu() }));
    expect((peran(akar, 'switch', 'Soal berbicara') as HTMLButtonElement).disabled).toBe(true);
    expect(peran(akar, 'switch', 'Soal berbicara').getAttribute('aria-checked')).toBe('false');
    expect(akar.textContent).toContain('Selalu mati di mode tanpa mikrofon');
    expect(peran(akar, 'switch', 'Soal mendengar').getAttribute('aria-checked')).toBe('true');
  });

  it('Dewasa: mematikan satu jam menampilkan jam menyala lagi, bisa dinyalakan lebih awal', async () => {
    const sesi = dewasa();
    const { akar } = await buka(sesi);
    expect(peran(akar, 'switch', 'Soal berbicara').getAttribute('aria-checked')).toBe('true');
    ketuk(peran(akar, 'switch', 'Soal berbicara'));
    expect(sesi.userSpeakingOff).toBe(true);
    expect(sesi.speakingOff).toBe(true);
    expect(akar.textContent).toContain('Nonaktif sampai 15.00');
    ketuk(peran(akar, 'switch', 'Soal berbicara'));
    expect(sesi.userSpeakingOff).toBe(false);
    expect(sesi.speakingOff).toBe(false);
    ketuk(peran(akar, 'switch', 'Soal mendengar'));
    expect(sesi.userListeningOff).toBe(true);
    expect(akar.textContent).toContain('Nonaktif sampai 15.00');
  });

  it('browser tanpa pengenalan ucapan: soal berbicara terkunci dengan alasan, bahkan di Dewasa', async () => {
    const sesi = sesiUji();
    sesi.modes.chooseAdult();
    const { akar } = await buka(sesi);
    expect((peran(akar, 'switch', 'Soal berbicara') as HTMLButtonElement).disabled).toBe(true);
    expect(akar.textContent).toContain('Browser ini belum bisa mengenali ucapan');
  });

  it('perangkat tanpa suara Mandarin: soal mendengar terkunci dengan alasan', async () => {
    const sesi = sesiUji();
    sesi.suara.suara.delete('zh-CN');
    const { akar } = await buka(sesi);
    expect((peran(akar, 'switch', 'Soal mendengar') as HTMLButtonElement).disabled).toBe(true);
    expect(akar.textContent).toContain('belum punya suara Mandarin');
  });
});

describe('Profil: cadangan kemajuan', () => {
  /** Mengganti unduhan browser dengan tiruan yang menyimpan isi berkas. */
  function tiruUnduhan(): { berkas: () => Promise<string>; nama: () => string } {
    let blob: Blob | null = null;
    let nama = '';
    URL.createObjectURL = vi.fn((b: Blob) => { blob = b; return 'blob:tiruan'; });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { nama = this.download; });
    return { berkas: () => bacaBerkasTeks(blob!), nama: () => nama };
  }

  /** Memilih berkas pada isian berkas Profil. */
  async function pilihBerkas(akar: HTMLElement, isiBerkas: string, nama = 'cadangan.json'): Promise<void> {
    const input = akar.querySelector<HTMLInputElement>('input[type="file"]')!;
    await act(async () => { fireEvent.change(input, { target: { files: [new File([isiBerkas], nama, { type: 'application/json' })] } }); });
    await tunggu(10);
  }

  /** Cadangan benar untuk sesi lain: 2 pelajaran selesai dan 40 poin. */
  function cadanganContoh(ubah: (c: Record<string, unknown>) => void = () => {}): string {
    const lain = sesiUji();
    lain.progress.finish({ id: 'b1-u1-l1' }, 25);
    lain.progress.finish({ id: 'b1-u1-l2' }, 15);
    lain.progress.setUserName('Dari Lain');
    const c = JSON.parse(teksCadangan(buatCadangan(lain.progress.snapshot(), new Date('2026-12-01T05:00:00Z')))) as Record<string, unknown>;
    ubah(c);
    return JSON.stringify(c);
  }

  it('simpan berkas cadangan: nama berkas bertanggal, isi memuat kemajuan sekarang, pemberitahuan tampil', async () => {
    const unduhan = tiruUnduhan();
    const sesi = sesiUji();
    sesi.progress.finish({ id: 'x1' }, 30);
    const { akar } = await buka(sesi);
    ketuk(peran(akar, 'button', 'Simpan berkas cadangan'));
    expect(unduhan.nama()).toMatch(/^cilukata-cadangan-\d{4}-\d{2}-\d{2}\.json$/);
    const isiBerkas = JSON.parse(await unduhan.berkas()) as { aplikasi: string; format: number; kemajuan: { xp: number; completed: Record<string, number> } };
    expect(isiBerkas.aplikasi).toBe('cilukata-web');
    expect(isiBerkas.format).toBe(1);
    expect(isiBerkas.kemajuan.xp).toBe(30);
    expect(isiBerkas.kemajuan.completed).toEqual({ x1: 1 });
    expect(akar.textContent).toContain(`Berkas cadangan disimpan sebagai ${unduhan.nama()}.`);
  });

  it('pulihkan: berkas benar, tanya dulu (isi berkas disebut), setuju mengganti kemajuan dan statistik di layar', async () => {
    const { akar, sesi } = await buka();
    sesi.progress.addXP(500);
    await pilihBerkas(akar, cadanganContoh());
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.textContent).toContain('Ganti kemajuan sekarang?');
    expect(dialog.textContent).toContain('40 poin dan 2 pelajaran selesai, dibuat 1 Desember 2026');
    expect(sesi.progress.xp).toBe(500); // belum berubah sebelum setuju
    await ketukTunggu(within(dialog).getByRole('button', { name: 'Ya, ganti' }));
    await tunggu(10);
    expect(sesi.progress.xp).toBe(40);
    expect(sesi.progress.userName).toBe('Dari Lain');
    expect(peran(akar, 'group', 'Total poin: 40')).toBeTruthy();
    expect(akar.textContent).toContain('Kemajuan dipulihkan dari berkas cadangan.');
  });

  it('pulihkan lalu batal: kemajuan tidak berubah', async () => {
    const { akar, sesi } = await buka();
    sesi.progress.addXP(500);
    await pilihBerkas(akar, cadanganContoh());
    await ketukTunggu(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Batal' }));
    expect(sesi.progress.xp).toBe(500);
    expect(akar.textContent).not.toContain('dipulihkan');
  });

  it.each([
    ['bukan JSON', 'halo, ini bukan json', 'isinya tidak terbaca'],
    ['JSON lain', '{"xp": 5}', 'bukan cadangan Cilukata Web'],
    ['versi lebih baru', '__BARU__', 'versi Cilukata yang lebih baru'],
    ['isi rusak', '__RUSAK__', 'Isi berkas cadangan rusak'],
  ])('galat jelas dan kemajuan tidak berubah: %s', async (_nama, isiBerkas, pesanGalat) => {
    const { akar, sesi } = await buka();
    sesi.progress.addXP(500);
    const berkas = isiBerkas === '__BARU__' ? cadanganContoh((c) => { c.format = 99; })
      : isiBerkas === '__RUSAK__' ? cadanganContoh((c) => { c.kemajuan = { xp: -1 }; }) : isiBerkas;
    await pilihBerkas(akar, berkas);
    expect(within(akar).getByRole('alert').textContent).toContain(pesanGalat);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sesi.progress.xp).toBe(500);
  });

  it('berkas terlalu besar ditolak', async () => {
    const { akar, sesi } = await buka();
    await pilihBerkas(akar, ' '.repeat(2 * 1024 * 1024 + 1));
    expect(within(akar).getByRole('alert').textContent).toContain('terlalu besar');
    expect(sesi.progress.xp).toBe(0);
  });

  it('berkas yang tidak bisa dibaca: galat jelas', async () => {
    const { akar } = await buka();
    const input = akar.querySelector<HTMLInputElement>('input[type="file"]')!;
    const rusak = { size: 10 } as unknown as File; // bukan berkas sungguhan: FileReader menolaknya
    await act(async () => { fireEvent.change(input, { target: { files: [rusak] } }); });
    await tunggu(10);
    expect(within(akar).getByRole('alert').textContent).toContain('Berkas tidak bisa dibaca');
  });

  it('ekspor lalu impor di sesi lain memindahkan kemajuan (bolak-balik)', async () => {
    const unduhan = tiruUnduhan();
    const asal = sesiUji();
    asal.progress.finish({ id: 'b1-u1-l1' }, 25);
    asal.progress.setUserName('Pindahan');
    const a = await buka(asal);
    ketuk(peran(a.akar, 'button', 'Simpan berkas cadangan'));
    const teks = await unduhan.berkas();
    const tujuan = sesiUji();
    const { akar } = await buka(tujuan);
    await pilihBerkas(akar, teks);
    await ketukTunggu(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ya, ganti' }));
    expect(tujuan.progress.snapshot()).toEqual(asal.progress.snapshot());
  });

  it('penyimpanan: belum dijaga ada tombol minta; setelah diberikan status berubah; ditolak diberi tahu', async () => {
    let dijaga = false;
    const sesi = sesiUji({ penyimpananBrowser: { persisted: async () => dijaga, persist: async () => { dijaga = true; return true; } } });
    const { akar } = await buka(sesi);
    await tunggu(10);
    expect(akar.textContent).toContain('Browser belum berjanji menjaga data');
    await ketukTunggu(peran(akar, 'button', 'Minta browser menjaga data'));
    expect(akar.textContent).toContain('Browser sudah berjanji menjaga data');
    expect(within(akar).queryByRole('button', { name: 'Minta browser menjaga data' })).toBeNull();

    const ditolak = sesiUji({ penyimpananBrowser: { persisted: async () => false, persist: async () => false } });
    const b = await buka(ditolak);
    await ketukTunggu(peran(b.akar, 'button', 'Minta browser menjaga data'));
    expect(b.akar.textContent).toContain('Browser belum mau menjaga data');
  });

  it('browser yang sudah berjanji: tanpa tombol minta', async () => {
    const sesi = sesiUji({ penyimpananBrowser: { persisted: async () => true } });
    const { akar } = await buka(sesi);
    await tunggu(10);
    expect(akar.textContent).toContain('Browser sudah berjanji menjaga data');
    expect(within(akar).queryByRole('button', { name: 'Minta browser menjaga data' })).toBeNull();
  });

  it('ruang penyimpanan penuh: peringatan tampil di bagian cadangan', async () => {
    const sesi = sesiUji();
    sesi.progress.saveOk = false;
    const { akar } = await buka(sesi);
    expect(akar.textContent).toContain('Ruang penyimpanan browser penuh');
  });
});

describe('Profil: atur ulang dan tentang', () => {
  it('atur ulang: tanya dulu; setuju menghapus kemajuan tetapi nama, bahasa, dan pengaturan tetap; batal tidak mengubah', async () => {
    const sesi = sesiUji();
    sesi.progress.finish({ id: 'b1-u1-l1' }, 25);
    sesi.progress.setUserName('Rani');
    sesi.showPinyin = false;
    const { akar } = await buka(sesi);
    await ketukTunggu(peran(akar, 'button', 'Atur ulang kemajuan'));
    expect(screen.getByRole('alertdialog').textContent).toContain('Atur ulang kemajuan?');
    await ketukTunggu(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Batal' }));
    expect(sesi.progress.xp).toBe(25);

    await ketukTunggu(peran(akar, 'button', 'Atur ulang kemajuan'));
    await ketukTunggu(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ya, atur ulang' }));
    expect(sesi.progress.xp).toBe(0);
    expect(sesi.progress.isCompleted({ id: 'b1-u1-l1' })).toBe(false);
    expect(sesi.progress.userName).toBe('Rani');
    expect(sesi.showPinyin).toBe(false);
    expect(peran(akar, 'group', 'Total poin: 0')).toBeTruthy();
    expect(akar.textContent).toContain('Kemajuan sudah diatur ulang.');
  });

  it('tentang: Mandarin memuat atribusi CC-CEDICT dan Make Me a Hanzi; Inggris tanpa atribusi kamus', async () => {
    const { akar, sesi } = await buka();
    expect(akar.textContent).toContain('CC-CEDICT (MDBG, lisensi CC BY-SA 4.0)');
    expect(akar.textContent).toContain('Make Me a Hanzi (Arphic Public License)');
    expect(akar.textContent).toContain('Bahasa Mandarin dari Nol');
    sesi.progress.setLanguage('english');
    const lagi = await bukaAlamat(sesi, '/profil');
    expect(lagi.akar.textContent).not.toContain('CC-CEDICT');
    expect(lagi.akar.textContent).toContain('Bahasa Inggris dari Nol');
    sesi.progress.setLanguage('japanese');
    const jepang = await bukaAlamat(sesi, '/profil');
    expect(jepang.akar.textContent).toContain('JMdict (EDRDG, lisensi CC BY-SA 4.0)');
    expect(jepang.akar.querySelector('a[href="./licenses/LISENSI-KAMUS-JEPANG.txt"]')).not.toBeNull();
    expect(jepang.akar.textContent).toContain('KanjiVG (Ulrich Apel, lisensi CC BY-SA 3.0)');
    expect(jepang.akar.querySelector('a[href="./licenses/LISENSI-KANJIVG.txt"]')).not.toBeNull();
  });
});

describe('Profil: pemakaian tanpa internet dan pembaruan', () => {
  it.each([
    ['tidak-aktif', 'Belum bisa dipakai tanpa internet di sini'],
    ['mendaftar', 'Sedang menyimpan aplikasi'],
    ['siap-offline', 'Sudah bisa dipakai tanpa internet: kerangka aplikasi'],
    ['pembaruan', 'Versi baru menunggu diperbarui'],
  ] as const)('status %s menampilkan keterangan yang sesuai', async (status, kalimat) => {
    const pwa = new PwaPalsu();
    pwa.status = status;
    const { akar } = await buka(sesiUji({ pwa }));
    expect(akar.textContent).toContain(kalimat);
  });

  it('versi baru: kartu pembaruan tampil di Profil dan tombolnya bekerja', async () => {
    const pwa = new PwaPalsu();
    const { akar } = await buka(sesiUji({ pwa }));
    expect(within(akar).queryByRole('region', { name: 'Versi baru tersedia' })).toBeNull();
    pwa.atur('pembaruan');
    ketuk(within(akar).getByRole('button', { name: 'Perbarui sekarang' }));
    expect(pwa.diperbarui).toBe(1);
  });
});

describe('Navigasi bawah antara Belajar dan Profil', () => {
  it('dari Profil ke Belajar dan kembali lewat tautan', async () => {
    const { akar } = await buka();
    await act(async () => { fireEvent.click(peran(akar, 'link', 'Belajar')); window.location.hash = '#/peta'; });
    await tunggu(30);
    expect(window.location.hash).toBe('#/peta');
    expect(akar.querySelector('.peta')).toBeTruthy();
    expect(peran(akar, 'link', 'Belajar').getAttribute('aria-current')).toBe('page');
    await act(async () => { window.location.hash = '#/profil'; });
    await tunggu(30);
    expect(akar.querySelector('.profil')).toBeTruthy();
  });
});

describe('Profil: pengingat harian', () => {
  it('tanpa dukungan browser: saklar mati dan dijelaskan', async () => {
    const { akar } = await buka();
    expect((peran(akar, 'switch', 'Pengingat harian') as HTMLButtonElement).disabled).toBe(true);
    expect(akar.textContent).toContain('Browser ini tidak mendukung notifikasi');
  });

  it('menyalakan meminta izin, menampilkan jam dan keterangan jujur, dan jam tersimpan', async () => {
    let izin: 'default' | 'granted' = 'default';
    const sesi = sesiUji({ notif: { didukung: true, izin: () => izin, minta: async () => (izin = 'granted'), tampilkan: async () => {} } });
    const { akar } = await buka(sesi);
    ketuk(peran(akar, 'switch', 'Pengingat harian'));
    await tunggu();
    expect(sesi.progress.reminderOn).toBe(true);
    expect(akar.textContent).toContain('hanya muncul selama halaman Cilukata masih terbuka');
    const jam = akar.querySelector('input[type="time"]') as HTMLInputElement;
    expect(jam.value).toBe('19:00');
    fireEvent.change(jam, { target: { value: '07:30' } });
    expect(sesi.progress.reminderMinutes).toBe(450);
  });

  it('izin ditolak: tetap mati dan diberi tahu', async () => {
    const sesi = sesiUji({ notif: { didukung: true, izin: () => 'default', minta: async () => 'denied', tampilkan: async () => {} } });
    const { akar } = await buka(sesi);
    ketuk(peran(akar, 'switch', 'Pengingat harian'));
    await tunggu();
    expect(sesi.progress.reminderOn).toBe(false);
    expect(akar.textContent).toContain('Izin notifikasi belum diberikan.');
  });
});

describe('Profil: stiker', () => {
  it('menampilkan album stiker dari pelajaran yang sudah selesai', async () => {
    const sesi = sesiUji();
    sesi.progress.finish({ id: allLessons(materiNyata('mandarin'))[0]!.id }, 10);
    await buka(sesi);
    expect(screen.getByRole('heading', { name: 'Stiker saya · 1 dari 12' })).toBeTruthy();
  });
});
