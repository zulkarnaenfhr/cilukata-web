// @vitest-environment node
// Tes service worker (kerangka `tools/sw.template.js` yang sudah diisi): dijalankan di lingkungan Node dengan `self`,
// `caches`, dan jaringan tiruan, jadi seluruh aturannya (pasang, aktif, pesan, fetch) teruji tanpa browser.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { isiKerangka } from '../../tools/pwa-plugin.mjs';

const KERANGKA = fs.readFileSync(path.join(process.cwd(), 'tools/sw.template.js'), 'utf8');
/** Cara mengambil dari jaringan (tiruan). */
type Jaringan = (r: { url: string }) => Promise<Response>;
const DAFTAR = ['assets/app.js', 'assets/app.css', 'data/course.json', 'index.html'];

/** Cache tiruan: peta alamat -> isi teks, dengan `match` yang mengerti ignoreSearch. */
class CacheTiruan {
  isi = new Map<string, string>();
  /** Permintaan yang dikirim saat `addAll` (untuk memeriksa opsinya). */
  diminta: Request[] = [];
  constructor(private readonly jaringan: Jaringan) {}
  async addAll(daftar: Request[]): Promise<void> {
    for (const r of daftar) {
      this.diminta.push(r);
      const res = await this.jaringan(r);
      if (!res.ok) throw new TypeError(`addAll gagal: ${r.url} ${res.status}`);
      this.isi.set(r.url, await res.text());
    }
  }
  async put(r: { url: string } | string, res: Response): Promise<void> {
    this.isi.set(typeof r === 'string' ? r : r.url, await res.text());
  }
  async keys(): Promise<{ url: string }[]> {
    return [...this.isi.keys()].map((url) => ({ url }));
  }
  async delete(r: { url: string } | string): Promise<boolean> {
    return this.isi.delete(typeof r === 'string' ? r : r.url);
  }
  async match(r: { url: string } | string, opsi: { ignoreSearch?: boolean; ignoreVary?: boolean } = {}): Promise<Response | undefined> {
    // Seperti Cache.match asli, boleh diberi alamat (teks) atau permintaan.
    const url = typeof r === 'string' ? r : r.url;
    const kunci = opsi.ignoreSearch ? url.split('?')[0]! : url;
    // Isi disimpan sebagai teks dan Response dibuat baru tiap kali, supaya bisa dibaca berulang kali.
    for (const [u, isi] of this.isi) if ((opsi.ignoreSearch ? u.split('?')[0] : u) === kunci) return new Response(isi);
    return undefined;
  }
}

/** Satu service worker yang sudah dimuat beserta tempat bermainnya. */
interface Dunia {
  pendengar: Map<string, (e: unknown) => void>;
  cache: Map<string, CacheTiruan>;
  jaringan: Mock<Jaringan>;
  self: { skipWaiting: ReturnType<typeof vi.fn>; clients: { claim: ReturnType<typeof vi.fn> } };
  /** Mengirim peristiwa dan mengembalikan janji yang diberikan ke `waitUntil` / `respondWith`. */
  kirim(jenis: string, tambahan?: Record<string, unknown>): Promise<unknown>;
}

/** Memuat service worker dengan versi dan daftar tertentu. `tempat` = alamat sw.js. */
function muat(versi: string, daftar: string[], tempat = 'https://contoh.test/sw.js', jaringan?: Jaringan): Dunia {
  const pendengar = new Map<string, (e: unknown) => void>();
  const cache = new Map<string, CacheTiruan>();
  const net: Mock<Jaringan> = vi.fn(jaringan ?? (async (r) => new Response(`isi:${r.url}`, { status: 200 })));
  const self = {
    location: { href: tempat },
    addEventListener: (j: string, f: (e: unknown) => void) => { pendengar.set(j, f); },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
  };
  const caches = {
    open: async (nama: string) => { if (!cache.has(nama)) cache.set(nama, new CacheTiruan(net)); return cache.get(nama)!; },
    keys: async () => [...cache.keys()],
    delete: async (nama: string) => cache.delete(nama),
  };
  new Function('self', 'caches', 'fetch', 'Request', 'Response', 'URL', isiKerangka(KERANGKA, versi, daftar))(self, caches, net, Request, Response, URL);
  return {
    pendengar, cache, jaringan: net, self,
    async kirim(jenis, tambahan = {}) {
      let janji: unknown = undefined;
      const e = { ...tambahan, waitUntil: (p: unknown) => { janji = p; }, respondWith: (p: unknown) => { janji = p; } };
      pendengar.get(jenis)!(e);
      return janji;
    },
  };
}

