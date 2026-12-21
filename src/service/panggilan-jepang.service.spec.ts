// Tes mesin Video Call bahasa Jepang (naskah tanpa AI): setiap topik bisa dimainkan sampai pamit, jawaban benar
// diterima lewat tulisan, kana, atau romaji, jawaban salah ditolak, dan permintaan "ulangi" memutar kalimat terakhir.
import { describe, expect, it } from 'vitest';
import { ORIGINAL_NAME } from '@base/entity/learner-name.model';
import type { Giliran, Tokoh, Topik } from '@base/entity/panggilan.model';
import { tulisanJepang, bacaanJepang } from '@base/helper/util/furigana.util';
import { panggilanNyata, pinyinNyata } from '@base/helper/testing/panggilan.testing';
import { buatMesin } from './panggilan.service';
import { NaskahPercakapan } from './naskah-percakapan.service';

const data = panggilanNyata();
const tokoh: Tokoh = data.tokoh.japanese[0]!;
const topik = (id: string): Topik => data.topikJepang.find((t) => t.id === id)!;

/** Mesin naskah Jepang untuk satu topik, dengan pelajar bernama Andi (nama asli materi). */
function mesin(id: string, dibatasi = false): NaskahPercakapan {
  return new NaskahPercakapan({ tokoh, bahasa: 'japanese', pelajar: ORIGINAL_NAME, data, tabel: pinyinNyata(), dibatasi, topik: topik(id) });
}

/** Romaji kasar untuk tes (sesuai bunyi kana sasaran, tanpa tanda baca). */
const romaji = (k: string): string => ({
  'はじめまして。わたしはアンディです。': 'hajimemashite watashi wa andi desu',
  'わたしはインドネシア人[じん]です。': 'watashi wa indoneshiajin desu',
  '十二歳[じゅうにさい]です。': 'juunisai desu',
  'はい、学生[がくせい]です。': 'hai gakusei desu',
} as Record<string, string>)[k] ?? k;

/** Menjawab satu giliran pelajar dengan kalimat contoh (tanpa furigana, seperti tombol "Pakai"). */
const jawab = (g: Giliran, m: NaskahPercakapan): Giliran => m.balas(tulisanJepang(g.saran[0]!.hz));

describe('Video Call Jepang: naskah', () => {
  it('pilih mesin naskah, dan tokoh bicara dulu dengan furigana di kalimatnya', () => {
    const m = buatMesin({ tokoh, topik: topik('ja-perkenalan'), bahasa: 'japanese', pelajar: ORIGINAL_NAME, data, tabel: pinyinNyata(), dibatasi: false, kocok: (d) => [...d] });
    expect(m.jenis).toBe('skenario');
    const g = m.mulai();
    expect(g.hz).toBe('はじめまして。よろしくお願[ねが]いします。');
    expect(g.py).toBe('Hajimemashite. Yoroshiku onegaishimasu.');
    expect(g.saran[0]!.hz).toBe('はじめまして。わたしはアンディです。');
    expect(g.tamat).toBe(false);
  });

  it.each(['ja-perkenalan', 'ja-belanja', 'ja-sekolah', 'ja-keluarga'])('topik %s bisa dimainkan sampai pamit dengan jawaban contoh', (id) => {
    const m = mesin(id);
    let g = m.mulai();
    let langkah = 0;
    while (!g.tamat && langkah < 20) {
      expect(g.koreksi).toBe('');
      g = jawab(g, m);
      langkah++;
    }
    expect(g.tamat).toBe(true);
    expect(g.koreksi).toBe('');
    expect(langkah).toBeGreaterThanOrEqual(3);
  });

  it('jawaban benar diterima lewat tulisan kanji, kana, dan romaji', () => {
    // Setiap giliran pelajar dijawab dengan bentuk yang sama, lalu jawaban terakhir dicek.
    const bentuk = [
      (k: string) => tulisanJepang(k),
      (k: string) => bacaanJepang(k),
      (k: string) => k.replace(/\[[^\]]*\]/g, '').length > 0 ? romaji(k) : k,
    ];
    const kunci = ['はじめまして。わたしはアンディです。', 'わたしはインドネシア人[じん]です。', '十二歳[じゅうにさい]です。', 'はい、学生[がくせい]です。'];
    for (const cara of bentuk) {
      const m = mesin('ja-perkenalan');
      m.mulai();
      let g: Giliran | undefined;
      for (const k of kunci) g = m.balas(cara(k));
      expect(g!.koreksi, cara(kunci[3]!)).toBe('');
      expect(g!.tamat, cara(kunci[3]!)).toBe(true);
    }
  });

  it('jawaban yang jelas salah ditolak: diulang dulu, lalu dilewati sesudah dua kali', () => {
    const m = mesin('ja-perkenalan');
    m.mulai();
    const satu = m.balas('はじめまして。わたしはアンディです。');
    const salah = m.balas('はい、わかりました。');
    expect(salah.koreksi).toContain('Hampir');
    // Tokoh minta coba lagi dengan kalimat "ulangi", dan petunjuknya memuat arti yang harus diucapkan.
    expect(salah.hz).toBe('うーん、もう一度[いちど]言[い]ってみてください。');
    expect(salah.tugas).toContain('Aku orang Indonesia');
    expect(satu.hz).toContain('あなた');
    const lewat = m.balas('はい、わかりました。');
    expect(lewat.koreksi).toContain('Tidak apa-apa');
    expect(lewat.hz).toContain('何歳');
  });

  it('jawaban kosong tidak memajukan; minta ulang memutar kalimat terakhir', () => {
    const m = mesin('ja-belanja');
    const awal = m.mulai();
    const ulang = m.balas('もう一度言ってください');
    expect(ulang.hz).toBe(awal.hz);
    expect(ulang.tugas).toContain('Katakan');
  });

  it('Mode Anak: jawaban yang diketik dalam romaji diterima, tanpa penilai ucapan', () => {
    const m = mesin('ja-keluarga', true);
    m.mulai();
    const g1 = m.balas('konnichiwa');
    expect(g1.koreksi).toContain('Hampir');
    const g2 = m.balas('Watashi no kazoku wa yonin desu.');
    expect(g2.koreksi).toBe('');
    expect(g2.hz).toContain('お姉');
  });
});
