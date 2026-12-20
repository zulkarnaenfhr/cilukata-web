// Tes atom Peringatan.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Peringatan } from './peringatan.component';

describe('Peringatan', () => {
  it('berperan status dan bisa berwarna info', () => {
    render(<><Peringatan>Awas</Peringatan><Peringatan info>Info</Peringatan></>);
    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(screen.getByText('Awas').className).toBe('peringatan');
    expect(screen.getByText('Info').className).toBe('peringatan peringatan--info');
  });
});
