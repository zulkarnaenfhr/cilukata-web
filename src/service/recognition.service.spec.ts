// Tes pengenalan ucapan browser dengan mesin palsu: hasil, alternatif, izin ditolak, galat, dan pembatalan.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JEDA_DIAM, MAKS_REKAM, RecognitionService, TUNGGU_BICARA, TUNGGU_SELESAI, kumpulkanUcapan, pembuatMesinBrowser, type MesinPengenal, type PeristiwaHasil } from './recognition.service';

/** Mesin palsu yang bisa digerakkan tes. */
class MesinPalsu implements MesinPengenal {
  lang = '';
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((e: PeristiwaHasil) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  dimulai = 0;
  dihentikan = 0;
  dibatalkan = 0;
  gagalMulai = false;
  start(): void { if (this.gagalMulai) throw new Error('sudah jalan'); this.dimulai++; }
  stop(): void { this.dihentikan++; }
  abort(): void { this.dibatalkan++; }
  /** Mengirim satu hasil: tiap potong adalah daftar alternatif. */
  hasil(...potong: string[][]): void { this.onresult?.({ results: potong.map((alt) => alt.map((transcript) => ({ transcript }))) }); }
}

/** Layanan dengan satu mesin palsu yang dikembalikan lewat `mesin`. */
function buat(): { layanan: RecognitionService; mesin: MesinPalsu } {
  const mesin = new MesinPalsu();
  return { layanan: new RecognitionService(() => mesin), mesin };
}

describe('kumpulkanUcapan', () => {
  it('satu potong: terbaik di depan lalu alternatif, tanpa kembar dan tanpa yang kosong', () => {
    expect(kumpulkanUcapan([[{ transcript: '你好' }, { transcript: '泥好' }, { transcript: '你好' }, { transcript: ' ' }]])).toEqual(['你好', '泥好']);
  });
  it('beberapa potong disambung; alternatif potongan tidak dipakai', () => {
    expect(kumpulkanUcapan([[{ transcript: '你好' }, { transcript: 'x' }], [{ transcript: '吗' }]])).toEqual(['你好吗']);
  });
  it('kosong tetap kosong', () => {
    expect(kumpulkanUcapan([])).toEqual([]);
  });
});

describe('RecognitionService', () => {
  it('mengatur mesin: bahasa, satu ucapan, teks sementara, lima alternatif', () => {
    const { layanan, mesin } = buat();
    layanan.listen('zh-CN');
    expect(mesin).toMatchObject({ lang: 'zh-CN', continuous: false, interimResults: true, maxAlternatives: 5, dimulai: 1 });
  });

  it('hasil ok berisi transkripsi terbaik dan alternatif; teks sementara diteruskan', async () => {
    const { layanan, mesin } = buat();
    const sementara: string[] = [];
    const sesi = layanan.listen('zh-CN', (t) => sementara.push(t));
    mesin.hasil(['你']);
    mesin.hasil(['你好', '泥好']);
    mesin.onend?.();
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['你好', '泥好'] });
    expect(sementara).toEqual(['你', '你好']);
  });