/** Permintaan tiruan. */
const minta = (url: string, tambahan: Record<string, unknown> = {}) => ({ method: 'GET', url, mode: 'cors', ...tambahan });

describe('service worker: pemasangan', () => {
  it('menyimpan semua berkas daftar di cache bernama versi, melewati cache HTTP, dan tidak langsung mengambil alih', async () => {
    const d = muat('abc123', DAFTAR);
    await d.kirim('install');
    const cache = d.cache.get('cilukata-abc123')!;
    expect([...cache.isi.keys()].sort()).toEqual(DAFTAR.map((j) => `https://contoh.test/${j}`).sort());
    expect(cache.diminta.every((r) => r.cache === 'reload')).toBe(true);
    expect(d.self.skipWaiting).not.toHaveBeenCalled();
  });

  it('satu berkas gagal diunduh: pemasangan gagal (versi lama tetap dipakai)', async () => {
    const d = muat('abc123', DAFTAR, 'https://contoh.test/sw.js', async (r) => new Response('x', { status: r.url.endsWith('course.json') ? 404 : 200 }));
    await expect(d.kirim('install')).rejects.toThrow('addAll gagal');
  });

  it('aplikasi di subfolder: alamat berkas relatif terhadap folder sw.js', async () => {
    const d = muat('v1', ['index.html', 'assets/a.js'], 'https://contoh.test/belajar/sw.js');
    await d.kirim('install');
    expect([...d.cache.get('cilukata-v1')!.isi.keys()].sort()).toEqual(['https://contoh.test/belajar/assets/a.js', 'https://contoh.test/belajar/index.html']);
  });
});

describe('service worker: aktif dan pembaruan', () => {
  it('membuang cache cilukata versi lama, menyimpan versi baru dan cache milik pihak lain, lalu mengambil alih halaman', async () => {
    const d = muat('baru', DAFTAR);
    await d.kirim('install');
    d.cache.set('cilukata-lama', new CacheTiruan(d.jaringan));
    d.cache.set('milik-lain', new CacheTiruan(d.jaringan));
    await d.kirim('activate');
    expect([...d.cache.keys()].sort()).toEqual(['cilukata-baru', 'milik-lain']);
    expect(d.self.clients.claim).toHaveBeenCalledTimes(1);
  });

  it('hanya pesan LEWATI_TUNGGU yang membuat versi baru mengambil alih', () => {
    const d = muat('v', DAFTAR);
    void d.kirim('message', { data: { type: 'lain' } });
    void d.kirim('message', { data: null });
    void d.kirim('message', { data: 'LEWATI_TUNGGU' });
    expect(d.self.skipWaiting).not.toHaveBeenCalled();
    void d.kirim('message', { data: { type: 'LEWATI_TUNGGU' } });
    expect(d.self.skipWaiting).toHaveBeenCalledTimes(1);
  });
});

