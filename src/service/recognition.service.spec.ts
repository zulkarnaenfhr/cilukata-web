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

  /** Tiap teks menjadi satu potong dengan satu alternatif. */
  const potong = (...teks: string[]) => teks.map((transcript) => [{ transcript }]);

  it.each([
    [['你', '你好', '你好吗'], '你好吗'],
    [['你好', '你好'], '你好'],
    [['你好', '，', '你好吗'], '你好吗'],
    [['你', '好', '你好吗'], '你好吗'],
    [['I', ' I like', ' I like dogs'], 'I like dogs'],
    [["I'm from Indo", " I'm from Indonesia"], "I'm from Indonesia"],
    [['こん', 'こんにちは'], 'こんにちは'],
    [['你好', '吗'], '你好吗'],
    [['a', ' apple'], 'a apple'],
  ])('potongan yang memanjang diganti, bukan disambung: %j', (teks, hasil) => {
    expect(kumpulkanUcapan(potong(...teks))).toEqual([hasil]);
  });

  it('sesudah potongan awalan dibuang, alternatif potongan terakhir tetap dipakai', () => {
    expect(kumpulkanUcapan([[{ transcript: '你' }], [{ transcript: '你好' }, { transcript: '泥好' }]])).toEqual(['你好', '泥好']);
  });

  it.each([
    ['好好好', '好好'], ['我我我叫安迪', '我我叫安迪'], ['你好你好你好', '你好'], ['你好，你好，你好', '你好'], ['谢谢谢谢谢谢', '谢谢'],
    ['I I I like dogs', 'I like dogs'], ['thank you thank you thank you', 'thank you'], ['いろいろいろいろいろいろ', 'いろいろ'],
  ])('ulangan tiga kali atau lebih dibuang: %s', (teks, hasil) => {
    expect(kumpulkanUcapan(potong(teks))).toEqual([hasil]);
  });

  it.each([
    '谢谢', '爸爸妈妈', '天天', 'いろいろ', '不行不行', '哈哈哈哈', '一一一二二二', '我的电话是13900001111', 'no no', 'it is one one one two', 'P R A A A',
    'bookkeeper', 'hahaha', '一、二、三！',
  ])('yang bukan gagap dibiarkan: %s', (teks) => {
    expect(kumpulkanUcapan(potong(teks))).toEqual([teks]);
  });
});

