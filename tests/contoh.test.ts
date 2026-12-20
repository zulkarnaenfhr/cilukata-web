// Tes contoh untuk memastikan vitest, jsdom, dan TypeScript berjalan.
import { describe, expect, it } from 'vitest';
import { mulai, sapaan } from '../src/app/main';

describe('kerangka aplikasi', () => {
  it('sapaan memuat nama aplikasi', () => {
    expect(sapaan()).toBe('Cilukata');
  });

  it('mulai menulis sapaan ke elemen akar (jsdom tersedia)', () => {
    const akar = document.createElement('div');
    mulai(akar);
    expect(akar.textContent).toBe('Cilukata');
  });

  it('localStorage tersedia di lingkungan tes', () => {
    localStorage.setItem('x', '1');
    expect(localStorage.getItem('x')).toBe('1');
    localStorage.clear();
  });
});
