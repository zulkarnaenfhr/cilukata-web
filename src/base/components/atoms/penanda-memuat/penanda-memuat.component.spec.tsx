// Tes atom PenandaMemuat.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PenandaMemuat } from './penanda-memuat.component';

describe('PenandaMemuat', () => {
  it('berperan status dan berisi keterangan memuat', () => {
    render(<PenandaMemuat />);
    expect(screen.getByRole('status').textContent).toContain('disiapkan');
  });
});
