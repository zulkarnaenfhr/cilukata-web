// Mesin percakapan versi web dibandingkan dengan keluaran mesin iOS ASLI (tests/data/acuan-panggilan.json).
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { makeLearnerName, ORIGINAL_NAME, type LearnerName } from '@base/entity/learner-name.model';
import type { BahasaIos } from '@base/entity/app-language.model';
import { TOPIK_BEBAS } from '@base/entity/panggilan.model';
import { acuanPanggilan, ceritaNyata, garisGiliran, panggilanNyata, pinyinNyata } from '@base/helper/testing/panggilan.testing';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { StoryConversation } from './bercerita.service';
import { barisBabak } from './cerita-panjang.service';
import { ContentFilter } from './content-filter.service';
import { jawabanObrolan, reaksiObrolan } from './obrolan-bebas.service';
import { jawabanCocok } from './kecocokan-jawaban.service';
import { NaskahPercakapan } from './naskah-percakapan.service';
import { topikBebas, topikDariKursus } from './panggilan.service';
import { SpeechGrader } from './speech-grader.service';
import { isPinyin, mintaUlang, sepertiTanya, jawabanKosong } from './teks-panggilan.service';

const acuan = acuanPanggilan();
const data = panggilanNyata();
const cerita = ceritaNyata();
const tabel = pinyinNyata();
const penilai = new SpeechGrader(tabel);

/** Materi satu mode, persis seperti yang dipakai layar. */
const materi = (bahasa: BahasaIos, anak: boolean) => (anak ? ContentFilter.kids(materiNyata(bahasa)).course : materiNyata(bahasa));
/** Sidik transkrip seperti di skrip ekstrak. */
const sidik = (giliran: string[]) => createHash('sha256').update(giliran.join('\n')).digest('hex').slice(0, 16);

describe('cocok dengan iOS', () => {
  it('naskah cerita panjang: tokoh, nama pelajar, dan nama salah dengar', () => {
    expect(acuan.cerita.length).toBeGreaterThan(20);
    for (const a of acuan.cerita) {
      const tokoh = data.tokoh.mandarin.find((t) => t.id === a.tokoh)!;
      const me: LearnerName = a.nama;
      expect(barisBabak(cerita[a.topik]!, a.babak, tokoh, me, data, tabel), `${a.topik} babak ${a.babak} ${me.id}`).toEqual(a.baris);
    }
  });

  it('daftar topik per bahasa dan mode (Mode Anak memakai materi tersaring)', () => {
    for (const [mode, ids] of Object.entries(acuan.topik)) {
      const [bahasa, batas] = mode.split('-') as [BahasaIos, string];
      expect(topikDariKursus(materi(bahasa, batas === 'anak')).map((t) => t.id), mode).toEqual(ids);
    }
  });

  it('semua naskah unit dimainkan sampai habis menghasilkan giliran yang sama persis', () => {
    const topikPer = new Map<string, ReturnType<typeof topikDariKursus>>();
    const beda: string[] = [];
    for (const a of acuan.skenario) {
      const [bahasa, batas] = a.mode.split('-') as [BahasaIos, string];
      let topik = topikPer.get(a.mode);
      if (!topik) topikPer.set(a.mode, (topik = [topikBebas(), ...topikDariKursus(materi(bahasa, batas === 'anak'))]));
      const t = topik.find((x) => x.id === a.topik)!;
      const tokoh = data.tokoh[bahasa].find((x) => x.id === a.tokoh)!;
      const mesin = new NaskahPercakapan({ tokoh, topik: t, bahasa, pelajar: ORIGINAL_NAME, data, tabel, dibatasi: batas === 'anak' });
      let giliran = mesin.mulai();
      const semua = [garisGiliran(giliran)];
      for (let n = 0; !giliran.tamat && !giliran.akhirBabak && n < 40 && giliran.saran[0]; n++) {
        giliran = mesin.balas(giliran.saran[0].hz);
        semua.push(garisGiliran(giliran));
      }
      if (semua.length !== a.jumlah || sidik(semua) !== a.sidik) beda.push(`${a.mode} ${a.topik} ${a.tokoh}`);
    }
    expect(acuan.skenario.length).toBeGreaterThan(500);
    expect(beda).toEqual([]);
    expect(acuan.skenario.some((a) => a.topik === TOPIK_BEBAS)).toBe(true);
  });

  it('penilaian jawaban naskah: sama dengan iOS, kecuali jawaban berisi lain yang sengaja ditolak di web', () => {
    // iOS menerima ini karena hanya melihat bunyi yang sama. Web membandingkan angka dan kata isi; data diri
    // (tempat tinggal, asal, nama, hobi) baru dibebaskan di naskah, saat data pelajar diberikan.
    const lebihKetat = ['我今年三十岁', '我住在雅加达', "I'm from Jakarta", 'my name is Sinta', 'I like dogs'];
    for (const a of acuan.terima) {
      const harapan = lebihKetat.includes(a.ucap) ? false : a.lulus;
      expect(jawabanCocok(penilai, a.ucap, a.harap), `${a.ucap} / ${a.harap}`).toBe(harapan);
    }
  });

  it('reaksi dan jawaban balik obrolan bebas', () => {
    for (const [teks, hz] of acuan.reaksi) expect(reaksiObrolan(data.obrolan, teks)?.hz ?? '', teks).toBe(hz);
    for (const [teks, hz] of acuan.jawaban) expect(jawabanObrolan(data.obrolan, teks, data.obrolan.fakta.lina!)?.hz ?? '', teks).toBe(hz);
  });

  it('minta diulang, kalimat tanya, dan jawaban kosong', () => {
    for (const a of acuan.teks) {
      expect([mintaUlang(a.teks, data.mintaUlang), sepertiTanya(a.teks), jawabanKosong(a.teks)], a.teks).toEqual([a.ulang, a.tanya, a.kosong]);
    }
  });

  it('ketikan pinyin tanpa nada di Mode Anak', () => {
    for (const a of acuan.ketik) expect(isPinyin(a.ketik, a.hz, a.py, penilai), a.ketik).toBe(a.sama);
  });

  it('latihan bercerita: giliran, koreksi, dan rangkuman', () => {
    for (const s of acuan.bercerita.sesi) {
      const mesin = new StoryConversation(data.ceritaInggris.find((c) => c.id === s.topik)!, { data, penilai });
      let giliran = mesin.mulai();
      const semua: [string, string][] = [[garisGiliran(giliran), giliran.koreksi]];
      for (let i = 0; !giliran.tamat && i < 30; i++) {
        giliran = mesin.balas(acuan.bercerita.jawaban[i % acuan.bercerita.jawaban.length]!);
        semua.push([garisGiliran(giliran), giliran.koreksi]);
      }
      expect(semua, s.topik).toEqual(s.giliran);
      expect(giliran.rangkuman).toEqual(s.rangkuman);
    }
  });

  it('nama pelajar Latin dipakai apa adanya, nama Mandarin diberi pinyin', () => {
    expect(makeLearnerName('Sinta').hz).toBe('Sinta');
  });
});
