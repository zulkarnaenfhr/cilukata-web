// Tes template TataLetakSatuKolom.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TataLetakSatuKolom } from './tata-letak-satu-kolom.component';

describe('TataLetakSatuKolom', () => {
  it('berupa landmark main dengan kelas layar; opsi tengah dan kelas tambahan', () => {
    render(<TataLetakSatuKolom tengah kelas="panduan"><h1>Isi</h1></TataLetakSatuKolom>);
    expect(screen.getByRole('main').className).toBe('layar layar--tengah panduan');
    expect(screen.getByRole('heading', { name: 'Isi' })).toBeTruthy();
  });
});
