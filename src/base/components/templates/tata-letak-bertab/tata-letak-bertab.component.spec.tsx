// Tes template TataLetakBertab: isi, navigasi dua butir, dan butir yang aktif.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TataLetakBertab } from './tata-letak-bertab.component';

describe('TataLetakBertab', () => {
  it('menampilkan isi dan navigasi Belajar dan Profil', () => {
    render(<TataLetakBertab aktif="belajar"><p>isi halaman</p></TataLetakBertab>);
    expect(screen.getByText('isi halaman')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Belajar' }).getAttribute('href')).toBe('#/peta');
    expect(screen.getByRole('link', { name: 'Profil' }).getAttribute('href')).toBe('#/profil');
    expect(screen.getByRole('link', { name: 'Belajar' }).getAttribute('aria-current')).toBe('page');
  });

  it('bagian profil menandai Profil', () => {
    render(<TataLetakBertab aktif="profil"><p>x</p></TataLetakBertab>);
    expect(screen.getByRole('link', { name: 'Profil' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Belajar' }).getAttribute('aria-current')).toBeNull();
  });
});
