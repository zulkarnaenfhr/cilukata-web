// Pembantu tes layar pelajaran: membuka pelajaran dan "memainkan" soal lewat DOM seperti pelajar sungguhan.
import { buatAplikasi } from '@app/app.routes';
import type { Router } from '@app/router';
import type { Session } from '@service/session.service';
import type { Course, Exercise } from '@base/entity/course.model';
import { clearCourseCache } from '@resolver/course.resolver';
import { mdPolos } from '@base/components/markdown.component';
import { sesiUji, tunggu } from './sesi.testing';

/** Mendaftar router yang sedang jalan supaya bisa dihentikan di `afterEach`. */
let aktif: Router | null = null;

/** Menghentikan router terakhir dan membersihkan halaman. */
export async function tutupSemua(): Promise<void> {
  aktif?.stop();
  aktif = null;
  clearCourseCache(); // materi buatan tes tidak boleh bocor ke tes berikutnya
  document.body.innerHTML = '';
  window.location.hash = '';
  await tunggu(5);
}

/** Membuka aplikasi di sebuah alamat dan menunggu layarnya siap. */
export async function bukaAlamat(sesi: Session, alamat: string): Promise<{ akar: HTMLElement; router: Router }> {
  aktif?.stop();
  const akar = document.createElement('div');
  document.body.appendChild(akar);
  window.location.hash = '#' + alamat;
  const router = buatAplikasi(akar, sesi, window);
  aktif = router;
  router.start();
  await router.ready;
  return { akar, router };
}

/** Sesi dengan satu kursus kecil buatan (satu pelajaran "t-1") dan Mode Dewasa, untuk tes yang butuh soal tertentu. */
export function sesiKecil(soal: Exercise[], tambahan: Partial<Course> = {}): Session & { suara: ReturnType<typeof sesiUji>['suara']; efek: ReturnType<typeof sesiUji>['efek'] } {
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
  const sesi = sesiUji({ fetcher: () => Promise.resolve(kursus) });
  sesi.modes.chooseAdult();
  return sesi;
}

/** Tombol dengan teks tertentu di dalam `akar` (null bila tidak ada). */
export function tombolBerteks(akar: ParentNode, teks: string): HTMLButtonElement | null {
  return [...akar.querySelectorAll('button')].find((b) => b.textContent?.trim() === teks) ?? null;
}

/** Mengklik tombol bernama `teks`; gagal bila tidak ada atau mati. */
export function klik(akar: ParentNode, teks: string): void {
  const b = tombolBerteks(akar, teks);
  if (!b) throw new Error(`Tombol "${teks}" tidak ada. Tombol yang ada: ${[...akar.querySelectorAll('button')].map((x) => x.textContent?.trim()).join(' | ')}`);
  if (b.disabled) throw new Error(`Tombol "${teks}" mati`);
  b.click();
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
      opsi(akar, pilih).click();
      klik(akar, 'Periksa');
      klik(akar, 'Lanjut');
      return;
    }
    case 'build': {
      const potongan = soal.answer ?? [];
      // Salah dengan sengaja: hanya satu pengecoh (atau urutan terbalik bila tak ada pengecoh).
      const isiSusunan = benar ? potongan : (soal.distractors?.length ? [soal.distractors[0]!] : [...potongan].reverse());
      for (const t of isiSusunan) ubinBank(akar, t).click();
      klik(akar, 'Periksa');
      klik(akar, 'Lanjut');
      return;
    }
    case 'match': {
      const [kiri, kanan] = akar.querySelectorAll('.pasang__kolom');
      for (const [l, r] of soal.pairs ?? []) {
        kotakPasang(kiri!, l!).click();
        kotakPasang(kanan!, r!).click();
      }
      klik(akar, 'Lanjut');
      return;
    }
    case 'dialog': {
      for (let i = 0; i < 100 && [...akar.querySelectorAll('button')].some((b) => b.textContent?.startsWith('Baris berikutnya')); i++) {
        [...akar.querySelectorAll('button')].find((b) => b.textContent?.startsWith('Baris berikutnya'))!.click();
      }
      klik(akar, 'Lanjut');
      return;
    }
    case 'speak':
      // Sebelum penilaian ucapan ada (T15) soal bicara hanya bacaan: Periksa langsung aktif.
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

/** Petunjuk sebuah soal tanpa tanda markdown, untuk dibandingkan dengan yang tampil. */
export function petunjukSoal(soal: Exercise): string {
  return mdPolos(soal.prompt ?? soal.title ?? '');
}
