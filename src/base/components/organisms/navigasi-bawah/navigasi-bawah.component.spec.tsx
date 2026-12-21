// Tes organisme NavigasiBawah: tautan, butir yang sedang dibuka, dan nama menu.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NavigasiBawah } from './navigasi-bawah.component';

const BUTIR = [
  { rute: '/peta', label: 'Belajar', ikon: 'peta' },
  { rute: '/profil', label: 'Profil', ikon: 'orang' },
];

describe('NavigasiBawah', () => {
  it('menu bernama "Menu utama" dengan tautan hash tiap butir', () => {
    render(<NavigasiBawah butir={BUTIR} aktif="/peta" />);
    expect(screen.getByRole('navigation', { name: 'Menu utama' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Belajar' }).getAttribute('href')).toBe('#/peta');
    expect(screen.getByRole('link', { name: 'Profil' }).getAttribute('href')).toBe('#/profil');
  });

  it('hanya butir yang dibuka bertanda halaman sekarang', () => {
    render(<NavigasiBawah butir={BUTIR} aktif="/profil" />);
    expect(screen.getByRole('link', { name: 'Profil' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Belajar' }).getAttribute('aria-current')).toBeNull();
  });
});