describe('service worker: melayani permintaan', () => {
  /** Service worker yang sudah terpasang, dengan jaringan yang kemudian dianggap putus. */
  async function terpasangLaluOffline(): Promise<Dunia> {
    const d = muat('v1', DAFTAR);
    await d.kirim('install');
    d.jaringan.mockImplementation(async () => { throw new TypeError('Failed to fetch'); });
    return d;
  }
  /** Isi teks jawaban. */
  const teks = async (janji: unknown): Promise<string> => (await (janji as Promise<Response>)).text();

  it('berkas yang disimpan dijawab dari cache walau jaringan putus; parameter alamat diabaikan', async () => {
    const d = await terpasangLaluOffline();
    expect(await teks(await d.kirim('fetch', { request: minta('https://contoh.test/data/course.json') }))).toBe('isi:https://contoh.test/data/course.json');
    expect(await teks(await d.kirim('fetch', { request: minta('https://contoh.test/assets/app.js?v=9') }))).toBe('isi:https://contoh.test/assets/app.js');
  });

  it('halaman (navigasi) ke alamat apa pun dijawab index.html dari cache', async () => {
    const d = await terpasangLaluOffline();
    for (const alamat of ['https://contoh.test/', 'https://contoh.test/index.html', 'https://contoh.test/?utm=x']) {
      expect(await teks(await d.kirim('fetch', { request: minta(alamat, { mode: 'navigate' }) }))).toBe('isi:https://contoh.test/index.html');
    }
  });

  it('permintaan bukan GET dan permintaan ke situs lain tidak disentuh', async () => {
    const d = await terpasangLaluOffline();
    for (const request of [minta('https://contoh.test/data/course.json', { method: 'POST' }), minta('https://lain.test/data/course.json')]) {
      const e = { request, respondWith: vi.fn() };
      d.pendengar.get('fetch')!(e);
      expect(e.respondWith).not.toHaveBeenCalled();
    }
  });


  it('yang tidak ada di cache diambil dari jaringan; bila jaringan putus jadi galat jaringan biasa', async () => {
    const d = await terpasangLaluOffline();
    d.jaringan.mockImplementation(async (r: { url: string }) => new Response(`jaringan:${r.url}`));
    expect(await teks(await d.kirim('fetch', { request: minta('https://contoh.test/lain.json') }))).toBe('jaringan:https://contoh.test/lain.json');
    d.jaringan.mockImplementation(async () => { throw new TypeError('putus'); });
    const jawab = await ((await d.kirim('fetch', { request: minta('https://contoh.test/lain.json') })) as Promise<Response>);
    expect(jawab.type).toBe('error');
  });

  it('setelah versi baru aktif, jawaban datang dari cache versi baru', async () => {
    let versi = 'satu';
    const d = muat('v2', DAFTAR, 'https://contoh.test/sw.js', async (r) => new Response(`${versi}:${r.url}`));
    await d.kirim('install');
    versi = 'dua';
    d.jaringan.mockImplementation(async () => { throw new TypeError('putus'); });
    expect(await teks(await d.kirim('fetch', { request: minta('https://contoh.test/data/course.json') }))).toBe('satu:https://contoh.test/data/course.json');
  });
});

describe('service worker: potongan kamus disimpan saat dipakai', () => {
  const INDEKS = 'https://contoh.test/data/kamus/indeks.json';
  const POTONGAN = 'https://contoh.test/data/kamus/py/000.json?v=aaa';
  const teks = async (janji: unknown): Promise<string> => (await (janji as Promise<Response>)).text();

  it('pemasangan tidak mengunduh apa pun dari kamus; potongan yang pernah dibuka tersedia tanpa jaringan', async () => {
    const d = muat('v1', DAFTAR);
    await d.kirim('install');
    expect(d.jaringan.mock.calls.every(([r]) => !r.url.includes('kamus'))).toBe(true);
    expect(await teks(await d.kirim('fetch', { request: minta(POTONGAN) }))).toBe(`isi:${POTONGAN}`);
    d.jaringan.mockImplementation(async () => { throw new TypeError('putus'); });
    expect(await teks(await d.kirim('fetch', { request: minta(POTONGAN) }))).toBe(`isi:${POTONGAN}`);
    expect([...d.cache.get('kamus-cilukata')!.isi.keys()]).toEqual([POTONGAN]);
  });

  it('versi potongan dibedakan lewat ?v= (tidak diabaikan)', async () => {
    const d = muat('v1', DAFTAR);
    await d.kirim('fetch', { request: minta(POTONGAN) });
    const baru = POTONGAN.replace('aaa', 'bbb');
    expect(await teks(await d.kirim('fetch', { request: minta(baru) }))).toBe(`isi:${baru}`);
    expect(d.jaringan).toHaveBeenCalledTimes(2);
  });

  it('daftar isi dari jaringan dulu; potongan versi lama dibuang; tanpa jaringan dipakai salinannya', async () => {
    const d = muat('v1', DAFTAR);
    await d.kirim('fetch', { request: minta(POTONGAN) });
    d.jaringan.mockImplementation(async () => new Response('{"versi":"bbb"}'));
    expect(await teks(await d.kirim('fetch', { request: minta(INDEKS) }))).toBe('{"versi":"bbb"}');
    expect([...d.cache.get('kamus-cilukata')!.isi.keys()]).toEqual([INDEKS]);
    d.jaringan.mockImplementation(async () => { throw new TypeError('putus'); });
    expect(await teks(await d.kirim('fetch', { request: minta(INDEKS) }))).toBe('{"versi":"bbb"}');
  });

  it('jawaban galat tidak disimpan, dan tanpa salinan jadi galat jaringan', async () => {
    const d = muat('v1', DAFTAR, 'https://contoh.test/sw.js', async () => new Response('x', { status: 404 }));
    expect((await (await d.kirim('fetch', { request: minta(POTONGAN) }) as Promise<Response>)).status).toBe(404);
    expect(d.cache.get('kamus-cilukata')!.isi.size).toBe(0);
    d.jaringan.mockImplementation(async () => { throw new TypeError('putus'); });
    expect((await (await d.kirim('fetch', { request: minta(POTONGAN) }) as Promise<Response>)).type).toBe('error');
  });

  it('versi aplikasi baru tidak membuang kamus yang sudah tersimpan', async () => {
    const d = muat('baru', DAFTAR);
    await d.kirim('fetch', { request: minta(POTONGAN) });
    await d.kirim('install');
    await d.kirim('activate');
    expect([...d.cache.keys()].sort()).toEqual(['cilukata-baru', 'kamus-cilukata']);
  });
});

