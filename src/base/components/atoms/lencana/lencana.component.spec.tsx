// Tes atom Lencana.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Lencana } from './lencana.component';

describe('Lencana', () => {
  it('memakai kelas sesuai gaya (bawaan pilihan)', () => {
    render(<><Lencana gaya="benar">Selesai</Lencana><Lencana>Materi</Lencana></>);
    expect(screen.getByText('Selesai').className).toContain('lencana--benar');
    expect(screen.getByText('Materi').className).toContain('lencana--pilihan');
  });
});
