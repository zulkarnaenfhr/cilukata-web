// Pembantu tes layar: sesi dengan penyimpanan memori, materi nyata tanpa jaringan, suara palsu, dan acak tetap.
import { act } from '@testing-library/react';
import { Session, type SessionDeps } from '@service/session.service';
import { MemoryStorage } from '@base/security/storage.service';
import type { NamaEfek, SoundPort, SpeechPort } from '@base/entity/speech-port.model';
import { materiNyata } from './materi.testing';

/** Pengacak tetap (LCG) supaya urutan opsi di tes selalu sama. */
export function acakTetap(benih = 7): () => number {
  let s = benih;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Suara palsu: mencatat apa yang diminta dibaca. */
export class SuaraPalsu implements SpeechPort {
  /** Catatan: "speak:teks", "pelan:teks", "auto:teks", "urut:a|b", "stop". */
  catatan: string[] = [];
  supported = true;
  /** Bahasa yang dianggap punya suara. */
  suara = new Set<string>(['zh-CN', 'en-US']);
  speak(teks: string, opsi?: { pelan?: boolean }): void { this.catatan.push(`${opsi?.pelan ? 'pelan' : 'speak'}:${teks}`); }
  speakAuto(teks: string): void { this.catatan.push(`auto:${teks}`); }
  speakSequence(daftar: readonly string[]): void { this.catatan.push(`urut:${daftar.join('|')}`); }
  stop(): void { this.catatan.push('stop'); }
  hasVoice(bahasa: string): boolean { return this.suara.has(bahasa); }
  ready(): Promise<void> { return Promise.resolve(); }
  unlock(): void { this.catatan.push('unlock'); }
}

/** Efek palsu: mencatat nama efek yang diputar. */
export class EfekPalsu implements SoundPort {
  diputar: NamaEfek[] = [];
  play(efek: NamaEfek): void { this.diputar.push(efek); }
}

/** Sesi uji: materi nyata dari public/data (zh dan en), penyimpanan baru, suara dan efek palsu. */
export function sesiUji(deps: SessionDeps = {}): Session & { suara: SuaraPalsu; efek: EfekPalsu } {
  const suara = new SuaraPalsu();
  const efek = new EfekPalsu();
  const sesi = new Session({
    storage: new MemoryStorage(),
    fetcher: (url) => Promise.resolve(materiNyata(url.includes('course_en') ? 'english' : 'mandarin')),
    speech: suara,
    sound: efek,
    random: acakTetap(),
    ...deps,
  });
  return Object.assign(sesi, { suara, efek });
}

/** Menunggu `ms` milidetik (waktu nyata) di dalam `act`, supaya gambar ulang React yang terjadi selama itu ikut selesai. */
export async function tunggu(ms = 0): Promise<void> {
  await act(async () => { await new Promise((r) => setTimeout(r, ms)); });
}
