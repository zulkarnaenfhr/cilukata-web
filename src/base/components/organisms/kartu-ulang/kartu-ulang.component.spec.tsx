// Tes organisme KartuUlang: jawaban tersembunyi sampai dibuka, lalu dibacakan, lalu dinilai.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SuaraPalsu } from '@base/helper/testing/sesi.testing';
import { KartuUlang } from './kartu-ulang.component';

describe('KartuUlang', () => {
  it('buka jawaban, dibacakan, lalu tiga penilaian', () => {
    const suara = new SuaraPalsu();
    const nilai = vi.fn();
    const { container } = render(<KartuUlang sisa={2} kata="你好" py="nǐ hǎo" arti="halo" speech={suara} onNilai={nilai} />);
    expect(container.textContent).toContain('2 tersisa');
    expect(container.textContent).not.toContain('halo');
    expect(screen.queryByRole('button', { name: 'Putar audio' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tampilkan jawaban' }));
    expect(container.textContent).toContain('nǐ hǎo');
    expect(container.textContent).toContain('halo');
    expect(suara.catatan).toEqual(['speak:你好']);
    for (const t of ['Lupa', 'Sulit', 'Ingat']) fireEvent.click(screen.getByRole('button', { name: t }));
    expect(nilai.mock.calls.map((c) => c[0])).toEqual(['lupa', 'sulit', 'ingat']);
  });

  it('suara di depan untuk ulangan kosakata', () => {
    render(<KartuUlang sisa={1} kata="cat" py="kat" arti="kucing" speech={new SuaraPalsu()} suaraDepan onNilai={() => {}} />);
    expect(screen.getByRole('button', { name: 'Putar audio' })).toBeTruthy();
  });
});
