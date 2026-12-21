// Tes molekul HasilTulis.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HasilTulis } from './hasil-tulis.component';

describe('HasilTulis', () => {
  it('membedakan tepat semua dan goresan meleset', () => {
    const { rerender } = render(<HasilTulis salah={0} />);
    expect(screen.getByRole('status').textContent).toBe('Tepat semua.');
    rerender(<HasilTulis salah={3} />);
    expect(screen.getByRole('status').textContent).toBe('Selesai. 3 goresan meleset.');
  });
});
