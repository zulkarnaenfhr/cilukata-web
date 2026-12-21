// Tes pemuat kamus Jepang: satu berkas utuh diambil sekali dan diingat, kegagalan tidak diingat, dan isi yang bukan
// kamus Jepang ditolak.
import { describe, expect, it } from 'vitest';
import { kamusJepangUrl, PemuatKamusJepang } from './kamus-jepang.resolver';

const berkas = { format: 1, kata: [['学生', 'がくせい', 'gakusei', '学生', 'pelajar', 'student', 1]] };

describe('PemuatKamusJepang', () => {
  it('mengambil berkas sekali, mengubah baris menjadi objek, dan mengingat hasilnya', async () => {
    let panggilan = 0;
    const pemuat = new PemuatKamusJepang(async () => { panggilan++; return berkas; });
    const [a] = await pemuat.muat();
    await pemuat.muat();
    expect(panggilan).toBe(1);
    expect(a).toEqual({ tulisan: '学生', kana: 'がくせい', romaji: 'gakusei', kanji: '学生', idn: 'pelajar', en: 'student', anak: true });
  });

  it('kegagalan tidak diingat: pemanggilan berikutnya mencoba lagi', async () => {
    let putus = true;
    const pemuat = new PemuatKamusJepang(async () => { if (putus) throw new Error('putus'); return berkas; });
    await expect(pemuat.muat()).rejects.toThrow('putus');
    putus = false;
    expect(await pemuat.muat()).toHaveLength(1);
  });

  it('isi yang bukan kamus Jepang ditolak', async () => {
    const pemuat = new PemuatKamusJepang(async () => ({ format: 1 }));
    await expect(pemuat.muat()).rejects.toThrow(/tidak valid/);
  });

  it('alamat berkas ada di folder data dan bernama kamus_ja.json', () => {
    expect(kamusJepangUrl()).toMatch(/data\/kamus_ja\.json$/);
  });
});
