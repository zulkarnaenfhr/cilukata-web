// Tes akun dengan server tiruan: masuk, menyamakan kemajuan tanpa menimpa diam-diam, pindah perangkat, keluar, hapus.
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { AkunError } from '@base/entity/akun.model';
import { MemoryStorage } from '@base/security/storage.service';
import { sebabGalat, SupabaseServer, type ServerAkun, type SesiAkun } from './akun-server.service';
import { AkunService, sidik } from './akun.service';
import { LibraryStore } from './library-store.service';
import { ProgressStore } from './progress-store.service';

/** Server di memori yang meniru `simpan-online.sql`: satu baris per akun, satu perangkat pemegang. */
function serverTiruan() {
  const baris = new Map<string, { perangkat: string; data: unknown }>();
  const keadaan = { putus: false, google: true };
  const sesi = (email: string): SesiAkun => ({ accessToken: email, refreshToken: `r-${email}`, expiresAt: Number.MAX_SAFE_INTEGER, userId: email, email });
  const jaringan = (): void => { if (keadaan.putus) throw new AkunError('offline'); };
  const server: ServerAkun = {
    daftar: async () => null,
    kirimUlang: async () => {},
    verifikasi: async (email) => sesi(email),
    masuk: async (email) => { jaringan(); return sesi(email); },
    perpanjang: async (r) => sesi(r.slice(2)),
    googleAktif: async () => { jaringan(); return keadaan.google; },
    alamatGoogle: (kembali, sidikNonce) => `https://server/google?kembali=${encodeURIComponent(kembali)}&n=${sidikNonce}`,
    tukarToken: async (token, nonce) => { jaringan(); if (!nonce || token === 'basi') throw new AkunError('kode'); return sesi('g@contoh.id'); },
    lupa: async () => {},
    setSandi: async () => {},
    keluar: async () => {},
    muat: async (perangkat, ambilAlih, token) => {
      jaringan();
      const b = baris.get(token);
      if (b && ambilAlih) b.perangkat = perangkat;
      return b ? structuredClone(b.data) : null;
    },
    simpan: async (perangkat, data, baru, token) => {
      jaringan();
      if (baru && !baris.has(token)) baris.set(token, { perangkat, data: null });
      const b = baris.get(token);
      if (!b) return 'missing';
      if (b.perangkat !== perangkat) return 'moved';
      b.data = structuredClone(data);
      return 'ok';
    },
    hapus: async (token) => { baris.delete(token); },
  };
  return { server, baris, keadaan };
}

/** Satu perangkat dengan penyimpanannya sendiri. */
function perangkat(server: ServerAkun, nama: string, storage = new MemoryStorage()) {
  const progress = new ProgressStore({ storage });
  const library = new LibraryStore(storage);
  const akun = new AkunService({ server, storage, progress, library, uuid: () => nama });
  return { akun, progress, library, storage };
}

/** Memberi perangkat XP sejumlah `xp` (lewat data utuh, seperti memulihkan cadangan). */
const isi = (p: ProgressStore, xp: number): void => p.replaceAll({ ...p.snapshot(), xp });
const xpDi = (s: ReturnType<typeof serverTiruan>, email: string): number => (s.baris.get(email)!.data as { progress: { xp: number } }).progress.xp;

