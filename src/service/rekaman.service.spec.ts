// Semua kalimat tokoh Video Call dan pelajaran (tiga bahasa) harus punya rekaman.
// `REKAM_DAFTAR=<berkas> npx vitest run src/service/rekaman.service.spec.ts` menulis daftar untuk `tools/suara/rekam.py`.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ORIGINAL_NAME } from '@base/entity/learner-name.model';
import { TOPIK_BEBAS, type Tokoh, type Topik } from '@base/entity/panggilan.model';
import type { BahasaIos } from '@base/entity/app-language.model';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { ceritaNyata, panggilanDasarNyata, jepangNyata, panggilanNyata, pinyinNyata } from '@base/helper/testing/panggilan.testing';
import { bacaanJepang } from '@base/helper/util/furigana.util';
import { teksSuaraPerKalimat } from '@base/helper/util/kalimat.util';
import { suaraPembicara } from '@base/helper/util/suara.util';
import { barisBabak } from './cerita-panjang.service';
import { ContentFilter } from './content-filter.service';
import { NaskahPercakapan } from './naskah-percakapan.service';
import { topikBebas, topikDariKursus } from './panggilan.service';
import { kunciRekaman } from './rekaman.service';

const data = panggilanNyata();
const tabel = pinyinNyata();

/** Satu kalimat yang direkam; `gaya` menggantikan instruksi bawaan (pelan) untuk tokoh cerita. */
interface Ucapan { suara: string; bahasa: string; teks: string; gaya?: string }

const GAYA_TOKOH: Record<string, string> = {
  sora: 'Bright, energetic anime schoolgirl, natural speaking pace.',
  hana: 'Gentle, thoughtful anime girl, natural speaking pace.',
  kaito: 'Laid-back, teasing anime boy, natural speaking pace.',
  kuroda: 'Calm, dry adult teacher, natural speaking pace.',
  mochi: 'Cute, cheeky mascot cat, lively and natural speaking pace.',
};
const GAYA_RAUT: Record<string, string> = {
  senang: 'Sounds happy.', kaget: 'Sounds surprised.', marah: 'Sounds annoyed.', sedih: 'Sounds sad.',
  sombong: 'Sounds smug.', tekad: 'Sounds determined.', keringat: 'Sounds nervous.',
};

