// Tes alamat kamus: aksara disandikan dan bisa dibaca kembali oleh router.
import { describe, expect, it } from 'vitest';
import { alamatHuruf, alamatKata } from './alamat-kamus.util';
import { cocokkan } from './rute.util';

describe('alamat kamus', () => {
  it('bolak-balik lewat pola rute', () => {
    expect(cocokkan('/kamus/kata/:kata/:id', alamatKata({ simp: 'T恤/?', id: 7 }))).toEqual({ kata: 'T恤/?', id: '7' });
    expect(cocokkan('/kamus/huruf/:ch', alamatHuruf('好'))).toEqual({ ch: '好' });
  });
});
