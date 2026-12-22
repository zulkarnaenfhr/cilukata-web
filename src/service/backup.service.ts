// Berkas cadangan kemajuan: ekspor ke berkas JSON dan impor kembali dengan pemeriksaan. Karena data hanya ada di
// browser (tanpa akun), berkas ini satu-satunya cara memindahkan kemajuan ke perangkat lain atau menyelamatkannya
// bila data browser terhapus. Yang dicadangkan kemajuan, kartu hafalan, catatan latihan menulis, dan bahasa tampilan; pilihan Mode Anak/Dewasa tidak ikut supaya cadangan
// dari perangkat lain tidak mengubah pengaturan mode di perangkat ini.
import { pesan } from '@base/helper/message/id.message';
import { isBahasaTampilan, type BahasaTampilan } from '@base/helper/message/tampilan.message';
import { validateTulisan, type LibraryCadangan } from './library-store.service';
import { validateProgress, type ProgressData } from './progress-store.service';

/** Penanda bahwa berkas ini cadangan Cilukata Web. */
export const PENANDA_CADANGAN = 'cilukata-web';
/** Generasi bentuk berkas cadangan; naik hanya bila bentuknya berubah. */
export const FORMAT_CADANGAN = 1;
/** Ukuran berkas terbesar yang mau dibaca (byte). Cadangan nyata hanya puluhan KB. */
export const BATAS_BYTE_CADANGAN = 2 * 1024 * 1024;

/** Isi berkas cadangan. */
export interface Cadangan {
  aplikasi: typeof PENANDA_CADANGAN;
  format: number;
  /** Saat dibuat, ISO 8601. */
  dibuat: string;
  kemajuan: ProgressData;
  /** Catatan latihan menulis dan kartu hafalan. Tidak ada di cadangan lama (kartu juga belum ada sebelum T23). */
  pustaka?: LibraryCadangan;
  /** Bahasa tampilan. Tidak ada di cadangan lama. */
  tampilan?: BahasaTampilan;
}

/** Alasan berkas cadangan ditolak (teksnya di `id.message.ts`, kunci `cadangan.galat.*`). */
export type AlasanGalat = 'terlalu-besar' | 'bukan-json' | 'bukan-cadangan' | 'lebih-baru' | 'rusak';

/** Hasil memeriksa berkas cadangan. */
export type HasilPeriksa = { ok: true; cadangan: Cadangan } | { ok: false; alasan: AlasanGalat };

/** Membuat isi cadangan dari kemajuan sekarang. */
export function buatCadangan(kemajuan: ProgressData, sekarang: Date = new Date(), pustaka?: LibraryCadangan, tampilan?: BahasaTampilan): Cadangan {
  return { aplikasi: PENANDA_CADANGAN, format: FORMAT_CADANGAN, dibuat: sekarang.toISOString(), kemajuan, ...(pustaka ? { pustaka } : {}), ...(tampilan ? { tampilan } : {}) };
}

/** Teks JSON berkas cadangan (rapi, supaya bisa dibaca orang). */
export function teksCadangan(cadangan: Cadangan): string {
  return JSON.stringify(cadangan, null, 2);
}

/** Nama berkas cadangan menurut tanggal lokal, mis. `cilukata-cadangan-2026-12-21.json`. */
export function namaBerkasCadangan(sekarang: Date = new Date()): string {
  const dua = (n: number): string => String(n).padStart(2, '0');
  return pesan('cadangan.namaBerkas', { tanggal: `${sekarang.getFullYear()}-${dua(sekarang.getMonth() + 1)}-${dua(sekarang.getDate())}` });
}

/**
 * Memeriksa teks berkas cadangan. Kemajuan lewat `validateProgress` yang sama dengan data tersimpan, jadi isi yang tidak
 * masuk akal (angka negatif, bentuk salah) ditolak dan kolom yang kurang dilengkapi nilai bawaan.
 * @param teks isi berkas
 * @param ukuranByte ukuran berkas bila diketahui (dipakai memeriksa batas sebelum membaca isinya)
 */
export function periksaCadangan(teks: string, ukuranByte: number = teks.length): HasilPeriksa {
  if (ukuranByte > BATAS_BYTE_CADANGAN) return { ok: false, alasan: 'terlalu-besar' };
  let mentah: unknown;
  try { mentah = JSON.parse(teks); } catch { return { ok: false, alasan: 'bukan-json' }; }
  if (typeof mentah !== 'object' || mentah === null || Array.isArray(mentah)) return { ok: false, alasan: 'bukan-cadangan' };
  const b = mentah as Record<string, unknown>;
  if (b.aplikasi !== PENANDA_CADANGAN || typeof b.format !== 'number') return { ok: false, alasan: 'bukan-cadangan' };
  if (b.format < 1 || !Number.isInteger(b.format)) return { ok: false, alasan: 'rusak' };
  if (b.format > FORMAT_CADANGAN) return { ok: false, alasan: 'lebih-baru' };
  const kemajuan = validateProgress(b.kemajuan);
  if (!kemajuan) return { ok: false, alasan: 'rusak' };
  const dibuat = typeof b.dibuat === 'string' && !Number.isNaN(Date.parse(b.dibuat)) ? b.dibuat : '';
  const pustaka = b.pustaka === undefined ? undefined : validateTulisan(b.pustaka);
  if (pustaka === null) return { ok: false, alasan: 'rusak' };
  // Cadangan lama tanpa kartu dibiarkan tanpa `cards`, supaya pemulihan tidak menghapus kartu yang ada.
  const tanpaKartu = pustaka !== undefined && (b.pustaka as Record<string, unknown>).cards === undefined;
  const isiPustaka: LibraryCadangan | undefined = tanpaKartu ? { writing: pustaka.writing } : pustaka;
  // Kode yang tidak dikenal diabaikan: hanya soal tampilan, tidak perlu menolak seluruh cadangan.
  const tampilan = isBahasaTampilan(b.tampilan) ? { tampilan: b.tampilan } : {};
  return { ok: true, cadangan: { aplikasi: PENANDA_CADANGAN, format: b.format, dibuat, kemajuan, ...(isiPustaka ? { pustaka: isiPustaka } : {}), ...tampilan } };
}
