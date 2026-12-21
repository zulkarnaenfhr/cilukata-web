// Tes molekul BarisKalimat: dibacakan saat diketuk; pinyin mengikuti pengaturan.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SuaraPalsu } from '@base/helper/testing/sesi.testing';
import { BarisKalimat } from './baris-kalimat.component';

const KALIMAT = { id: 1, hz: '谢谢', py: 'xièxie', idn: 'terima kasih' };

describe('BarisKalimat', () => {
  it('mengetuk membacakan Hanzi-nya', () => {
    const speech = new SuaraPalsu();
    render(<BarisKalimat kalimat={KALIMAT} speech={speech} showPinyin />);
    fireEvent.click(screen.getByRole('button', { name: 'Putar kalimat 谢谢, terima kasih' }));
    expect(speech.catatan).toEqual(['speak:谢谢']);
    expect(screen.getByText('xièxie')).toBeTruthy();
  });

  it('pinyin bisa disembunyikan', () => {
    render(<BarisKalimat kalimat={KALIMAT} speech={new SuaraPalsu()} showPinyin={false} />);
    expect(screen.queryByText('xièxie')).toBeNull();
  });
});
