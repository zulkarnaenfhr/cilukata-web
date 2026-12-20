// Tes atom Toast.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Toast } from './toast.component';

describe('Toast', () => {
  it('menampilkan pesan hanya bila teks ada, wadah status tetap ada', () => {
    const { rerender, container } = render(<Toast teks="" />);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(container.querySelector('.toast')).toBeNull();
    rerender(<Toast teks="Halo" />);
    expect(container.querySelector('.toast')?.textContent).toBe('Halo');
  });
});
