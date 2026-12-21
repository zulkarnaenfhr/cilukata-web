// Tes nama pelajar (pengganti Andi). Contoh diambil dari tes iOS (CourseTests, CallStoryTests).
import { describe, expect, it } from 'vitest';
import { applyLearnerName, bersihkanNamaMandarin, DEFAULT_NAME, isOriginalName, makeLearnerName, ORIGINAL_NAME, speakerName } from './learner-name.model';

/** Pengubah pinyin palsu untuk tes (tabel sungguhan dibuat di T15). */
const pinyin = (hz: string): string => ({ 布迪: 'bù dí', 李明: 'lǐ míng' }[hz] ?? hz);

describe('makeLearnerName', () => {
  it('nama kosong, "Pelajar", atau spasi saja tetap memakai Andi', () => {
    for (const n of ['', '   ', DEFAULT_NAME, ' Pelajar ']) expect(makeLearnerName(n, null)).toEqual(ORIGINAL_NAME);
    expect(makeLearnerName('', '  ')).toEqual(ORIGINAL_NAME);
    expect(isOriginalName(makeLearnerName('', undefined))).toBe(true);
  });

  it('nama Latin saja dipakai untuk ketiga tulisan', () => {
    expect(makeLearnerName('Budi', null)).toEqual({ hz: 'Budi', py: 'Budi', id: 'Budi' });
    expect(makeLearnerName('Andi Putra', null)).toEqual({ hz: 'Andi Putra', py: 'Andi Putra', id: 'Andi Putra' });
    expect(makeLearnerName('  Sari  ', '')).toEqual({ hz: 'Sari', py: 'Sari', id: 'Sari' });
  });

  it('nama Latin dan Hanzi: pinyin dari pengubah, huruf pertama kapital, tanpa spasi', () => {
    expect(makeLearnerName('Budi', '布迪', pinyin)).toEqual({ hz: '布迪', py: 'Bùdí', id: 'Budi' });
    expect(makeLearnerName('Budi', '李明', pinyin)).toEqual({ hz: '李明', py: 'Lǐmíng', id: 'Budi' });
  });

  it('hanya Hanzi: nama untuk teks Indonesia ikut Hanzi; spasi di Hanzi dibuang', () => {
    expect(makeLearnerName('', '李 明', pinyin)).toEqual({ hz: '李明', py: 'Lǐmíng', id: '李明' });
    expect(makeLearnerName(DEFAULT_NAME, '李明', pinyin).id).toBe('李明');
  });

  it('tanpa pengubah pinyin, pinyin memakai Hanzi apa adanya', () => {
    expect(makeLearnerName('Budi', '布迪').py).toBe('布迪');
  });
});

describe('applyLearnerName', () => {
  const budi = makeLearnerName('Budi', '布迪', pinyin);

  it('mengganti Hanzi, pinyin, dan kata Andi utuh (Andika tidak ikut)', () => {
    expect(applyLearnerName(budi, '我叫安迪。 Wǒ jiào Āndí. Nama saya Andi, bukan Andika.')).toBe(
      '我叫布迪。 Wǒ jiào Bùdí. Nama saya Budi, bukan Andika.',
    );
  });

  it('nama asli tidak mengubah teks', () => {
    const teks = '安迪 Āndí Andi';
    expect(applyLearnerName(ORIGINAL_NAME, teks)).toBe(teks);
  });

  it('batas kata mengikuti huruf Unicode: Andiá dan Andi_ tidak diganti, "Andi," dan "(Andi)" diganti', () => {
    expect(applyLearnerName(budi, 'Andiá Andi_ 1Andi')).toBe('Andiá Andi_ 1Andi');
    expect(applyLearnerName(budi, 'Andi, (Andi) Andi.')).toBe('Budi, (Budi) Budi.');
  });

  it('tanda khusus di nama dipasang apa adanya', () => {
    const aneh = makeLearnerName('Andi {tokoh}$1 $& "x"', null);
    expect(applyLearnerName(aneh, 'Namaku Andi. Kamu?')).toBe('Namaku Andi {tokoh}$1 $& "x". Kamu?');
  });

  it('hasil penggantian tidak diganti lagi (Andi Putra tidak jadi Putra Putra)', () => {
    const andiPutra = makeLearnerName('Andi Putra', null);
    expect(applyLearnerName(andiPutra, '我叫安迪。 Namaku Andi.')).toBe('我叫Andi Putra。 Namaku Andi Putra.');
  });

  it('teks tanpa nama tidak berubah, termasuk teks kosong', () => {
    expect(applyLearnerName(budi, '')).toBe('');
    expect(applyLearnerName(budi, '你好 Halo')).toBe('你好 Halo');
  });
});

describe('speakerName', () => {
  it('Hanzi untuk kursus Mandarin, nama Latin untuk kursus Inggris', () => {
    const budi = makeLearnerName('Budi', '布迪', pinyin);
    expect(speakerName(budi, 'mandarin')).toBe('布迪');
    expect(speakerName(budi, 'english')).toBe('Budi');
    expect(speakerName(ORIGINAL_NAME, 'mandarin')).toBe('安迪');
  });
});

describe('bersihkanNamaMandarin', () => {
  it('hanya menyisakan Hanzi, membuang spasi dan huruf lain, paling banyak 6 aksara', () => {
    expect(bersihkanNamaMandarin(' 李 明 ')).toBe('李明');
    expect(bersihkanNamaMandarin('Li明x1！')).toBe('明');
    expect(bersihkanNamaMandarin('一二三四五六七八')).toBe('一二三四五六');
    expect(bersihkanNamaMandarin('abc')).toBe('');
  });
});
