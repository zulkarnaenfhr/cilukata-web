// Tes atom SrSaja.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SrSaja } from './sr-saja.component';

describe('SrSaja', () => {
  it('memakai kelas sr-saja', () => {
    render(<SrSaja>Benar</SrSaja>);
    expect(screen.getByText('Benar').className).toBe('sr-saja');
  });
});
