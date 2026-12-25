// Tes molekul KotakAngka: nama lengkap untuk pembaca layar dan isi yang terlihat.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KotakAngka } from './kotak-angka.component';

describe('KotakAngka', () => {
  it('kelompok bernama "label: nilai" dan menampilkan angkanya', () => {
    render(<KotakAngka ikon="berlian" nilai="1.250" label="Total poin" />);
    expect(screen.getByRole('group', { name: 'Total poin: 1.250' })).toBeTruthy();
    expect(screen.getByText('1.250').textContent).toBe('1.250');
  });
});
