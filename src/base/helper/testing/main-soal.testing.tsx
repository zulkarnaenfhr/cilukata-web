// Pembantu tes halaman: membuka aplikasi di sebuah alamat dan "memainkan" soal lewat DOM seperti pelajar sungguhan.
// Memakai Testing Library; tiap ketukan lewat `fireEvent` sehingga gambar ulang React selesai sebelum baris berikutnya.
import { App } from '@app/app.component';
import type { Course, Exercise } from '@base/entity/course.model';
import { clearCourseCache } from '@resolver/course.resolver';
import { clearPanggilanCache } from '@resolver/panggilan-data.resolver';
import type { Session, SessionDeps } from '@service/session.service';
import { act, cleanup, fireEvent, render, type RenderResult } from '@testing-library/react';
import { vi } from 'vitest';
import { pinyinNyataMentah } from './materi.testing';
import { sesiUji, tunggu } from './sesi.testing';

/** Render terakhir, dilepas sebelum membuka alamat berikutnya. */
let aktif: RenderResult | null = null;

/** Melepas semua tampilan dan membersihkan halaman serta cache materi. */
export async function tutupSemua(): Promise<void> {
  aktif = null;
  cleanup();
  clearCourseCache(); // materi buatan tes tidak boleh bocor ke tes berikutnya
  clearPanggilanCache();
  window.location.hash = '';
  await tunggu(5);
}

/** Menunggu sampai keterangan "memuat" hilang (data selesai dimuat). Memakai antrean janji saja, jadi aman dengan pewaktu palsu. */
async function tungguMemuat(akar: HTMLElement): Promise<void> {
  for (let i = 0; i < 40 && akar.querySelector('.memuat'); i++) {
    await act(async () => { for (let j = 0; j < 30; j++) await Promise.resolve(); });
  }
}

/** Membuka aplikasi di sebuah alamat dan menunggu halamannya siap. */
export async function bukaAlamat(sesi: Session, alamat: string): Promise<{ akar: HTMLElement }> {
  aktif?.unmount();
  window.location.hash = '#' + alamat;
  let hasil!: RenderResult;
  await act(async () => { hasil = render(<App sesi={sesi} win={window} />); });
  aktif = hasil;
  await tungguMemuat(hasil.container);
  return { akar: hasil.container };
}

/** Menunggu `ms` milidetik pada pewaktu palsu (`vi.useFakeTimers`) dan menyelesaikan gambar ulangnya. */
export function majuWaktu(ms: number): void {
  act(() => { vi.advanceTimersByTime(ms); });
}

/** Mengetuk sebuah elemen. */
export function ketuk(e: Element | null | undefined): void {
  if (!e) throw new Error('Elemen yang diketuk tidak ada');
  fireEvent.click(e);
}

/** Sesi dengan satu kursus kecil buatan (satu pelajaran "t-1") dan Mode Dewasa, untuk tes yang butuh soal tertentu. */
export function sesiKecil(soal: Exercise[], tambahan: Partial<Course> = {}, deps: SessionDeps = {}): Session & { suara: ReturnType<typeof sesiUji>['suara']; efek: ReturnType<typeof sesiUji>['efek'] } {
  const kursus: Course = {
    title: 'Uji',
    sections: [{ id: 's1', title: 'Bagian uji', subtitle: 'Sub', units: [
      { id: 'u1', title: 'Unit 1', subtitle: 'Unit uji', color: '#000000', lessons: [
        { id: 't-1', title: 'Pelajaran uji', subtitle: 'Sub uji', icon: 'book.fill', exercises: soal },
        { id: 't-2', title: 'Pelajaran dua', subtitle: 'Sub dua', icon: 'book.fill', exercises: [{ type: 'info', title: 'Dua', body: 'x', examples: [], key: 'zh:2' }] },
      ] },
    ] }],
    ...tambahan,
  };
  clearCourseCache();
  const sesi = sesiUji({ fetcher: (url) => Promise.resolve(url.includes('pinyin') ? pinyinNyataMentah() : kursus), ...deps });
  sesi.modes.chooseAdult();
  return sesi;
}

/** Tombol dengan teks tertentu di dalam `akar` (null bila tidak ada). */
export function tombolBerteks(akar: ParentNode, teks: string): HTMLButtonElement | null {
  return [...akar.querySelectorAll('button')].find((b) => b.textContent?.trim() === teks) ?? null;
}

