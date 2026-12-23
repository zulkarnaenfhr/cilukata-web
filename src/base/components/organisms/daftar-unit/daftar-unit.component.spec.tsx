// Tes organisme DaftarUnit.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Lesson } from '@base/entity/course.model';
import { DaftarUnit } from './daftar-unit.component';

const pel = (id: string): Lesson => ({ id, title: `Pelajaran ${id}`, subtitle: 's', icon: 'book.fill', exercises: [] });

describe('DaftarUnit', () => {
  it('menyusun spanduk dan satu kartu per pelajaran; mengetuk kartu memanggil onPilih dengan pelajarannya', () => {
    const pilih = vi.fn();
    const { container } = render(
      <DaftarUnit nama="Unit 1" judul="Salam" warna="#123456" selesai={1} pelajarBaru={false} onPilih={pilih}
        butir={[{ lesson: pel('a'), status: 'selesai', kata: null }, { lesson: pel('b'), status: 'sekarang', kata: null }]} />,
    );
    expect(container.querySelector('section')?.getAttribute('aria-label')).toBe('Unit 1: Salam');
    expect(container.querySelector('.unit__jumlah')?.textContent).toBe('1/2 pelajaran');
    expect(container.querySelectorAll('li')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Pelajaran b, sekarang' }));
    expect(pilih).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
  });

  it('tombol Panduan hanya bila unit punya panduan', () => {
    const { rerender } = render(<DaftarUnit nama="U" judul="J" warna="#000000" selesai={0} pelajarBaru butir={[]} onPilih={() => {}} />);
    expect(screen.queryByRole('button', { name: /panduan/i })).toBeNull();
    rerender(<DaftarUnit nama="U" judul="J" warna="#000000" selesai={0} pelajarBaru butir={[]} onPilih={() => {}} onPanduan={() => {}} />);
    expect(screen.getByRole('button', { name: 'Buka panduan U' })).toBeTruthy();
  });

  it('jalur menyambung tiap pelajaran ke berikutnya, dan bagian yang sudah dilewati ditandai', () => {
    const butir = (['selesai', 'sekarang', 'terkunci'] as const).map((status, i) => ({ lesson: pel(String(i)), status, kata: null }));
    const { container } = render(<DaftarUnit nama="U" judul="J" warna="#000000" selesai={1} pelajarBaru={false} onPilih={() => {}} butir={butir} />);
    const jalur = [...container.querySelectorAll('.jalur')];
    expect(jalur).toHaveLength(2);
    expect(jalur.map((j) => j.classList.contains('jalur--lewat'))).toEqual([true, false]);
    expect(jalur.every((j) => j.getAttribute('aria-hidden') === 'true')).toBe(true);
  });
});