describe('service worker: materi tingkat lanjut', () => {
  const N4 = 'https://contoh.test/data/course_ja_n4.json';
  const N3 = 'https://contoh.test/data/course_ja_n3.json';
  const teks = async (janji: unknown): Promise<string> => (await (janji as Promise<Response>)).text();
  const ambil = async (d: Dunia, url: string): Promise<string> => teks(await d.kirim('fetch', { request: minta(url) }));
  const tersimpan = (d: Dunia): string[] => [...(d.cache.get('materi-cilukata')?.isi.keys() ?? [])].sort();
  const putus = (d: Dunia): void => { d.jaringan.mockImplementation(async () => { throw new TypeError('Failed to fetch'); }); };

  it('disimpan saat pertama dipakai, lalu dijawab dari cache walau putus', async () => {
    const d = muat('v1', DAFTAR);
    expect(await ambil(d, `${N4}?v=a`)).toBe(`isi:${N4}?v=a`);
    expect(tersimpan(d)).toEqual([`${N4}?v=a`]);
    putus(d);
    expect(await ambil(d, `${N4}?v=a`)).toBe(`isi:${N4}?v=a`);
  });

  it('versi baru menggantikan versi lama berkas yang sama saja', async () => {
    const d = muat('v1', DAFTAR);
    await ambil(d, `${N4}?v=a`);
    await ambil(d, `${N3}?v=a`);
    await ambil(d, `${N4}?v=b`);
    expect(tersimpan(d)).toEqual([`${N3}?v=a`, `${N4}?v=b`]);
  });

  it('versi baru belum bisa diambil (putus atau galat server): versi lama dipakai dan tetap disimpan', async () => {
    const d = muat('v1', DAFTAR);
    await ambil(d, `${N4}?v=a`);
    putus(d);
    expect(await ambil(d, `${N4}?v=b`)).toBe(`isi:${N4}?v=a`);
    d.jaringan.mockImplementation(async () => new Response('rusak', { status: 500 }));
    expect(await ambil(d, `${N4}?v=b`)).toBe(`isi:${N4}?v=a`);
    expect(tersimpan(d)).toEqual([`${N4}?v=a`]);
  });

  it('tidak ikut terbuang saat versi aplikasi berganti', async () => {
    const d = muat('baru', DAFTAR);
    await ambil(d, `${N4}?v=a`);
    await d.kirim('activate');
    expect(tersimpan(d)).toEqual([`${N4}?v=a`]);
  });
});

