// Pembantu tes Video Call: data nyata dari public/data tanpa jaringan dan acuan keluaran mesin iOS.
import fs from 'node:fs';
import path from 'node:path';
import { periksaCeritaPanjang, periksaPanggilan, type DaftarCerita, type DataPanggilan, type Giliran } from '@base/entity/panggilan.model';
import { PinyinTable, periksaPinyin } from '@base/entity/pinyin-table.model';
import { pinyinNyataMentah } from './materi.testing';

/** Membaca satu berkas JSON relatif terhadap folder proyek. */
function baca(jalur: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), jalur), 'utf8'));
}

/** Isi `panggilan.json` apa adanya (sebelum digabung dengan bagian Jepang). */
export function panggilanDasarNyata(): unknown {
  return baca('public/data/panggilan.json');
}

/** Isi `panggilan_ja.json` apa adanya. */
export function jepangNyata(): unknown {
  return baca('public/data/panggilan_ja.json');
}

/** Isi nyata `panggilan.json` dan `panggilan_ja.json`, digabung seperti saat aplikasi berjalan. */
export function panggilanNyata(): DataPanggilan {
  return periksaPanggilan(panggilanDasarNyata(), jepangNyata());
}

/** Isi nyata `cerita_vc.json`. */
export function ceritaNyata(): DaftarCerita {
  return periksaCeritaPanjang(baca('public/data/cerita_vc.json'));
}

/** Tabel pinyin nyata. */
export function pinyinNyata(): PinyinTable {
  return new PinyinTable(periksaPinyin(pinyinNyataMentah()).suku);
}

/** Acuan keluaran mesin iOS asli (lihat `tools/ekstrak-panggilan.mjs`). */
export interface AcuanPanggilan {
  cerita: { topik: string; babak: number; tokoh: string; nama: { hz: string; py: string; id: string }; baris: { speaker: string; hz: string; py: string; id: string }[] }[];
  topik: Record<string, string[]>;
  skenario: { mode: string; topik: string; tokoh: string; jumlah: number; sidik: string }[];
  terima: { ucap: string; harap: string; lulus: boolean }[];
  reaksi: [string, string][];
  jawaban: [string, string][];
  teks: { teks: string; ulang: boolean; tanya: boolean; kosong: boolean }[];
  ketik: { ketik: string; hz: string; py: string; sama: boolean }[];
  bercerita: { jawaban: string[]; sesi: { topik: string; giliran: [string, string][]; rangkuman: string[] }[] };
}

/** Acuan keluaran mesin iOS. */
export function acuanPanggilan(): AcuanPanggilan {
  return baca('tests/data/acuan-panggilan.json') as AcuanPanggilan;
}

/** Satu giliran sebagai satu baris teks, bentuknya sama dengan `garis` di `tools/panggilan/ekstrak.swift`. */
export function garisGiliran(t: Giliran): string {
  return [t.hz, t.id, t.saran.map((s) => s.hz).join('|'), t.tamat ? '1' : '0', t.akhirBabak ? '1' : '0'].join('\u001f');
}
