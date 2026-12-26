// Sambungan ke Supabase: akun (Auth) dan tiga fungsi simpan kemajuan di `supabase/simpan-online.sql` (repo iOS).
// Padanan `SupabaseServer` di iOS. Hanya memakai `fetch`; kunci yang dipakai adalah kunci "publishable".
import { AkunError, type GalatAkun } from '@base/entity/akun.model';

/** Sesi masuk. Kata sandi tidak pernah disimpan, hanya dua token ini. */
export interface SesiAkun {
  accessToken: string;
  refreshToken: string;
  /** Waktu kedaluwarsa (md). */
  expiresAt: number;
  userId: string;
  email: string;
}

/** Jawaban `simpan_kemajuan`. */
export type HasilSimpan = 'ok' | 'moved' | 'missing';

/** Kontrak server akun (tes memberi tiruan). */
export interface ServerAkun {
  daftar(email: string, sandi: string): Promise<SesiAkun | null>;
  kirimUlang(email: string): Promise<void>;
  verifikasi(email: string, kode: string, jenis: 'signup' | 'recovery'): Promise<SesiAkun>;
  masuk(email: string, sandi: string): Promise<SesiAkun>;
  perpanjang(refreshToken: string): Promise<SesiAkun>;
  /** True bila masuk lewat Google sudah dinyalakan di proyek. */
  googleAktif(): Promise<boolean>;
  /** Alamat halaman masuk Google; Google mengembalikan ID token ke `kembali`. */
  alamatGoogle(kembali: string, sidikNonce: string): string;
  /** Menukar ID token dari Google menjadi sesi. */
  tukarToken(idToken: string, nonce: string): Promise<SesiAkun>;
  lupa(email: string): Promise<void>;
  setSandi(sandi: string, token: string): Promise<void>;
  keluar(token: string): Promise<void>;
  muat(perangkat: string, ambilAlih: boolean, token: string): Promise<unknown>;
  simpan(perangkat: string, data: unknown, baru: boolean, token: string): Promise<HasilSimpan>;
  hapus(token: string): Promise<void>;
}

/** Kode `error_code` Supabase ke sebab yang dikenali aplikasi. */
const SEBAB: Record<string, GalatAkun> = {
  invalid_credentials: 'salah', email_not_confirmed: 'belumKonfirmasi', weak_password: 'lemah', same_password: 'samaSandi',
  otp_expired: 'kode', over_request_rate_limit: 'terlaluSering', over_email_send_rate_limit: 'terlaluSering',
  email_address_invalid: 'email', validation_failed: 'email', email_address_not_authorized: 'emailDitolak',
  user_already_exists: 'terdaftar', email_exists: 'terdaftar', signup_disabled: 'tutup', email_provider_disabled: 'tutup',
  refresh_token_not_found: 'sesiHabis', refresh_token_already_used: 'sesiHabis', session_not_found: 'sesiHabis',
  session_expired: 'sesiHabis', bad_jwt: 'sesiHabis', no_authorization: 'sesiHabis', user_not_found: 'sesiHabis', user_banned: 'sesiHabis',
};

/** Sebab dari balasan gagal. */
export function sebabGalat(status: number, isi: unknown): GalatAkun {
  const b = (typeof isi === 'object' && isi !== null ? isi : {}) as Record<string, unknown>;
  const kode = typeof b.error_code === 'string' ? b.error_code : '';
  if (Object.hasOwn(SEBAB, kode)) return SEBAB[kode]!;
  if (b.error === 'invalid_grant') return String(b.error_description ?? '').toLowerCase().includes('refresh token') ? 'sesiHabis' : 'salah';
  if (status === 401) return 'sesiHabis';
  if (status === 429) return 'terlaluSering';
  return 'server';
}

/** Sesi dari balasan token; null bila balasannya bukan sesi (perlu kode email). */
function sesiDari(isi: unknown, email: string, sekarang: number): SesiAkun | null {
  const b = (typeof isi === 'object' && isi !== null ? isi : {}) as Record<string, unknown>;
  const user = b.user as Record<string, unknown> | undefined;
  if (typeof b.access_token !== 'string' || typeof b.refresh_token !== 'string' || typeof user?.id !== 'string') return null;
  const expiresAt = typeof b.expires_at === 'number' ? b.expires_at * 1000 : sekarang + (typeof b.expires_in === 'number' ? b.expires_in : 3600) * 1000;
  return {
    accessToken: b.access_token, refreshToken: b.refresh_token, expiresAt, userId: user.id,
    email: (typeof user.email === 'string' && user.email ? user.email : email).toLowerCase(),
  };
}

