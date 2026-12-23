// Tes bahasa tampilan: kedua berkas teks sepadan, pemilihan tersimpan, dan format angka mengikuti bahasa.
import { MemoryStorage } from '@base/security/storage.service';
import { angka } from '@base/helper/util/teks.util';
import { formatJam } from '@base/helper/util/waktu.util';
import { TampilanStore } from '@service/tampilan-store.service';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PESAN_EN } from './en.message';
import { daftarPujian, PESAN, pesan, PUJIAN, PUJIAN_EN, type KunciPesan } from './id.message';
import { label } from './label.message';
import { bahasaTampilan, pakaiBahasaTampilan } from './tampilan.message';

const KUNCI = Object.keys(PESAN) as KunciPesan[];
const isian = (teks: string): string[] => [...teks.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

afterEach(() => pakaiBahasaTampilan('id'));

describe('teks dua bahasa', () => {
  it('kuncinya sama persis dan tidak ada yang kosong', () => {
    expect(Object.keys(PESAN_EN).sort()).toEqual([...KUNCI].sort());
    for (const k of KUNCI) expect(PESAN_EN[k].trim(), k).not.toBe('');
    expect(PUJIAN_EN).toHaveLength(PUJIAN.length);
  });

  it('bagian isian {..} tiap kalimat sama di kedua bahasa', () => {
    for (const k of KUNCI) expect(isian(PESAN_EN[k]), k).toEqual(isian(PESAN[k]));
  });

  it('teks Inggris tidak menyisakan kata Indonesia', () => {
    // Pengecualian yang disengaja: judul buku sumber, contoh pencarian dalam bahasa Indonesia, dan label dwibahasa.
    const boleh: KunciPesan[] = ['tentang.mandarin', 'tentang.english', 'kamus.tips.idn.isi', 'tampilan.judul'];
    const kata = /(?<![\p{L}])(yang|dan|kamu|belum|tidak|bisa|untuk|dengan|pelajaran|selesai|mulai|dari|ini|itu|atau|sudah|lagi|buka|tutup|kata|soal|bahasa|latihan|ulangan|belajar)(?![\p{L}])/iu;
    for (const k of KUNCI.filter((x) => !boleh.includes(x))) expect(PESAN_EN[k].replace(/\{\w+\}/g, ''), k).not.toMatch(kata);
  });

  it('pesan, pujian, label, angka, dan jam mengikuti bahasa tampilan', () => {
    const jam = new Date(2026, 0, 1, 14, 30).getTime();
    expect([pesan('nav.profil'), pesan('nav.belajar'), daftarPujian()[0], label('Kosakata 1'), label('Ulangan 2'), angka(1234567), formatJam(jam)])
      .toEqual(['Profil', 'Belajar', 'Nah, ketahuan!', 'Kosakata 1', 'Ulangan 2', '1.234.567', '14.30']);
    pakaiBahasaTampilan('en');
    expect([pesan('nav.profil'), pesan('nav.belajar'), daftarPujian()[0], label('Kosakata 1'), label('Ulangan 2'), angka(1234567), formatJam(jam)])
      .toEqual(['Profile', 'Learn', 'Found it!', 'Words 1', 'Review 2', '1,234,567', '14:30']);
    expect(label('Kalimat tanpa padanan')).toBe('Kalimat tanpa padanan');
    expect(label('constructor')).toBe('constructor');
  });
});

describe('TampilanStore', () => {
  it('bawaan Indonesia; pilihan tersimpan di cilukata.tampilan.v1 dan dipakai lagi saat dibuka', () => {
    const storage = new MemoryStorage();
    const toko = new TampilanStore(storage);
    expect([toko.bahasa, bahasaTampilan(), storage.getItem('cilukata.tampilan.v1')]).toEqual(['id', 'id', null]);
    let kabar = 0;
    toko.subscribe(() => { kabar += 1; });
    toko.pilih('en');
    expect([toko.bahasa, bahasaTampilan(), kabar]).toEqual(['en', 'en', 1]);
    expect(JSON.parse(storage.getItem('cilukata.tampilan.v1')!)).toEqual({ v: 1, data: { bahasa: 'en' } });
    pakaiBahasaTampilan('id');
    expect([new TampilanStore(storage).bahasa, bahasaTampilan()]).toEqual(['en', 'en']);
  });

  it('sebelum sesi dibuat pun teks sudah Indonesia', async () => {
    vi.resetModules();
    const segar = await import('./tampilan.message');
    expect(segar.bahasaTampilan()).toBe('id');
  });

  it('data rusak atau kode tidak dikenal kembali ke Indonesia', () => {
    for (const isi of ['bukan json', '{"v":1,"data":{"bahasa":"fr"}}']) {
      const storage = new MemoryStorage();
      storage.setItem('cilukata.tampilan.v1', isi);
      expect(new TampilanStore(storage).bahasa, isi).toBe('id');
    }
  });

  it('membaca ulang bila tab lain mengganti pilihan', () => {
    const storage = new MemoryStorage();
    const satu = new TampilanStore(storage);
    new TampilanStore(storage).pilih('id');
    satu.segarkan();
    expect([satu.bahasa, bahasaTampilan()]).toEqual(['id', 'id']);
  });
});

describe('untuk semua umur', () => {
  it('teks tampilan tidak menyebut anak, umur, atau orang tua', () => {
    const terlarang = /\bAnak\b|\bDewasa\b|11.{0,4}13|[Oo]rang tua|\b[Kk]ids?\b|Grown-?up|[Pp]arent|\bages\b/;
    const temuan = [...Object.entries(PESAN), ...Object.entries(PESAN_EN)].filter(([, teks]) => terlarang.test(teks)).map(([kunci]) => kunci);
    expect(temuan).toEqual([]);
  });
});