describe('service worker: kamus Jepang disimpan saat dipakai (bukan pra-simpan)', () => {
  const KAMUS_JA = 'https://contoh.test/data/kamus_ja.json';
  const ambil = async (d: Dunia, url: string): Promise<string> => (await (await d.kirim('fetch', { request: minta(url) }) as Promise<Response>)).text();
  const putus = (d: Dunia): void => { d.jaringan.mockImplementation(async () => { throw new TypeError('Failed to fetch'); }); };

  it('pemasangan tidak mengunduhnya; diambil dari jaringan lalu disimpan, dan tanpa jaringan dipakai salinannya', async () => {
    const d = muat('v1', DAFTAR);
    await d.kirim('install');
    expect(d.jaringan.mock.calls.some(([r]) => r.url.includes('kamus_ja'))).toBe(false);
    d.jaringan.mockImplementation(async () => new Response('baru'));
    expect(await ambil(d, KAMUS_JA)).toBe('baru');
    expect([...d.cache.get('kamus-cilukata')!.isi.keys()]).toEqual([KAMUS_JA]);
    putus(d);
    expect(await ambil(d, KAMUS_JA)).toBe('baru');
  });

  it('goresan Jepang juga tidak ikut pemasangan dan disimpan di cache kamus saat dipakai', async () => {
    const d = muat('v1', DAFTAR);
    await d.kirim('install');
    expect(d.jaringan.mock.calls.some(([r]) => r.url.includes('goresan_ja'))).toBe(false);
    d.jaringan.mockImplementation(async () => new Response('goresan'));
    expect(await ambil(d, 'https://contoh.test/data/goresan_ja.json')).toBe('goresan');
    putus(d);
    expect(await ambil(d, 'https://contoh.test/data/goresan_ja.json')).toBe('goresan');
    expect([...d.cache.get('kamus-cilukata')!.isi.keys()]).toEqual(['https://contoh.test/data/goresan_ja.json']);
  });

  it('versi dari jaringan menggantikan salinan; galat server tidak menggantikannya', async () => {
    const d = muat('v1', DAFTAR);
    d.jaringan.mockImplementation(async () => new Response('lama'));
    expect(await ambil(d, KAMUS_JA)).toBe('lama');
    d.jaringan.mockImplementation(async () => new Response('rusak', { status: 500 }));
    expect(await ambil(d, KAMUS_JA)).toBe('lama');
    d.jaringan.mockImplementation(async () => new Response('baru'));
    expect(await ambil(d, KAMUS_JA)).toBe('baru');
  });

  it('tanpa salinan dan tanpa jaringan jadi galat jaringan biasa', async () => {
    const d = muat('v1', DAFTAR);
    putus(d);
    expect((await (await d.kirim('fetch', { request: minta(KAMUS_JA) }) as Promise<Response>)).type).toBe('error');
  });
});

describe('service worker: rekaman suara', () => {
  const SUARA = 'https://contoh.test/suara/zh-w-1.m4a';
  const bunyi = async (): Promise<Response> => new Response('0123456789', { headers: { 'Content-Type': 'audio/mp4' } });
  const putar = async (d: Dunia, range?: string): Promise<Response> =>
    await d.kirim('fetch', { request: minta(SUARA, { headers: new Headers(range ? { range } : {}) }) }) as Response;

  it('disimpan saat pertama diputar, lalu tetap terdengar tanpa internet dan bertahan saat versi berganti', async () => {
    const d = muat('v1', DAFTAR, undefined, bunyi);
    expect(await (await putar(d)).text()).toBe('0123456789');
    await d.kirim('activate');
    d.jaringan.mockImplementation(async () => { throw new TypeError('putus'); });
    expect(await (await putar(d)).text()).toBe('0123456789');
  });

  it('permintaan potongan (Safari) dijawab 206 dari salinan utuh', async () => {
    const d = muat('v1', DAFTAR, undefined, bunyi);
    const sebagian = await putar(d, 'bytes=2-5');
    expect([sebagian.status, sebagian.headers.get('Content-Range'), await sebagian.text()]).toEqual([206, 'bytes 2-5/10', '2345']);
    const sisa = await putar(d, 'bytes=7-');
    expect([sisa.headers.get('Content-Range'), await sisa.text()]).toEqual(['bytes 7-9/10', '789']);
    expect(d.jaringan).toHaveBeenCalledTimes(1);
  });

  it('galat server tidak disimpan', async () => {
    const d = muat('v1', DAFTAR, undefined, async () => new Response('tidak ada', { status: 404 }));
    expect((await putar(d)).status).toBe(404);
    d.jaringan.mockImplementation(bunyi);
    expect((await putar(d)).status).toBe(200);
  });
});
