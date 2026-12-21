// Tes template TataLetakBertab: isi, navigasi dua butir, dan butir yang aktif.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TataLetakBertab } from './tata-letak-bertab.component';

describe('TataLetakBertab', () => {
  it('lima bagian utama; kursus Inggris tanpa menulis menyembunyikan tab Menulis; Jepang punya Menulis dan Video Call', () => {
    const { rerender } = render(<TataLetakBertab aktif="kamus"><p>x</p></TataLetakBertab>);
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#/peta', '#/panggilan', '#/kamus', '#/menulis', '#/profil']);
    expect(screen.getByRole('link', { name: 'Kamus' }).getAttribute('aria-current')).toBe('page');
    rerender(<TataLetakBertab aktif="kamus" bahasa="english"><p>x</p></TataLetakBertab>);
    expect(screen.queryByRole('link', { name: 'Menulis' })).toBeNull();
    rerender(<TataLetakBertab aktif="kamus" bahasa="japanese"><p>x</p></TataLetakBertab>);
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['#/peta', '#/panggilan', '#/kamus', '#/menulis', '#/profil']);
  });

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
