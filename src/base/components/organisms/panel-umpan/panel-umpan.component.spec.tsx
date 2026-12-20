// Tes organisme PanelUmpan: pujian acak yang tetap, judul sesuai hasil, jawaban benar, penjelasan, dan fokus.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PUJIAN, pesan } from '@base/helper/message/id.message';
import { PanelUmpan } from './panel-umpan.component';

describe('PanelUmpan', () => {
  it('benar: pujian dari daftar yang tidak berganti saat digambar ulang, tanpa jawaban benar', () => {
    const acak = vi.fn(() => 0.3);
    const { container, rerender } = render(<PanelUmpan benar akanUlang={false} jawaban="Halo" acak={acak} onLanjut={() => {}} />);
    const judul = container.querySelector('.umpan__judul')!.textContent!;
    expect(PUJIAN.some((p) => judul.includes(p))).toBe(true);
    rerender(<PanelUmpan benar akanUlang={false} jawaban="Halo" acak={acak} onLanjut={() => {}} />);
    expect(acak).toHaveBeenCalledTimes(1);
    expect(container.textContent).not.toContain('Jawaban benar:');
    expect(screen.getByRole('region', { name: 'Jawabanmu benar' })).toBeTruthy();
  });

  it('salah: pesan "hampir" bila akan diulang, "belum kena" bila tidak; jawaban benar dan penjelasan tampil', () => {
    const { container, rerender } = render(<PanelUmpan benar={false} akanUlang jawaban="我是学生" penjelasan="Ingat **是**." acak={() => 0} onLanjut={() => {}} />);
    expect(container.textContent).toContain(pesan('umpan.hampir'));
    expect(container.textContent).toContain('Jawaban benar: 我是学生');
    expect(container.querySelector('.umpan__jawaban .hanzi')).not.toBeNull();
    expect(container.querySelector('.teks-isi strong')?.textContent).toBe('是');
    rerender(<PanelUmpan benar={false} akanUlang={false} jawaban="x" acak={() => 0} onLanjut={() => {}} />);
    expect(container.textContent).toContain(pesan('umpan.belumKena'));
  });

  it('judul bisa difokuskan dan terbaca "Benar."/"Salah." untuk pembaca layar; tombol Lanjut bekerja', () => {
    const lanjut = vi.fn();
    const { container } = render(<PanelUmpan benar={false} akanUlang jawaban="x" acak={() => 0} onLanjut={lanjut} />);
    expect(container.querySelector('[data-fokus]')?.textContent).toContain('Salah.');
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }));
    expect(lanjut).toHaveBeenCalled();
  });
});
