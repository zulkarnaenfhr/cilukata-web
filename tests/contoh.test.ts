// Tes contoh untuk memastikan vitest, jsdom, dan TypeScript berjalan.
import { describe, expect, it } from 'vitest';
import { mulai, sapaan } from '../src/app/main';

describe('kerangka aplikasi', () => {
  it('sapaan memuat nama aplikasi', () => {
    expect(sapaan()).toBe('Cilukata');
  });

  it('mulai tanpa elemen akar tidak melakukan apa-apa', () => {
    expect(mulai(null)).toBeNull();
  });

  it('localStorage tersedia di lingkungan tes', () => {
    localStorage.setItem('x', '1');
    expect(localStorage.getItem('x')).toBe('1');
    localStorage.clear();
  });
});