/** Server Supabase. */
export class SupabaseServer implements ServerAkun {
  constructor(
    private readonly url: string,
    private readonly kunci: string,
    private readonly google: string,
    private readonly ambil: typeof fetch = (a, b) => fetch(a, b),
    private readonly sekarang: () => number = () => Date.now(),
  ) {}

  /** Satu permintaan; gagal jaringan menjadi 'offline', balasan gagal menjadi sebabnya. */
  private async kirim(jalur: string, isi: object = {}, opsi: { metode?: string; token?: string } = {}): Promise<unknown> {
    let jawab: Response;
    try {
      jawab = await this.ambil(`${this.url}/${jalur}`, {
        method: opsi.metode ?? 'POST',
        headers: {
          'Content-Type': 'application/json', apikey: this.kunci,
          ...(opsi.token ? { Authorization: `Bearer ${opsi.token}` } : {}),
        },
        ...(opsi.metode === 'GET' ? {} : { body: JSON.stringify(isi) }),
      });
    } catch {
      throw new AkunError('offline');
    }
    const teks = await jawab.text().catch(() => '');
    let data: unknown = null;
    try { data = teks ? JSON.parse(teks) : null; } catch { /* balasan bukan JSON */ }
    if (!jawab.ok) throw new AkunError(sebabGalat(jawab.status, data));
    return data;
  }

  private wajibSesi(isi: unknown, email: string): SesiAkun {
    const s = sesiDari(isi, email, this.sekarang());
    if (!s) throw new AkunError('server');
    return s;
  }

  async daftar(email: string, sandi: string): Promise<SesiAkun | null> {
    return sesiDari(await this.kirim('auth/v1/signup', { email, password: sandi }), email, this.sekarang());
  }

  async kirimUlang(email: string): Promise<void> { await this.kirim('auth/v1/resend', { type: 'signup', email }); }

  async verifikasi(email: string, kode: string, jenis: 'signup' | 'recovery'): Promise<SesiAkun> {
    return this.wajibSesi(await this.kirim('auth/v1/verify', { type: jenis, email, token: kode }), email);
  }

  async masuk(email: string, sandi: string): Promise<SesiAkun> {
    return this.wajibSesi(await this.kirim('auth/v1/token?grant_type=password', { email, password: sandi }), email);
  }

  async perpanjang(refreshToken: string): Promise<SesiAkun> {
    return this.wajibSesi(await this.kirim('auth/v1/token?grant_type=refresh_token', { refresh_token: refreshToken }), '');
  }

  async googleAktif(): Promise<boolean> {
    const isi = await this.kirim('auth/v1/settings', {}, { metode: 'GET' }) as { external?: { google?: unknown } } | null;
    return isi?.external?.google === true;
  }

  alamatGoogle(kembali: string, sidikNonce: string): string {
    // Langsung ke Google, bukan lewat Supabase, supaya yang tampil di sana alamat situs ini (bukan `*.supabase.co`).
    // `prompt=select_account`: di HP bersama, pengguna bisa memilih akun Google yang mana.
    const q = new URLSearchParams({
      client_id: this.google, redirect_uri: kembali, response_type: 'id_token', scope: 'openid email profile', nonce: sidikNonce, prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
  }

  async tukarToken(idToken: string, nonce: string): Promise<SesiAkun> {
    return this.wajibSesi(await this.kirim('auth/v1/token?grant_type=id_token', { provider: 'google', id_token: idToken, nonce }), '');
  }

  async lupa(email: string): Promise<void> { await this.kirim('auth/v1/recover', { email }); }

  async setSandi(sandi: string, token: string): Promise<void> { await this.kirim('auth/v1/user', { password: sandi }, { metode: 'PUT', token }); }

  async keluar(token: string): Promise<void> { await this.kirim('auth/v1/logout?scope=local', {}, { token }); }

  async muat(perangkat: string, ambilAlih: boolean, token: string): Promise<unknown> {
    return this.kirim('rest/v1/rpc/ambil_kemajuan', { perangkat, ambil_alih: ambilAlih }, { token });
  }

  async simpan(perangkat: string, data: unknown, baru: boolean, token: string): Promise<HasilSimpan> {
    const hasil = await this.kirim('rest/v1/rpc/simpan_kemajuan', { perangkat, data, baru }, { token });
    if (hasil === 'ok' || hasil === 'moved' || hasil === 'missing') return hasil;
    throw new AkunError('server');
  }

  async hapus(token: string): Promise<void> { await this.kirim('rest/v1/rpc/hapus_akun', {}, { token }); }
}