describe('RecognitionService', () => {
  it('mengatur mesin: bahasa, terus mendengar walau ada jeda, teks sementara, lima alternatif', () => {
    const { layanan, mesin } = buat();
    layanan.listen('zh-CN');
    expect(mesin).toMatchObject({ lang: 'zh-CN', continuous: true, interimResults: true, maxAlternatives: 5, dimulai: 1 });
  });

  it('hasil ok berisi transkripsi terbaik dan alternatif; teks sementara diteruskan', async () => {
    const { layanan, mesin } = buat();
    const sementara: string[] = [];
    const sesi = layanan.listen('zh-CN', (t) => sementara.push(t));
    mesin.hasil(['你']);
    mesin.hasil(['你好', '泥好']);
    sesi.stop();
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

  it('izin ditolak: ditolak, lalu pengenalan tidak tersedia dan tidak mulai lagi', async () => {
    const { layanan, mesin } = buat();
    expect(layanan.available).toBe(true);
    const sesi = layanan.listen('zh-CN');
    mesin.onerror?.({ error: 'not-allowed' });
    mesin.onend?.();
    expect(await sesi.hasil).toEqual({ status: 'ditolak' });
    expect(layanan.supported).toBe(true);
    expect(layanan.available).toBe(false);
    const lagi = layanan.listen('zh-CN');
    expect(await lagi.hasil).toEqual({ status: 'ditolak' });
    expect(mesin.dimulai).toBe(1);
  });

  it.each(['audio-capture', 'service-not-allowed'])('galat %s tidak permanen: menjadi galat dan boleh mencoba lagi', async (galat) => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.onerror?.({ error: galat });
    mesin.onend?.();
    expect(await sesi.hasil).toEqual({ status: 'galat' });
    expect(layanan.available).toBe(true);
    layanan.listen('zh-CN');
    expect(mesin.dimulai).toBe(2);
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
  it('sesudah selesai, mesin tetap dibatalkan supaya mikrofon dilepas', async () => {
    const { layanan, mesin } = buat();
    const sesi = layanan.listen('zh-CN');
    mesin.hasil(['你好']);
    sesi.stop();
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
    sesi.stop();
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
    sesi.stop();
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
    const kalimat = '我叫安迪今年十二岁住在雅加达喜欢看书画画';
    // Teks bertambah tiap 1,5 detik, lebih cepat daripada jeda diam, selama 30 detik.
    for (let i = 1; i <= 20; i++) { mesin.hasil([kalimat.slice(0, i)]); vi.advanceTimersByTime(1500); }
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

describe('RecognitionService: suara tokoh yang masih jalan', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it.each([
    [{ speaking: true, pending: false }, ['cancel', 'start']],
    [{ speaking: false, pending: true }, ['cancel', 'start']],
    [{ speaking: false, pending: false }, ['start']],
  ])('%j: dipotong sebelum start hanya bila memang sedang bicara, dan dicatat', (keadaan, urutan) => {
    const jejak: string[] = [];
    const catatan: string[] = [];
    vi.stubGlobal('speechSynthesis', { ...keadaan, cancel: () => jejak.push('cancel') });
    const mesin = new MesinPalsu();
    mesin.start = () => { jejak.push('start'); };
    new RecognitionService(() => mesin, (t) => catatan.push(t)).listen('zh-CN');
    expect(jejak).toEqual(urutan);
    expect(catatan.includes('suara tokoh dipotong')).toBe(urutan.length === 2);
  });
});

describe('RecognitionService: pelajar belum selesai bicara tetapi mesin berhenti sendiri', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  /** Layanan yang memberi mesin baru tiap diminta; semuanya dicatat di `semua`. */
  function buatBeruntun(atur: (m: MesinPalsu, ke: number) => void = () => {}) {
    const semua: MesinPalsu[] = [];
    const layanan = new RecognitionService(() => { const m = new MesinPalsu(); atur(m, semua.length); semua.push(m); return m; }, () => {});
    return { layanan, semua };
  }

  it.each([
    ['zh-CN', '我叫', '安迪', '我叫安迪'],
    ['ja-JP', 'わたしは', 'アンディです', 'わたしはアンディです'],
    ['en-US', 'I like', 'dogs', 'I like dogs'],
  ])('%s: mendengarkan dilanjutkan dan ucapannya disambung', async (bahasa, awal, lanjutan, utuh) => {
    const { layanan, semua } = buatBeruntun();
    const sementara: string[] = [];
    const sesi = layanan.listen(bahasa, (teks) => sementara.push(teks));
    semua[0]!.hasil([awal]);
    semua[0]!.onend?.();
    expect(semua).toHaveLength(2);
    expect(semua[1]).toMatchObject({ lang: bahasa, continuous: true, dimulai: 1 });
    expect(semua[0]!.dibatalkan).toBe(1);
    semua[1]!.hasil([lanjutan]);
    expect(sementara.at(-1)).toBe(utuh);
    vi.advanceTimersByTime(JEDA_DIAM);
    semua[1]!.onend?.();
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: [utuh] });
    expect(semua).toHaveLength(2);
  });

  it('jeda berpikir 2,5 detik di tengah kalimat tidak menghentikan', () => {
    const { layanan, semua } = buatBeruntun();
    layanan.listen('zh-CN');
    semua[0]!.hasil(['我叫']);
    vi.advanceTimersByTime(2500);
    expect(semua[0]!.dihentikan).toBe(0);
  });

  it('berhenti karena diam (no-speech) sesudah mendengar sesuatu juga dilanjutkan', () => {
    const { layanan, semua } = buatBeruntun();
    layanan.listen('zh-CN');
    semua[0]!.hasil(['我叫']);
    semua[0]!.onerror?.({ error: 'no-speech' });
    semua[0]!.onend?.();
    expect(semua).toHaveLength(2);
  });

  it.each(['gagal dimulai', 'ditolak'])('lanjutan %s: yang sudah terdengar tetap dikirim dan mikrofon tidak dianggap ditolak', async (cara) => {
    const { layanan, semua } = buatBeruntun((m, ke) => { if (ke === 1 && cara === 'gagal dimulai') m.gagalMulai = true; });
    const sesi = layanan.listen('zh-CN');
    semua[0]!.hasil(['我叫']);
    semua[0]!.onend?.();
    if (cara === 'ditolak') { semua[1]!.onerror?.({ error: 'not-allowed' }); semua[1]!.onend?.(); }
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['我叫'] });
    expect(layanan.available).toBe(true);
  });

  it('mesin yang terus-menerus berhenti tidak dinyalakan ulang tanpa batas', async () => {
    const { layanan, semua } = buatBeruntun();
    const sesi = layanan.listen('zh-CN');
    semua[0]!.hasil(['我叫']);
    for (let i = 0; i < 40; i++) semua.at(-1)!.onend?.();
    expect(semua.length).toBeLessThanOrEqual(11);
    expect(await sesi.hasil).toEqual({ status: 'ok', heard: ['我叫'] });
  });
});
