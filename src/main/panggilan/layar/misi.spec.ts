// Sapaan yang menyalakan misi pertama, di tiga bahasa, termasuk yang diketik dengan pinyin atau romaji.
import { describe, expect, it } from 'vitest';
import { SAPAAN } from './misi.component';

describe('sapaan', () => {
  it('dikenali dalam aksara, pinyin, dan romaji', () => {
    for (const teks of ['你好！', 'ni hao', 'Nǐ hǎo', 'Hello!', 'good morning', 'はじめまして', 'Hajimemashite andi desu', 'こんにちは', 'konbanwa', 'ohayou gozaimasu', 'こんばんは']) {
      expect(SAPAAN.test(teks), teks).toBe(true);
    }
    for (const teks of ['我叫安迪', 'this is it', 'history', 'わたしはアンディです', 'indonesia jin desu']) expect(SAPAAN.test(teks), teks).toBe(false);
  });
});
