// Pemuat materi: mengambil `course.json` / `course_en.json` / `course_ja.json`, memeriksa bentuknya, lalu menyiapkannya
// (saringan Mode Anak, lalu ganti nama pelajar). Padanan `CourseLoader` di iOS.
//
// Materi Jepang dipecah per tingkat: course_ja.json (Dasar dan N5) mendaftar berkas tingkat lanjut di `lanjutan`, dan
// pemuat menggabungkannya. Service worker hanya pra-simpan berkas pertama; berkas lanjutan disimpan saat diambil.
//
// Urutan penting dan sama dengan iOS:
//   1. `key` tiap soal sudah ada di berkas (dibuat saat disalin dari materi asli), jadi tidak berubah
//      karena saringan atau ganti nama.
//   2. Saringan dijalankan sebelum nama diganti: pengguna bernama "Bir" tidak boleh kehilangan materi.
//   3. Nama diganti paling akhir.
import { languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import type { Course } from '@base/entity/course.model';
import { muatLabelJepang } from '@base/helper/message/label.message';
import { environment } from '@env/environment';
import { applyLearnerName, isOriginalName, ORIGINAL_NAME, type LearnerName } from '@base/entity/learner-name.model';

/** Fungsi pengambil data. Di browser memakai `fetch`; tes memberi pengambil sendiri. */
export type DataFetcher = (url: string) => Promise<unknown>;

/** Pilihan menyiapkan kursus. */
export interface PrepareOptions {
  /** Nama pelajar pengganti Andi. Bawaan: nama asli (tidak ada yang diganti). */
  learner?: LearnerName;
  /** Saringan Mode Anak (`ContentFilter.kids`, tugas T8). Dijalankan sebelum nama diganti. */
  filter?: (course: Course) => Course;
}

/** Galat khusus bila materi tidak bisa dimuat atau bentuknya salah. */
export class CourseLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CourseLoadError';
  }
}

/** Pengambil bawaan: `fetch` ke folder `data/` di samping aplikasi (mengikuti `base` Vite). */
const fetchJson: DataFetcher = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new CourseLoadError(`Materi tidak bisa dimuat (${res.status}): ${url}`);
  return res.json();
};

/** Materi asli per bahasa yang sudah dimuat. Isinya tidak boleh diubah. */
const cache = new Map<AppLanguage, Course>();

/** Mengosongkan cache (untuk tes). */
export function clearCourseCache(): void {
  cache.clear();
}

/** Alamat berkas materi relatif terhadap halaman. */
export function courseUrl(language: AppLanguage): string {
  return alamatData(languageInfo(language).courseFile);
}

const alamatData = (nama: string): string => `${import.meta.env?.BASE_URL ?? './'}${environment.folderData}${nama}`;

/** True bila materi bahasa ini sudah dimuat utuh (semua tingkat). */
export function materiLengkap(language: AppLanguage): boolean {
  return cache.has(language);
}

/** True bila nilai berbentuk objek biasa. */
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Memeriksa bentuk dasar materi (bagian, unit, pelajaran, soal) dan mengembalikannya sebagai `Course`.
 * Isi tiap soal diperiksa lengkap oleh `tools/periksa-materi.mjs`; di sini cukup agar aplikasi tidak
 * jatuh karena berkas kosong atau salah alamat.
 * @throws CourseLoadError bila bentuk salah
 */
export function parseCourse(data: unknown): Course {
  if (!isRecord(data) || typeof data.title !== 'string' || !Array.isArray(data.sections))
    throw new CourseLoadError('Materi tidak valid: judul atau daftar bagian hilang');
  for (const s of data.sections) {
    if (!isRecord(s) || typeof s.id !== 'string' || !Array.isArray(s.units)) throw new CourseLoadError('Materi tidak valid: bagian rusak');
    for (const u of s.units) {
      if (!isRecord(u) || typeof u.id !== 'string' || !Array.isArray(u.lessons)) throw new CourseLoadError(`Materi tidak valid: unit rusak di ${s.id}`);
      for (const l of u.lessons) {
        if (!isRecord(l) || typeof l.id !== 'string' || !Array.isArray(l.exercises))
          throw new CourseLoadError(`Materi tidak valid: pelajaran rusak di ${u.id}`);
      }
    }
  }
  return data as unknown as Course;
}

/**
 * Menggabungkan berkas tingkat lanjut ke materi awal. Tingkat yang tidak bisa diambil (belum pernah dibuka lalu putus)
 * dan semua tingkat di atasnya dilewati, supaya urutan pelajaran tidak bolong; `utuh` menjadi false.
 */
async function gabungLanjutan(awal: Course, fetcher: DataFetcher): Promise<{ course: Course; utuh: boolean }> {
  if (!awal.lanjutan?.length) return { course: awal, utuh: true };
  const hasil = await Promise.allSettled(awal.lanjutan.map(async (l) => parseCourse(await fetcher(`${alamatData(l.berkas)}?v=${l.versi}`))));
  const sections = [...awal.sections];
  for (const h of hasil) {
    if (h.status === 'rejected') return { course: { title: awal.title, sections }, utuh: false };
    sections.push(...h.value.sections);
  }
  return { course: { title: awal.title, sections }, utuh: true };
}

/**
 * Mengambil materi asli satu bahasa (dari cache bila sudah pernah dimuat). Materi yang belum utuh tidak diingat,
 * jadi dicoba lagi pada pemanggilan berikutnya.
 * Hasilnya dipakai bersama, jadi jangan diubah; pakai `prepareCourse` untuk versi yang siap tampil.
 */
export async function loadRawCourse(language: AppLanguage, fetcher: DataFetcher = fetchJson): Promise<Course> {
  const cached = cache.get(language);
  if (cached) return cached;
  // Judul Inggris kursus Jepang ikut dimuat apa pun bahasa tampilannya: bahasa bisa diganti saat materi sudah tersimpan.
  // Diambil berbarengan dengan materi; `muatLabelJepang` tidak pernah gagal.
  const judul = language === 'japanese' ? muatLabelJepang() : undefined;
  const { course, utuh } = await gabungLanjutan(parseCourse(await fetcher(courseUrl(language))), fetcher);
  await judul;
  if (utuh) cache.set(language, course);
  return course;
}

/** Mengganti nama di semua teks (bukan nama kolom) pada nilai JSON; mengembalikan salinan baru. */
function renameDeep(value: unknown, learner: LearnerName): unknown {
  if (typeof value === 'string') return applyLearnerName(learner, value);
  if (Array.isArray(value)) return value.map((v) => renameDeep(v, learner));
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = renameDeep(v, learner);
    return out;
  }
  return value;
}

/**
 * Menyiapkan materi untuk ditampilkan: saring dulu, lalu ganti nama pelajar.
 * Materi asli tidak diubah. Bila tidak ada saringan dan nama asli, materi dikembalikan apa adanya.
 */
export function prepareCourse(raw: Course, options: PrepareOptions = {}): Course {
  const learner = options.learner ?? ORIGINAL_NAME;
  let course = raw;
  if (options.filter) course = options.filter(course);
  if (!isOriginalName(learner)) course = renameDeep(course, learner) as Course;
  return course;
}

/**
 * Memuat dan menyiapkan kursus dalam satu langkah.
 * @param language bahasa yang dipelajari
 * @param options nama pelajar dan saringan
 * @param fetcher pengambil data (bawaan `fetch`)
 */
export async function loadCourse(language: AppLanguage, options: PrepareOptions = {}, fetcher?: DataFetcher): Promise<Course> {
  return prepareCourse(await loadRawCourse(language, fetcher), options);
}