describe('AkunService', () => {
  it('masuk pertama kali: kemajuan yang sudah ada di perangkat dikirim ke akun, tanpa nama', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    await a.akun.mulai();
    a.progress.setUserName('Budi');
    isi(a.progress, 40);
    await a.akun.masukSandi('a@contoh.id', 'x');
    expect(a.akun.status).toBe('tersimpan');
    expect(xpDi(s, 'a@contoh.id')).toBe(40);
    expect(JSON.stringify(s.baris.get('a@contoh.id')!.data)).not.toContain('Budi');
  });

  it('perangkat baru yang kosong: kemajuan akun langsung kembali, nama di perangkat tidak berubah', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    isi(a.progress, 40);
    await a.akun.masukSandi('a@contoh.id', 'x');
    const b = perangkat(s.server, 'hp-2');
    b.progress.setUserName('Sari');
    await b.akun.masukSandi('a@contoh.id', 'x');
    expect(b.akun.pilihan).toBeNull();
    expect(b.progress.xp).toBe(40);
    expect(b.progress.userName).toBe('Sari');
    expect(s.baris.get('a@contoh.id')!.perangkat).toBe('hp-2');
  });

  it.each([['akun', 40], ['perangkat', 7]] as const)('akun dan perangkat berbeda: tidak ada yang berubah sebelum memilih (%s)', async (sumber, hasil) => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    isi(a.progress, 40);
    await a.akun.masukSandi('a@contoh.id', 'x');
    const b = perangkat(s.server, 'hp-2');
    isi(b.progress, 7);
    await b.akun.masukSandi('a@contoh.id', 'x');
    expect(b.akun.pilihan).toEqual({ akun: { xp: 40, pelajaran: 0 }, perangkat: { xp: 7, pelajaran: 0 } });
    expect(b.progress.xp).toBe(7);
    expect(xpDi(s, 'a@contoh.id')).toBe(40);
    await b.akun.pilih(sumber);
    expect(b.progress.xp).toBe(hasil);
    expect(xpDi(s, 'a@contoh.id')).toBe(hasil);
  });

  it('belajar tanpa internet: dibuka lagi, yang di perangkat lebih baru sehingga dikirim tanpa bertanya', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    await a.akun.mulai();
    isi(a.progress, 10);
    await a.akun.masukSandi('a@contoh.id', 'x');
    s.keadaan.putus = true;
    isi(a.progress, 25);
    await a.akun.simpanSekarang();
    expect(a.akun.status).toBe('tertunda');
    s.keadaan.putus = false;
    const lagi = perangkat(s.server, 'hp-1', a.storage);
    await lagi.akun.mulai();
    expect(lagi.akun.pilihan).toBeNull();
    expect(xpDi(s, 'a@contoh.id')).toBe(25);
  });

  it('kemajuan diatur ulang saat tanpa internet: akun tidak mengembalikan yang lama', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    isi(a.progress, 10);
    await a.akun.masukSandi('a@contoh.id', 'x');
    a.progress.resetAll();
    const lagi = perangkat(s.server, 'hp-1', a.storage);
    await lagi.akun.mulai();
    expect(lagi.progress.xp).toBe(0);
    expect(xpDi(s, 'a@contoh.id')).toBe(0);
  });

  it('dipakai di perangkat lain: perangkat lama berhenti menyimpan sampai mengambil alih', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    await a.akun.mulai();
    isi(a.progress, 10);
    await a.akun.masukSandi('a@contoh.id', 'x');
    const b = perangkat(s.server, 'hp-2');
    await b.akun.masukSandi('a@contoh.id', 'x');
    isi(a.progress, 11);
    await a.akun.simpanSekarang();
    expect(a.akun.status).toBe('pindah');
    expect(xpDi(s, 'a@contoh.id')).toBe(10);
    await a.akun.pakaiDiSini();
    expect(a.akun.status).toBe('tersimpan');
    expect(xpDi(s, 'a@contoh.id')).toBe(11);
  });

  it('akun lain di perangkat yang sama tidak mendapat kemajuan maupun nama akun sebelumnya', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    await a.akun.mulai();
    a.progress.setUserName('Budi');
    isi(a.progress, 40);
    await a.akun.masukSandi('a@contoh.id', 'x');
    expect(await a.akun.keluar()).toBe(true);
    expect(a.akun.masuk).toBe(false);
    await a.akun.masukSandi('b@contoh.id', 'x');
    expect(a.progress.xp).toBe(0);
    expect(a.progress.userName).not.toBe('Budi');
    expect(xpDi(s, 'a@contoh.id')).toBe(40);
  });

  it('keluar saat ada kemajuan yang belum tersimpan harus dipaksa', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    await a.akun.mulai();
    isi(a.progress, 10);
    await a.akun.masukSandi('a@contoh.id', 'x');
    s.keadaan.putus = true;
    isi(a.progress, 12);
    expect(await a.akun.keluar()).toBe(false);
    expect(a.akun.masuk).toBe(true);
    expect(await a.akun.keluar(true)).toBe(true);
    expect(a.akun.masuk).toBe(false);
    expect(a.progress.xp).toBe(12);
  });

  it('isi akun bukan dari versi web (mis. aplikasi iPhone) tidak pernah ditimpa', async () => {
    const s = serverTiruan();
    s.baris.set('a@contoh.id', { perangkat: 'iphone', data: { progress: { xp: 99 }, library: {} } });
    const a = perangkat(s.server, 'hp-1');
    await a.akun.mulai();
    isi(a.progress, 5);
    await a.akun.masukSandi('a@contoh.id', 'x');
    expect(a.akun.status).toBe('asing');
    await a.akun.simpanSekarang();
    expect(xpDi(s, 'a@contoh.id')).toBe(99);
    expect(s.baris.get('a@contoh.id')!.perangkat).toBe('iphone');
  });

  it('hapus akun: data online hilang, kemajuan di perangkat tetap', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    isi(a.progress, 10);
    await a.akun.masukSandi('a@contoh.id', 'x');
    await a.akun.hapus();
    expect(a.akun.masuk).toBe(false);
    expect(s.baris.size).toBe(0);
    expect(a.progress.xp).toBe(10);
  });

  it('sesi tetap ada sesudah aplikasi ditutup, juga tanpa internet', async () => {
    const s = serverTiruan();
    const a = perangkat(s.server, 'hp-1');
    await a.akun.masukSandi('a@contoh.id', 'x');
    s.keadaan.putus = true;
    const lagi = perangkat(s.server, 'hp-1', a.storage);
    await lagi.akun.mulai();
    expect(lagi.akun.masuk).toBe(true);
    expect(lagi.akun.status).toBe('tertunda');
  });

  it('sidik tidak bergantung urutan kunci', () => {
    expect(sidik({ a: 1, b: [1, { c: 2, d: 3 }] })).toBe(sidik({ b: [1, { d: 3, c: 2 }], a: 1 }));
  });
});

