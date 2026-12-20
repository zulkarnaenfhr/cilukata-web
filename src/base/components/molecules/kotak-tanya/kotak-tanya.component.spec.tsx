// Tes molekul KotakTanya lewat hook useTanya: Esc sama dengan batal dan fokus kembali; Tab berputar; tombol setuju.
import { fireEvent, render, screen, act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useTanya } from '@base/hooks/use-tanya.hook';
import { KotakTanya } from './kotak-tanya.component';

/** Halaman uji: satu tombol pemicu dan kotak tanya dari hook. */
function Uji({ hasil }: { hasil: (b: boolean) => void }) {
  const { tanya, dialog } = useTanya();
  return (
    <div>
      <button type="button" onClick={() => { void tanya({ judul: 'J', pesan: 'P', ya: 'Ya' }).then(hasil); }}>Pemicu</button>
      {dialog ? <KotakTanya {...dialog} /> : null}
    </div>
  );
}

describe('KotakTanya', () => {
  it('Esc sama dengan batal dan fokus kembali ke pemicu; Tab berputar di dalam kotak', async () => {
    let hasil: boolean | null = null;
    render(<Uji hasil={(b) => { hasil = b; }} />);
    const pemicu = screen.getByRole('button', { name: 'Pemicu' });
    pemicu.focus();
    fireEvent.click(pemicu);
    const dlg = screen.getByRole('alertdialog');
    expect(dlg.getAttribute('aria-labelledby')).toBeTruthy();
    expect(document.activeElement?.textContent).toBe('Batal');
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('Ya');
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('Batal');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await act(async () => {});
    expect(hasil).toBe(false);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(pemicu);
  });

  it('tombol setuju mengembalikan true', async () => {
    let hasil: boolean | null = null;
    render(<Uji hasil={(b) => { hasil = b; }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pemicu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ya' }));
    await act(async () => {});
    expect(hasil).toBe(true);
  });
});
