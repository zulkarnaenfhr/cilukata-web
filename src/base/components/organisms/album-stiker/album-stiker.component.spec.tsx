// Tes organisme AlbumStiker.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { albumStiker } from '@service/stiker.service';
import { AlbumStiker } from './album-stiker.component';

describe('AlbumStiker', () => {
  it('menyebut jumlah jenis yang didapat; yang belum didapat tidak disebut namanya', () => {
    const { container } = render(<AlbumStiker album={albumStiker(Array.from({ length: 14 }, (_, i) => i), (i) => i === 0 || i === 12 || i === 1)} />);
    expect(screen.getByRole('heading', { name: 'Stiker saya · 2 dari 12' })).toBeTruthy();
    const nama = [...container.querySelectorAll('li')].map((li) => li.getAttribute('aria-label'));
    expect(nama.slice(0, 3)).toEqual(['Tunas bambu, punya 2', 'Lampion, punya 1', 'Stiker belum didapat']);
    expect(container.querySelectorAll('.album__slot--belum')).toHaveLength(10);
  });
});