describe('AkunService: masuk lewat Google', () => {
  /** Perangkat dengan browser tiruan di alamat `alamat`. */
  function diBrowser(s: ReturnType<typeof serverTiruan>, alamat: string, storage = new MemoryStorage()) {
    const peramban = { alamat: () => alamat, buka: vi.fn(), ganti: vi.fn() };
    const progress = new ProgressStore({ storage });
    const akun = new AkunService({ server: s.server, storage, progress, library: new LibraryStore(storage), peramban, uuid: () => 'hp-1' });
    return { akun, peramban, progress, storage };
  }

  it('membuka halaman Google dengan sidik nonce, dan menyimpan nonce aslinya', async () => {
    const s = serverTiruan();
    const a = diBrowser(s, 'https://app.contoh/index.html?x=1#/profil');
    await a.akun.masukGoogle();
    const tujuan = new URL(a.peramban.buka.mock.calls[0]![0] as string);
    expect(tujuan.searchParams.get('kembali')).toBe('https://app.contoh/');
    const nonce = a.storage.getItem('cilukata.akun-google.v1')!;
    expect(nonce).toMatch(/^[A-Za-z0-9_-]{64}$/);
    expect(tujuan.searchParams.get('n')).toBe(createHash('sha256').update(nonce).digest('hex'));
  });

  it('Google belum dinyalakan atau tanpa internet: tidak meninggalkan aplikasi', async () => {
    const s = serverTiruan();
    const a = diBrowser(s, 'https://app.contoh/');
    s.keadaan.google = false;
    await expect(a.akun.masukGoogle()).rejects.toMatchObject({ jenis: 'googleMati' });
    s.keadaan.putus = true;
    await expect(a.akun.masukGoogle()).rejects.toMatchObject({ jenis: 'offline' });
    expect(a.peramban.buka).not.toHaveBeenCalled();
  });

  it('kembali dari Google membawa token: masuk, kemajuan tersimpan, token dibuang dari alamat', async () => {
    const s = serverTiruan();
    const storage = new MemoryStorage();
    await diBrowser(s, 'https://app.contoh/', storage).akun.masukGoogle();
    const b = diBrowser(s, 'https://app.contoh/#id_token=abc&authuser=0', storage);
    isi(b.progress, 30);
    const jalan = b.akun.mulai();
    expect(b.akun.memuat).toBe(true);
    await jalan;
    expect(b.akun.masuk).toBe(true);
    expect(b.akun.email).toBe('g@contoh.id');
    expect(xpDi(s, 'g@contoh.id')).toBe(30);
    expect(b.peramban.ganti).toHaveBeenCalledWith('https://app.contoh/');
  });

  it.each([
    'https://app.contoh/#error=access_denied',
    'https://app.contoh/#id_token=basi',
  ])('gagal di Google (%s): tetap di layar masuk dengan sebabnya', async (alamat) => {
    const s = serverTiruan();
    const storage = new MemoryStorage();
    await diBrowser(s, 'https://app.contoh/', storage).akun.masukGoogle();
    const b = diBrowser(s, alamat, storage);
    await b.akun.mulai();
    expect(b.akun.masuk).toBe(false);
    expect(b.akun.memuat).toBe(false);
    expect(b.akun.galatAwal).toBe('googleGagal');
    expect(b.peramban.ganti).toHaveBeenCalledWith('https://app.contoh/');
  });

  it('token di alamat tanpa pernah menekan tombol Google diabaikan', async () => {
    const b = diBrowser(serverTiruan(), 'https://app.contoh/#id_token=titipan');
    await b.akun.mulai();
    expect(b.akun.masuk).toBe(false);
    expect(b.peramban.ganti).not.toHaveBeenCalled();
  });
});