  it('stop meminta mesin berhenti; hasil menunggu onend', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('en-US');
    mesin.hasil(['hello']);
    sesi.stop();
    expect(mesin.dihentikan).toBe(1);
    mesin.onend?.();
    expect((await sesi.hasil).status).toBe('ok');
  });

  it('tanpa suara: tidakAda (galat no-speech atau berakhir kosong)', async () => {
    const a = buat();
    const sa = a.layanan.listen('zh-CN');
    a.mesin.onerror?.({ error: 'no-speech' });
    a.mesin.onend?.();
    expect(await sa.hasil).toEqual({ status: 'tidakAda' });
    const b = buat();
    const sb = b.layanan.listen('zh-CN');
    b.mesin.onend?.();
    expect(await sb.hasil).toEqual({ status: 'tidakAda' });
  });

  it('izin ditolak atau mikrofon tidak ada: ditolak, lalu pengenalan tidak tersedia dan tidak mulai lagi', async () => {
    for (const galat of ['not-allowed', 'service-not-allowed', 'audio-capture']) {
      const { layanan, mesin } = buat();
      expect(layanan.available).toBe(true);
      const sesi = layanan.listen('zh-CN');
      mesin.onerror?.({ error: galat });
      mesin.onend?.();
      expect(await sesi.hasil).toEqual({ status: 'ditolak' });
      expect(layanan.supported).toBe(true);
      expect(layanan.available).toBe(false);
      const lagi = layanan.listen('zh-CN');
      expect(await lagi.hasil).toEqual({ status: 'ditolak' });
      expect(mesin.dimulai).toBe(1);
    }
  });

  it('galat lain (mis. jaringan) menjadi galat dan pengenalan tetap tersedia', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.onerror?.({ error: 'network' });
    mesin.onend?.();
    expect(await sesi.hasil).toEqual({ status: 'galat' });
    expect(layanan.available).toBe(true);
  });

  it('cancel mematikan mesin dan menyelesaikan dengan batal; peristiwa susulan diabaikan', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    sesi.cancel();
    expect(mesin.dibatalkan).toBe(1);
    expect(mesin.onend).toBeNull();
    expect(await sesi.hasil).toEqual({ status: 'batal' });
  });

  it('mesin yang gagal dimulai atau gagal dibuat menjadi galat', async () => {
    const { layanan, mesin } = buat();
    mesin.gagalMulai = true;
    expect(await layanan.listen('zh-CN').hasil).toEqual({ status: 'galat' });
    const rusak = new RecognitionService(() => { throw new Error('tak bisa'); });
    expect(await rusak.listen('zh-CN').hasil).toEqual({ status: 'galat' });
  });

  it('browser tanpa pengenalan ucapan: tidak didukung dan tidak tersedia', async () => {
    const tanpa = new RecognitionService(null);
    expect(tanpa.supported).toBe(false);
    expect(tanpa.available).toBe(false);
    expect(await tanpa.listen('zh-CN').hasil).toEqual({ status: 'galat' });
  });
});

describe('pembuatMesinBrowser', () => {
  it('memakai SpeechRecognition, lalu webkitSpeechRecognition, atau null bila tak ada', () => {
    class A { lang = 'a'; }
    class B { lang = 'b'; }
    expect(pembuatMesinBrowser({} as Window)).toBeNull();
    expect((pembuatMesinBrowser({ webkitSpeechRecognition: B } as unknown as Window)!() as unknown as B).lang).toBe('b');
    expect((pembuatMesinBrowser({ SpeechRecognition: A, webkitSpeechRecognition: B } as unknown as Window)!() as unknown as A).lang).toBe('a');
  });
});

describe('RecognitionService: melepas mikrofon antar giliran (nyangkut di Safari)', () => {
  it('sesudah mesin selesai sendiri, mesin tetap dibatalkan supaya mikrofon dilepas', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.hasil(['你好']);
    mesin.onend?.();
    expect((await sesi.hasil).status).toBe('ok');
    expect(mesin.dibatalkan).toBe(1);
  });

  it('mulai mendengarkan lagi membuang sesi sebelumnya yang belum tuntas', async () => {
    const mesin = [new MesinPalsu(), new MesinPalsu()];
    let ke = 0;
    const layanan = new RecognitionService(() => mesin[ke++]!);
    const pertama = layanan.listen('zh-CN');
    layanan.listen('zh-CN');
    expect(await pertama.hasil).toEqual({ status: 'batal' });
    expect(mesin[0]!.dibatalkan).toBe(1);
    expect(mesin[1]!.dimulai).toBe(1);
  });

  it('mencatat kejadian untuk dicari penyebabnya, tanpa isi ucapan', async () => {
    const catatan: string[] = [];
    const mesin = new MesinPalsu();
    const layanan = new RecognitionService(() => mesin, (t) => catatan.push(t));
    const sesi = layanan.listen('zh-CN');
    mesin.hasil(['你好']);
    mesin.onend?.();
    await sesi.hasil;
    expect(catatan.join(' | ')).toContain('mulai zh-CN');
    expect(catatan.join(' | ')).toContain('selesai ok');
    expect(catatan.join(' | ')).not.toContain('你好');
  });
});

