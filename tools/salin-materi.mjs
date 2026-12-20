// Menyalin materi dari repo iOS ke public/ dan mencatat asalnya di public/data/ASAL.json.
// Repo iOS hanya DIBACA. Materi tidak diedit di sini: perubahan dibuat di iOS lalu disalin ulang.
//
// Pemakaian:  node tools/salin-materi.mjs [--sumber <folder repo iOS>]
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tambahKunci } from './kunci-soal.mjs';

const folderProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUMBER_BAWAAN = '/Users/zulkarnaenfhr/Belajar/Mandarin';
const RES = 'MandarinApp/Sources/Resources';

/**
 * Daftar berkas yang disalin. `dari` relatif terhadap repo iOS, `ke` relatif terhadap proyek ini.
 * `bahasa` diisi untuk berkas kursus: soalnya diberi `key` saat disalin.
 */
export const DAFTAR_BERKAS = [
  { dari: `${RES}/course.json`, ke: 'public/data/course.json', bahasa: 'zh' },
  { dari: `${RES}/course_en.json`, ke: 'public/data/course_en.json', bahasa: 'en' },
  { dari: `${RES}/kamus_anak.json`, ke: 'public/data/kamus_anak.json' },
  { dari: `${RES}/cerita_vc.json`, ke: 'public/data/cerita_vc.json' }, // disiapkan untuk fase 3
  { dari: 'docs/05-daftar-saring-anak.txt', ke: 'public/data/05-daftar-saring-anak.txt' },
  { dari: 'docs/06-daftar-saring-kamus.txt', ke: 'public/data/06-daftar-saring-kamus.txt' },
  ...['complete', 'correct', 'match', 'wrong'].map((n) => ({
    dari: `${RES}/Sounds/${n}.wav`,
    ke: `public/sounds/${n}.wav`,
  })),
];

/** SHA-256 heksadesimal dari isi berkas (Buffer). */
export function sha256(isi) {
  return createHash('sha256').update(isi).digest('hex');
}

/** Menjalankan git di repo sumber (hanya perintah baca) dan mengembalikan keluarannya. */
function git(sumber, ...argumen) {
  return execFileSync('git', ['-C', sumber, ...argumen], { encoding: 'utf8' }).trim();
}

/**
 * Menyalin semua berkas dan menulis ASAL.json.
 * @param {{sumber?: string, tujuan?: string, tanggal?: string}} opsi
 *   sumber = folder repo iOS; tujuan = folder proyek ini; tanggal = "YYYY-MM-DD" (bawaan: hari ini)
 * @returns {{commit: string, tanggal: string, berkas: any[]}} isi ASAL.json yang ditulis
 */
export function salinMateri({ sumber = SUMBER_BAWAAN, tujuan = folderProyek, tanggal } = {}) {
  const commit = git(sumber, 'rev-parse', 'HEAD');
  const berkas = [];
  for (const item of DAFTAR_BERKAS) {
    const asli = fs.readFileSync(path.join(sumber, item.dari));
    let isi = asli;
    if (item.bahasa) {
      // Key dihitung dari materi asli (sebelum disaring atau diganti nama), lalu ditulis ringkas.
      const course = JSON.parse(asli.toString('utf8'));
      tambahKunci(course, item.bahasa);
      isi = Buffer.from(JSON.stringify(course), 'utf8');
    }
    const keBerkas = path.join(tujuan, item.ke);
    fs.mkdirSync(path.dirname(keBerkas), { recursive: true });
    fs.writeFileSync(keBerkas, isi);
    // Berkas dianggap bersih bila sama dengan yang ada di commit (tidak ada perubahan yang belum di-commit).
    const bersih = git(sumber, 'status', '--porcelain', '--', item.dari) === '';
    berkas.push({
      dari: item.dari,
      ke: item.ke,
      sumberSha256: sha256(asli),
      sumberUkuran: asli.length,
      sha256: sha256(isi),
      ukuran: isi.length,
      diubah: Boolean(item.bahasa), // true = ditambah kolom key
      bersihDiSumber: bersih,
    });
  }
  const asal = {
    catatan:
      'Dibuat oleh tools/salin-materi.mjs. Jangan diedit; ubah materi di repo iOS lalu salin ulang. ' +
      'sumberSha256 = berkas asli; sha256 = berkas salinan di sini (berbeda hanya bila diubah = diberi key).',
    sumberRepo: 'Mandarin (repo iOS Cilukata)',
    commit,
    tanggal: tanggal ?? new Date().toLocaleDateString('sv-SE'),
    berkas,
  };
  fs.writeFileSync(path.join(tujuan, 'public/data/ASAL.json'), JSON.stringify(asal, null, 2) + '\n');
  return asal;
}

// Dijalankan langsung dari terminal (bukan saat diimpor oleh tes).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--sumber');
  const sumber = i >= 0 ? process.argv[i + 1] : SUMBER_BAWAAN;
  const asal = salinMateri({ sumber });
  const kotor = asal.berkas.filter((b) => !b.bersihDiSumber).map((b) => b.dari);
  console.log(`Disalin ${asal.berkas.length} berkas dari commit ${asal.commit.slice(0, 7)}.`);
  if (kotor.length) console.warn(`PERINGATAN: berkas belum di-commit di sumber: ${kotor.join(', ')}`);
}
