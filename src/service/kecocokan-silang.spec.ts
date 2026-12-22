// Tes silang penilai Video Call: di tiap topik, jawaban contoh baris LAIN yang jelas berbeda arti harus ditolak.
// Sasaran dan ucapan diambil dari data nyata (unit materi, obrolan bebas, topik Jepang, dan cerita panjang).
import { describe, expect, it } from 'vitest';
import type { AppLanguage } from '@base/entity/app-language.model';
import type { DialogLine } from '@base/entity/course.model';
import { ORIGINAL_NAME, speakerName } from '@base/entity/learner-name.model';
import { PEMBICARA_PELAJAR } from '@base/entity/panggilan.model';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { ceritaNyata, panggilanNyata, pinyinNyata } from '@base/helper/testing/panggilan.testing';
import { tulisanJepang } from '@base/helper/util/furigana.util';
import { barisBabak } from './cerita-panjang.service';
import { cocokJepang } from './japanese-grader.service';
import { jawabanCocok } from './kecocokan-jawaban.service';
import { topikDariKursus } from './panggilan.service';
import { SpeechGrader } from './speech-grader.service';

const data = panggilanNyata();
const tabel = pinyinNyata();
const penilai = new SpeechGrader(tabel);

/** Baris pelajar tiap topik. */
function barisPerTopik(bahasa: AppLanguage): { id: string; baris: DialogLine[] }[] {
  const saya = speakerName(ORIGINAL_NAME, bahasa);
  const topik = bahasa === 'japanese' ? data.topikJepang : topikDariKursus(materiNyata(bahasa));
  const hasil = [...topik.map((t) => ({ id: t.id, baris: t.percakapan.flat().filter((l) => l.speaker === saya) })),
    { id: 'bebas', baris: data.skenario[bahasa].bebas.filter((l) => l.speaker === saya) }];
  if (bahasa === 'mandarin') {
    for (const [id, c] of Object.entries(ceritaNyata())) {
      const semua = c.babak.flatMap((_, i) => barisBabak(c, i + 1, data.tokoh.mandarin[0]!, ORIGINAL_NAME, data, tabel));
      hasil.push({ id: `cerita-${id}`, baris: semua.filter((l) => l.speaker === PEMBICARA_PELAJAR) });
    }
  }
  return hasil;
}

/** Pasangan yang lolos dengan sengaja ("sasaran <- ucapan"). */
const WAJAR = new Set([
  // Slot asal: kota atau negara milik pelajar sendiri.
  '我是泗水人。泗水在东爪哇。 <- 我是印度尼西亚人。你呢？',
  // Nomor yang sama, hanya beda kata pembuka.
  "It's oh-eight-one-two, three-four-five, six-seven-eight-nine. <- Sure. Oh-eight-one-two, three-four-five, six-seven-eight-nine.",
  "Sure. Oh-eight-one-two, three-four-five, six-seven-eight-nine. <- It's oh-eight-one-two, three-four-five, six-seven-eight-nine.",
]);

/** Anak kalimat tanpa tanda baca. */
const klausa = (teks: string): string[] => tulisanJepang(teks).toLowerCase().split(/[，。！？；：,.!?;:…]+/)
  .map((k) => k.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);

/** Sama arti: terjemahannya sama, atau semua anak kalimat salah satunya ada di yang lain. */
function artiBerbeda(a: DialogLine, b: DialogLine): boolean {
  const arti = (l: DialogLine) => l.id.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const [x, y] = [klausa(a.hz), klausa(b.hz)];
  return arti(a) !== arti(b) && !x.every((k) => y.includes(k)) && !y.every((k) => x.includes(k));
}

function silang(bahasa: AppLanguage, tulis = (l: DialogLine) => tulisanJepang(l.hz)): { pasangan: number; lolos: string[] } {
  let pasangan = 0;
  const lolos = new Set<string>();
  const sudah = new Set<string>();
  for (const { baris } of barisPerTopik(bahasa)) {
    for (const sasaran of baris) {
      for (const lain of baris) {
        const kunci = `${sasaran.hz} <- ${lain.hz}`;
        if (sudah.has(kunci) || !artiBerbeda(sasaran, lain)) continue;
        sudah.add(kunci);
        pasangan++;
        const ucap = tulis(lain);
        const cocok = bahasa === 'japanese' ? cocokJepang(ucap, sasaran.hz, ORIGINAL_NAME)
          : jawabanCocok(penilai, ucap, sasaran.hz, ORIGINAL_NAME);
        if (cocok) lolos.add(kunci);
      }
    }
  }
  return { pasangan, lolos: [...lolos] };
}

describe('tes silang: jawaban baris lain di topik yang sama ditolak', () => {
  it('japanese diketik romaji', () => {
    const { pasangan, lolos } = silang('japanese', (l) => l.py ?? '');
    expect(pasangan).toBeGreaterThan(30);
    expect(lolos).toEqual([]);
  });

  it.each<[AppLanguage, number]>([['mandarin', 3000], ['english', 700], ['japanese', 30]])('%s', (bahasa, minimal) => {
    const { pasangan, lolos } = silang(bahasa);
    console.info(`silang ${bahasa}: ${lolos.length}/${pasangan} lolos (${((lolos.length / pasangan) * 100).toFixed(2)}%)`);
    expect(pasangan).toBeGreaterThan(minimal);
    expect(lolos.filter((k) => !WAJAR.has(k))).toEqual([]);
  });
});