/** Kumpulan `kunci -> {suara, bahasa, teks}` dari naskah dan permainan semua topik. */
function kumpulkan(): Map<string, Ucapan> {
  const hasil = new Map<string, Ucapan>();
  const catat = (awalan: 'zh' | 'en' | 'ja', tokoh: Pick<Tokoh, 'suara'>, hz: string): void => {
    const suara = `${awalan}-${tokoh.suara}`;
    for (const teks of teksSuaraPerKalimat(awalan === 'ja' ? bacaanJepang(hz) : hz)) {
      if (!/[\p{L}\p{N}]/u.test(teks) || teks.includes('{')) continue;
      const bahasa = { zh: 'Chinese', en: 'English', ja: 'Japanese' }[awalan];
      hasil.set(kunciRekaman(suara, teks), { suara, bahasa, teks });
    }
  };
  /** Semua isian "hz" di dalam sebuah bagian data. */
  const semuaHz = (x: unknown, ke: (hz: string) => void): void => {
    if (Array.isArray(x)) x.forEach((y) => semuaHz(y, ke));
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { if (k === 'hz' && typeof v === 'string') ke(v); else semuaHz(v, ke); }
  };
  /** Memainkan naskah sampai habis dengan jawaban contoh. */
  const mainkan = (awalan: 'zh' | 'en' | 'ja', bahasa: BahasaIos | 'japanese', tokoh: Tokoh, topik: Topik, dibatasi: boolean): void => {
    const mesin = new NaskahPercakapan({ tokoh, topik, bahasa, pelajar: ORIGINAL_NAME, data, tabel, dibatasi });
    let giliran = mesin.mulai();
    catat(awalan, tokoh, giliran.hz);
    for (let n = 0; !giliran.tamat && !giliran.akhirBabak && n < 40 && giliran.saran[0]; n++) {
      giliran = mesin.balas(giliran.saran[0].hz);
      catat(awalan, tokoh, giliran.hz);
    }
  };

  const dasar = panggilanDasarNyata() as Record<string, any>;
  for (const [bahasa, awalan] of [['mandarin', 'zh'], ['english', 'en']] as const) {
    for (const tokoh of data.tokoh[bahasa]) {
      // Kalimat naskah tetap (obrolan bebas, permintaan ulang, pamit, latihan bercerita).
      for (const bagian of [dasar.adegan.bebas?.[bahasa], dasar.adegan[bahasa], dasar.skenario[bahasa]]) semuaHz(bagian, (hz) => catat(awalan, tokoh, hz));
      if (bahasa === 'mandarin') semuaHz([dasar.obrolan, dasar.salahDengar], (hz) => catat(awalan, tokoh, hz));
      else semuaHz([dasar.ceritaInggris, dasar.bercerita, dasar.pelatih], (hz) => catat(awalan, tokoh, hz));
      for (const anak of [true, false]) {
        const materi = anak ? ContentFilter.kids(materiNyata(bahasa)).course : materiNyata(bahasa);
        for (const topik of [topikBebas(), ...topikDariKursus(materi)]) mainkan(awalan, bahasa, tokoh, topik, anak);
      }
    }
  }
  const cerita = ceritaNyata();
  for (const tokoh of data.tokoh.mandarin) {
    for (const c of Object.values(cerita)) {
      for (let babak = 1; babak <= c.babak.length; babak++) semuaHz(barisBabak(c, babak, tokoh, ORIGINAL_NAME, data, tabel), (hz) => catat('zh', tokoh, hz));
    }
  }
  const jepang = jepangNyata() as Record<string, unknown>;
  for (const tokoh of data.tokoh.japanese) {
    semuaHz([jepang.skenario, jepang.topik], (hz) => catat('ja', tokoh, hz));
    for (const topik of [{ ...topikBebas(), id: TOPIK_BEBAS }, ...data.topikJepang]) mainkan('ja', 'japanese', tokoh, topik, false);
  }
  // Pelajaran ketiga bahasa: setiap kalimat dan kata yang bisa dibunyikan (suara wanita), dan tiap baris percakapan
  // dengan suara pembicaranya (bagian Menyimak). Satu huruf kana atau Latin dibiarkan ke suara perangkat: lebih tepat.
  const bisaBunyi = { zh: /\p{Script=Han}/u, en: /\p{L}.*\p{L}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}].*[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}ー]|\p{Script=Han}/u };
  for (const [bahasa, awalan] of [['mandarin', 'zh'], ['english', 'en'], ['japanese', 'ja']] as const) {
    const pelajaran = (x: unknown): void => {
      if (Array.isArray(x)) x.forEach(pelajaran);
      else if (x && typeof x === 'object') {
        const baris = x as { speaker?: unknown; hz?: unknown };
        if (typeof baris.speaker === 'string' && typeof baris.hz === 'string') catat(awalan, { suara: suaraPembicara(baris.speaker) }, baris.hz);
        for (const [k, v] of Object.entries(x)) {
          if ((k === 'hz' || k === 'audio') && typeof v === 'string') { if (bisaBunyi[awalan].test(v)) catat(awalan, { suara: 'w' }, v); } else pelajaran(v);
        }
      }
    };
    pelajaran(materiNyata(bahasa));
  }
  // Cerita Nonton: tiap tokoh punya suara sendiri (`en-sora`, `zh-kaito`, …) dan dibacakan sesuai rautnya.
  for (const [kode, awalan] of [['zh', 'zh'], ['en', 'en'], ['ja', 'ja']] as const) {
    const episode = JSON.parse(fs.readFileSync(`src/base/constants/nonton/nonton-${kode}.json`, 'utf8')) as { baris: { siapa: string; teks: string; raut: string }[] }[];
    for (const b of episode.flatMap((e) => e.baris)) {
      catat(awalan, { suara: b.siapa as Tokoh['suara'] }, b.teks);
      for (const teks of teksSuaraPerKalimat(awalan === 'ja' ? bacaanJepang(b.teks) : b.teks)) {
        const x = hasil.get(kunciRekaman(`${awalan}-${b.siapa}`, teks));
        if (x) x.gaya = `${GAYA_TOKOH[b.siapa]} ${GAYA_RAUT[b.raut] ?? ''}`.trim();
      }
    }
  }
  return hasil;
}

describe('rekaman suara Video Call', () => {
  it('setiap kalimat tokoh dan pelajaran punya rekaman', () => {
    const semua = kumpulkan();
    expect(semua.size).toBeGreaterThan(500);
    if (process.env.REKAM_DAFTAR) {
      fs.writeFileSync(process.env.REKAM_DAFTAR, JSON.stringify([...semua].map(([kunci, v]) => ({ kunci, ...v }))));
      return;
    }
    const daftar = new Set<string>(JSON.parse(fs.readFileSync('src/base/constants/rekaman.json', 'utf8')));
    // Sengaja memakai suara perangkat: hasil rekamannya meragukan (lihat tools/suara/periksa.py).
    const lewati = new Set<string>(JSON.parse(fs.readFileSync('tools/suara/tanpa-rekaman.json', 'utf8')));
    // Bahasa Jepang dikecualikan sementara sampai rekamannya selesai dan sudah diperiksa.
    const kurang = [...semua].filter(([kunci, v]) => !v.suara.startsWith('ja-') && !lewati.has(kunci) && (!daftar.has(kunci) || !fs.existsSync(`public/suara/${kunci}.m4a`)));
    expect(kurang.map(([, v]) => v.teks).slice(0, 5)).toEqual([]);
  });
});