/** Mengetuk tombol bernama `teks`; gagal bila tidak ada atau mati. */
export function klik(akar: ParentNode, teks: string): void {
  const b = tombolBerteks(akar, teks);
  if (!b) throw new Error(`Tombol "${teks}" tidak ada. Tombol yang ada: ${[...akar.querySelectorAll('button')].map((x) => x.textContent?.trim()).join(' | ')}`);
  if (b.disabled) throw new Error(`Tombol "${teks}" mati`);
  ketuk(b);
}

/** True bila layar hasil sedang tampil. */
export function adaHasil(akar: ParentNode): boolean {
  return akar.querySelector('.hasil') !== null;
}

/** Teks petunjuk soal yang sedang tampil. */
export function petunjukSekarang(akar: ParentNode): string {
  return akar.querySelector('.soal__petunjuk')?.textContent ?? '';
}

/** Opsi (tombol) yang teksnya persis `teks`. */
export function opsi(akar: ParentNode, teks: string): HTMLButtonElement {
  const b = [...akar.querySelectorAll<HTMLButtonElement>('.opsi:not(.ubin)')].find((x) => x.querySelector('.opsi__teks')?.textContent === teks);
  if (!b) throw new Error(`Opsi "${teks}" tidak ada`);
  return b;
}

/**
 * Menjawab soal yang sedang tampil seperti pelajar: benar atau salah dengan sengaja.
 * Mengembalikan setelah tombol Lanjut di panel ditekan (soal berikutnya atau hasil sudah tampil).
 */
export function jawab(akar: HTMLElement, soal: Exercise, benar: boolean): void {
  switch (soal.type) {
    case 'info':
      klik(akar, 'Lanjut');
      return;
    case 'choice':
    case 'listen': {
      const pilih = benar ? soal.options![0]! : soal.options!.find((o) => o !== soal.options![0])!;
      ketuk(opsi(akar, pilih));
      klik(akar, 'Periksa');
      klik(akar, 'Lanjut');
      return;
    }
    case 'build': {
      const potongan = soal.answer ?? [];
      // Salah dengan sengaja: hanya satu pengecoh (atau urutan terbalik bila tak ada pengecoh).
      const isiSusunan = benar ? potongan : (soal.distractors?.length ? [soal.distractors[0]!] : [...potongan].reverse());
      for (const t of isiSusunan) ketuk(ubinBank(akar, t));
      klik(akar, 'Periksa');
      klik(akar, 'Lanjut');
      return;
    }
    case 'match': {
      const [kiri, kanan] = akar.querySelectorAll('.pasang__kolom');
      for (const [l, r] of soal.pairs ?? []) {
        ketuk(kotakPasang(kiri!, l!));
        ketuk(kotakPasang(kanan!, r!));
      }
      klik(akar, 'Lanjut');
      return;
    }
    case 'dialog': {
      for (let i = 0; i < 100 && [...akar.querySelectorAll('button')].some((b) => b.textContent?.startsWith('Baris berikutnya')); i++) {
        ketuk([...akar.querySelectorAll('button')].find((b) => b.textContent?.startsWith('Baris berikutnya'))!);
      }
      klik(akar, 'Lanjut');
      return;
    }
    case 'write':
      fireEvent.change(akar.querySelector('.ketik__isian')!, { target: { value: benar ? soal.answer![0]! : 'zzz' } });
      klik(akar, 'Periksa');
      klik(akar, 'Lanjut');
      return;
    case 'speak':
      // Tanpa pengenalan ucapan soal bicara hanya bacaan: Periksa langsung aktif.
      klik(akar, 'Periksa');
      klik(akar, 'Lanjut');
      return;
  }
}

/** Ubin di bank susunan yang teksnya `teks` dan masih bisa dipakai. */
export function ubinBank(akar: ParentNode, teks: string): HTMLButtonElement {
  const b = [...akar.querySelectorAll<HTMLButtonElement>('.susun__bank .ubin')].find((x) => !x.disabled && x.textContent === teks);
  if (!b) throw new Error(`Ubin "${teks}" tidak ada di bank`);
  return b;
}

/** Kotak pasangan di sebuah kolom yang teksnya `teks` dan belum terpasang. */
export function kotakPasang(kolom: ParentNode, teks: string): HTMLButtonElement {
  const b = [...kolom.querySelectorAll<HTMLButtonElement>('.opsi')].find((x) => !x.disabled && x.textContent === teks);
  if (!b) throw new Error(`Kotak "${teks}" tidak ada`);
  return b;
}