describe('SupabaseServer', () => {
  it('Google: cek dinyalakan tanpa isi permintaan, alamat langsung ke Google, dan penukaran token', async () => {
    const ambil = vi.fn(async (a: string | URL | Request) => new Response(JSON.stringify(
      String(a).endsWith('settings') ? { external: { google: true } } : { access_token: 't', refresh_token: 'r', user: { id: 'u1', email: 'g@contoh.id' } },
    )));
    const s = new SupabaseServer('https://p', 'k', 'id-google', ambil as typeof fetch);
    expect(await s.googleAktif()).toBe(true);
    expect((ambil.mock.calls[0] as unknown as [string, RequestInit])[1].body).toBeUndefined();
    const tujuan = new URL(s.alamatGoogle('https://app/', 'abc'));
    expect(tujuan.host).toBe('accounts.google.com');
    const q = tujuan.searchParams;
    expect([q.get('client_id'), q.get('redirect_uri'), q.get('response_type'), q.get('nonce')]).toEqual(['id-google', 'https://app/', 'id_token', 'abc']);
    expect((await s.tukarToken('token', 'acak')).email).toBe('g@contoh.id');
    const [alamat, opsi] = ambil.mock.calls[1] as unknown as [string, RequestInit];
    expect(alamat).toBe('https://p/auth/v1/token?grant_type=id_token');
    expect(JSON.parse(opsi.body as string)).toEqual({ provider: 'google', id_token: 'token', nonce: 'acak' });
  });

  const jawab = (status: number, isiBalasan: unknown): typeof fetch => vi.fn(async () => new Response(JSON.stringify(isiBalasan), { status }));

  it('masuk mengirim kunci publik dan membaca sesi', async () => {
    const ambil = jawab(200, { access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'u1', email: 'A@Contoh.id' } });
    const sesi = await new SupabaseServer('https://p.supabase.co', 'kunci', 'id-google', ambil, () => 1000).masuk('a@contoh.id', 'rahasia');
    expect(sesi).toEqual({ accessToken: 't', refreshToken: 'r', expiresAt: 3_601_000, userId: 'u1', email: 'a@contoh.id' });
    const [alamat, opsi] = vi.mocked(ambil).mock.calls[0]!;
    expect(alamat).toBe('https://p.supabase.co/auth/v1/token?grant_type=password');
    expect((opsi!.headers as Record<string, string>).apikey).toBe('kunci');
  });

  it('daftar yang perlu konfirmasi email mengembalikan null', async () => {
    expect(await new SupabaseServer('https://p', 'k', 'id-google', jawab(200, { id: 'u1', email: 'a@contoh.id' })).daftar('a@contoh.id', 'x')).toBeNull();
  });

  it('galat dipetakan dari error_code, dan jaringan putus menjadi offline', async () => {
    await expect(new SupabaseServer('https://p', 'k', 'id-google', jawab(400, { error_code: 'invalid_credentials' })).masuk('a', 'b')).rejects.toMatchObject({ jenis: 'salah' });
    await expect(new SupabaseServer('https://p', 'k', 'id-google', async () => { throw new TypeError('putus'); }).lupa('a')).rejects.toMatchObject({ jenis: 'offline' });
    expect(sebabGalat(403, { error_code: 'email_address_not_authorized' })).toBe('emailDitolak');
    expect(sebabGalat(429, null)).toBe('terlaluSering');
    expect(sebabGalat(500, {})).toBe('server');
  });
});
