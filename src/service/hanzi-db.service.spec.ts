// Tes kamus (port HanziDB.swift) dengan potongan data nyata: cara mencari, urutan hasil, daftar aman Mode Anak,
// kalimat contoh, keterangan aksara, goresan, dan hemat unduhan.
import { describe, expect, it } from 'vitest';
import { kamusNyata } from '@base/helper/testing/kamus.testing';
import { PemuatKamus } from '@resolver/kamus.resolver';
import { HanziDB } from './hanzi-db.service';

const pemuat = new PemuatKamus(kamusNyata);
const penuh = new HanziDB(pemuat, false);
const anak = new HanziDB(pemuat, true);
const kata = async (db: HanziDB, q: string): Promise<string[]> => (await db.search(q)).map((e) => e.simp);

describe('cari dengan Hanzi', () => {
  it('yang persis paling atas, lalu awalan (pendek dulu), lalu yang memuat', async () => {
    const hasil = await kata(penuh, '学生');
    expect(hasil[0]).toBe('学生');
    expect(hasil).toContain('学生证');
    expect(hasil).toContain('大学生');
    expect(hasil.indexOf('学生证')).toBeLessThan(hasil.indexOf('大学生'));
  });

  it('aksara tradisional juga ketemu', async () => {
    expect((await kata(penuh, '學生'))[0]).toBe('学生');
  });

  it('kalimat dipecah menjadi kata dengan pencocokan terpanjang', async () => {
    const hasil = await kata(penuh, '我喜欢学生');
    expect(hasil).toEqual(expect.arrayContaining(['我', '喜欢', '学生']));
    expect((await penuh.segment('我喜欢学生!')).map((t) => t.text)).toEqual(['我', '喜欢', '学生', '!']);
  });

  it('paling banyak 80 hasil tanpa entri ganda', async () => {
    const hasil = await penuh.search('人');
    expect(hasil.length).toBeLessThanOrEqual(80);
    expect(new Set(hasil.map((e) => e.id)).size).toBe(hasil.length);
    expect(hasil[0]!.simp).toBe('人');
  });
});

describe('cari dengan pinyin, Indonesia, dan Inggris', () => {
  it('pinyin tanpa nada, dengan tanda nada, atau dengan angka', async () => {
    for (const q of ['xuesheng', 'xuésheng', 'xue2sheng', 'Xue Sheng']) expect((await kata(penuh, q)).slice(0, 5), q).toContain('学生');
  });

  it('nada yang salah menyaring hasil pinyin', async () => {
    expect((await kata(penuh, 'xue4sheng')).slice(0, 5)).not.toContain('学生');
  });

  it('awalan pinyin menemukan kata yang lebih panjang', async () => {
    expect(await kata(penuh, 'xihu')).toContain('喜欢');
  });

  it('bahasa Indonesia dicocokkan dari awal kata', async () => {
    expect((await kata(penuh, 'terima kasih')).slice(0, 3)).toContain('谢谢');
    expect(await kata(penuh, 'guru')).toContain('老师');
  });

  it('bahasa Inggris: kata yang artinya persis (atau "to ...") di atas, frasa juga bisa', async () => {
    expect((await kata(penuh, 'student')).slice(0, 10)).toContain('学生');
    expect((await kata(penuh, 'eat')).slice(0, 10)).toContain('吃');
    expect((await kata(penuh, 'to eat')).slice(0, 10)).toContain('吃');
  });

  it('kata Inggris pendek yang persis, seperti cat, menemukan 猫 paling atas (bukan hanya kata yang mirip)', async () => {
    const hasil = await penuh.search('cat');
    expect(hasil[0]!.simp).toBe('猫');
    expect(hasil.every((e) => /\bcat\b/i.test(e.en))).toBe(true);
  });

  it('isian kosong atau tidak ada yang cocok memberi daftar kosong', async () => {
    expect(await penuh.search('   ')).toEqual([]);
    expect(await penuh.search('qqqqzzzz')).toEqual([]);
  });
});

