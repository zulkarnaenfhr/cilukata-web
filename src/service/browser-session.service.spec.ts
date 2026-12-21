// Tes penyusunan sesi browser: pengenalan ucapan dipasang menurut kemampuan jendela, dan pembuka kunci suara.
import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '@base/security/storage.service';
import { buatSesiBrowser } from './browser-session.service';
import type { MesinPengenal } from './recognition.service';

/** Sesi dengan penyimpanan memori, tanpa suara dan tanpa pemutar nyata. */
const buat = (tambahan: Parameters<typeof buatSesiBrowser>[0] = {}) =>
  buatSesiBrowser({ storage: new MemoryStorage(), mesin: null, buatPemutar: () => ({ play: () => Promise.resolve(), pause() {}, currentTime: 0, volume: 1 }) as never, ...tambahan });

describe('buatSesiBrowser', () => {
  it('jendela tanpa SpeechRecognition: pengenalan tidak didukung dan soal bicara mati walau Dewasa', () => {
    const { session } = buat({ win: {} as Window });
    session.modes.chooseAdult();
    expect(session.recognizer.supported).toBe(false);
    expect(session.speakingOff).toBe(true);
  });

  it('jendela dengan webkitSpeechRecognition: pengenalan didukung dan soal bicara menyala di Dewasa saja', () => {
    class Mesin { }
    const win = { webkitSpeechRecognition: Mesin, addEventListener() {}, removeEventListener() {} } as unknown as Window;
    const { session } = buat({ win });
    expect(session.recognizer.supported).toBe(true);
    expect(session.speakingOff).toBe(true); // belum memilih mode = Anak
    session.modes.chooseAdult();
    expect(session.speakingOff).toBe(false);
  });

  it('mesin pengenal bisa diganti lewat bahan', () => {
    const { session } = buat({ mesinPengenal: () => ({}) as MesinPengenal });
    expect(session.recognizer.supported).toBe(true);
    expect(buat({ mesinPengenal: null }).session.recognizer.supported).toBe(false);
  });
});
