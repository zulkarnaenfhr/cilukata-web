// Tes organisme BilahStatistik: nama untuk pembaca layar, angka berpemisah ribuan, huruf bahasa di cincin.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BilahStatistik } from './bilah-statistik.component';

describe('BilahStatistik', () => {
  it('tiap butir punya nama lengkap dan angka berpemisah ribuan', () => {
    const { container } = render(<BilahStatistik language="mandarin" todayXP={15} dailyGoal={30} streak={3} xp={1234} />);
    expect(screen.getByRole('img', { name: 'Belajar bahasa Mandarin, target harian 15 dari 30 XP' }).textContent).toContain('15/30');
    expect(screen.getByRole('img', { name: 'Hari beruntun 3 hari' }).className).not.toContain('redup');
    expect(screen.getByRole('img', { name: '1234 XP' }).textContent).toBe('1.234');
    expect(container.querySelector('.cincin__huruf')?.textContent).toBe('中');
  });

  it('hari beruntun nol tampil redup; kursus Inggris memakai huruf En', () => {
    const { container } = render(<BilahStatistik language="english" todayXP={0} dailyGoal={30} streak={0} xp={0} />);
    expect(screen.getByRole('img', { name: 'Hari beruntun 0 hari' }).className).toContain('redup');
    expect(container.querySelector('.cincin__huruf')?.textContent).toBe('En');
  });
});