describe('RecognitionService: mesin yang diam (Safari dan iPhone)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('pelajar selesai bicara tetapi mesin tidak berhenti sendiri: dihentikan, lalu hasilnya tetap dipakai', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.hasil(['你好']);
    vi.advanceTimersByTime(JEDA_DIAM);
    expect(mesin.dihentikan).toBe(1);
    // onend tidak pernah datang.
    vi.advanceTimersByTime(TUNGGU_SELESAI);
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['你好'] });
    expect(mesin.dibatalkan).toBe(1);
  });

  it('hasil yang terus datang menunda penghentian', () => {
    const { layanan, mesin } = buat();
    layanan.listen('zh-CN');
    mesin.hasil(['你']);
    vi.advanceTimersByTime(JEDA_DIAM - 1);
    mesin.hasil(['你好']);
    vi.advanceTimersByTime(JEDA_DIAM - 1);
    expect(mesin.dihentikan).toBe(0);
  });

  it('tombol "selesai bicara" tanpa onend: tetap dijawab', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.hasil(['谢谢']);
    sesi.stop();
    vi.advanceTimersByTime(TUNGGU_SELESAI);
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['谢谢'] });
  });

  it('mesin tidak memberi apa pun: berakhir "tidakAda", bukan menggantung', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    vi.advanceTimersByTime(TUNGGU_BICARA + TUNGGU_SELESAI);
    expect(await sesi.hasil).toEqual({ status: 'tidakAda' });
    expect(mesin.dihentikan).toBe(1);
  });

  it('mesin membatalkan sendiri sesudah mendengar sesuatu: ucapan tidak dibuang', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.hasil(['你好']);
    mesin.onerror?.({ error: 'aborted' });
    mesin.onend?.();
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['你好'] });
  });

  it('mesin membatalkan sendiri tanpa mendengar apa pun: dilaporkan, bukan diam', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.onerror?.({ error: 'aborted' });
    mesin.onend?.();
    expect(await sesi.hasil).toEqual({ status: 'tidakAda' });
  });

  it('mesin mengulang teks yang sama terus-menerus: tetap ditutup', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    for (let i = 0; i < 6; i++) { mesin.hasil(['你好']); vi.advanceTimersByTime(500); }
    vi.advanceTimersByTime(TUNGGU_SELESAI);
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['你好'] });
  });

  it('hasil yang datang sesudah diminta berhenti tidak menunda penutupan', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.hasil(['你']);
    sesi.stop();
    vi.advanceTimersByTime(TUNGGU_SELESAI - 1);
    mesin.hasil(['你好']);
    vi.advanceTimersByTime(1);
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['你好'] });
  });
});

describe('RecognitionService: ucapan yang sudah terdengar tidak hilang', () => {
  it('hasil kosong sesudah teks sementara tidak menghapus apa yang sudah didengar', async () => {
    const { layanan, mesin } = buat();
    const sementara: string[] = [];
    const sesi = layanan.listen('zh-CN', (t) => sementara.push(t));
    mesin.hasil(['我很喜欢吃米饭']);
    mesin.hasil(['']);
    mesin.hasil();
    mesin.onend?.();
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['我很喜欢吃米饭'] });
    expect(sementara).toEqual(['我很喜欢吃米饭']);
  });
});

describe('RecognitionService: batas lama merekam', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('teks yang terus tumbuh tidak membuat mikrofon menyala tanpa batas', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    let teks = '';
    // Teks bertambah tiap 1,5 detik, lebih cepat daripada jeda diam, selama 30 detik.
    for (let i = 0; i < 20; i++) { teks += '好'; mesin.hasil([teks]); vi.advanceTimersByTime(1500); }
    expect(mesin.dihentikan).toBe(1);
    const hasil = await sesi.hasil;
    expect(hasil.status).toBe('ok');
    // Yang dikirim adalah yang sudah terdengar sampai batas (20 detik + tenggang selesai).
    expect(hasil.status === 'ok' && hasil.heard[0]!.length).toBeGreaterThanOrEqual(13);
  });

  it('batas lama merekam sekitar 20 detik, dan timernya ikut dibersihkan sesudah sesi selesai', async () => {
    expect(MAKS_REKAM).toBe(20000);
    const mesin = new MesinPalsu();
    // Tanpa catatan perangkat: penyimpanan jsdom punya pewaktu sendiri yang mengganggu hitungan.
    const layanan = new RecognitionService(() => mesin, () => {});
    const sesi = layanan.listen('zh-CN');
    mesin.onend?.();
    await sesi.hasil;
    expect(vi.getTimerCount()).toBe(0);
  });
});