describe('Mode Anak', () => {
  it('kata yang disembunyikan tidak muncul lewat Hanzi, pinyin, maupun Inggris', async () => {
    expect(await kata(penuh, '交媾')).toContain('交媾');
    expect(await kata(anak, '交媾')).not.toContain('交媾');
    expect(await kata(anak, 'jiaogou')).not.toContain('交媾');
    expect(await kata(anak, 'copulate')).not.toContain('交媾');
  });

  it('arti yang diganti memakai arti bersih, dan arti yang dibuang tidak bisa dicari', async () => {
    const asli = (await penuh.readings('上垒'))[0]!;
    const bersih = (await anak.readings('上垒'))[0]!;
    expect(asli.en).not.toBe(bersih.en);
    expect(bersih.en).toBe('(baseball) to get on base');
  });

  it('kata tersembunyi tidak dipecah menjadi kata lain', async () => {
    const potongan = await anak.segment('交媾');
    expect(potongan).toEqual([{ id: 0, text: '交媾', entry: null }]);
  });

  it('aksara yang disembunyikan tidak punya halaman dan tidak bisa dilatih', async () => {
    const tersembunyi = [...(await kamusNyata('kamus/daftar-huruf.json') as { anakTersembunyi: string }).anakTersembunyi][0]!;
    expect(await penuh.info(tersembunyi)).not.toBeNull();
    expect(await anak.info(tersembunyi)).toBeNull();
    expect(await anak.strokes(tersembunyi)).toBeNull();
    expect((await anak.hurufBerdata()).has(tersembunyi)).toBe(false);
    expect((await penuh.hurufBerdata()).has(tersembunyi)).toBe(true);
  });

  it('kalimat bertema terlarang dibuang', async () => {
    const semua = await penuh.sentences('酒', 100);
    const aman = await anak.sentences('酒', 100);
    expect(semua.length).toBeGreaterThan(aman.length);
  });
});

describe('detail kata dan aksara', () => {
  it('semua bacaan satu kata, buku dulu', async () => {
    const bacaan = await penuh.readings('了');
    expect(bacaan.length).toBeGreaterThan(1);
    expect(bacaan[0]!.book).toBe(true);
    expect(await penuh.entri('了', bacaan[1]!.id)).toMatchObject({ py: bacaan[1]!.py });
    expect(await penuh.entri('了', -1)).toBeNull();
  });

  it('kata lain yang memuat, dan kalimat contoh terpendek dulu tanpa kata itu sendiri', async () => {
    const lain = await penuh.wordsContaining('学', 20);
    expect(lain).toHaveLength(20);
    expect(lain.every((e) => e.simp.includes('学') && e.simp !== '学')).toBe(true);
    expect((await penuh.wordsContaining('喜欢', 5)).every((e) => e.simp.includes('喜欢'))).toBe(true);
    const k = await penuh.sentences('喜欢');
    expect(k.length).toBeGreaterThan(0);
    expect(k.length).toBeLessThanOrEqual(8);
    expect(k.every((s) => s.hz.includes('喜欢') && s.hz !== '喜欢')).toBe(true);
    expect(k.map((s) => s.hz.length)).toEqual(k.map((s) => s.hz.length).sort((a, b) => a - b));
  });

  it('keterangan aksara dan goresan (median berkoordinat y ke bawah)', async () => {
    const info = (await penuh.info('好'))!;
    expect(info).toMatchObject({ ch: '好', strokeCount: 6, radical: '女' });
    const g = (await penuh.strokes('好'))!;
    expect(g.outlines).toHaveLength(6);
    expect(g.medians).toHaveLength(6);
    expect(g.outlines[0]).toMatch(/^M\d/);
    expect(g.medians.flat().every((t) => t.x >= 0 && t.x <= 1024 && t.y >= -50 && t.y <= 1074)).toBe(true);
    expect(await penuh.info('A')).toBeNull();
    expect(await penuh.strokes('A')).toBeNull();
  });
});

describe('hemat unduhan', () => {
  it('mencari Hanzi hanya mengambil sedikit berkas dan tidak menyentuh data goresan', async () => {
    const diambil: string[] = [];
    const db = new HanziDB(new PemuatKamus((u) => { diambil.push(u); return kamusNyata(u); }), false);
    await db.search('谢谢');
    // Daftar isi, awalan, paling banyak 24 berkas baris, dan daftar kata: bukan ratusan potongan.
    expect(diambil.length).toBeLessThan(40);
    expect(diambil.some((u) => u.includes('huruf/'))).toBe(false);
    expect(diambil.some((u) => u.includes('en/'))).toBe(false);
  });
});
