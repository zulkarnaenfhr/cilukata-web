// Tes pembaca berkas: isi dibaca sebagai teks UTF-8 dan objek yang bukan berkas ditolak lewat janji.
import { describe, expect, it } from 'vitest';
import { bacaBerkasTeks } from './berkas.util';

describe('bacaBerkasTeks', () => {
  it('membaca isi berkas, termasuk Hanzi', async () => {
    expect(await bacaBerkasTeks(new File(['{"nama":"李明"}'], 'a.json'))).toBe('{"nama":"李明"}');
    expect(await bacaBerkasTeks(new Blob([''], { type: 'text/plain' }))).toBe('');
  });

  it('objek yang bukan berkas ditolak, tanpa galat yang lolos', async () => {
    await expect(bacaBerkasTeks({} as unknown as Blob)).rejects.toBeTruthy();
  });
});
