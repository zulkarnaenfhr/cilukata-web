// Tes template TataLetakIndukRincian: slot terpasang, lembar terbuka menambah kelas, dan latar menutup lembar.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TataLetakIndukRincian } from './tata-letak-induk-rincian.component';

/** Tata letak uji dengan isi sederhana. */
function Uji({ terbuka, modal, tutup = () => {} }: { terbuka: boolean; modal: boolean; tutup?: () => void }) {
  return (
    <TataLetakIndukRincian
      judul={<h1>Peta</h1>} kepala={<p>kepala</p>} daftar={<p>daftar</p>} bawah={<p>bawah</p>} rincian={<p>rincian</p>}
      lembarTerbuka={terbuka} rincianModal={modal} onTutupLembar={tutup}
    />
  );
}

describe('TataLetakIndukRincian', () => {
  it('semua slot terpasang; rincian bernama "Ringkasan pelajaran"', () => {
    render(<Uji terbuka={false} modal={false} />);
    for (const t of ['kepala', 'daftar', 'bawah', 'rincian']) expect(screen.getByText(t)).toBeTruthy();
    expect(screen.getByRole('complementary', { name: 'Ringkasan pelajaran' })).toBeTruthy();
    expect(screen.getByRole('main').className).toBe('peta');
  });

  it('lembar terbuka: kelas peta--lembar dan rincian menjadi dialog modal; latar menutup lembar', () => {
    const tutup = vi.fn();
    render(<Uji terbuka modal tutup={tutup} />);
    expect(screen.getByRole('main').className).toBe('peta peta--lembar');
    expect(screen.getByRole('dialog', { name: 'Ringkasan pelajaran' }).getAttribute('aria-modal')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Tutup ringkasan pelajaran', hidden: true }));
    expect(tutup).toHaveBeenCalled();
  });
});
