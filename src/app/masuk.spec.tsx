// Tes aplikasi utuh: wajib masuk sebelum apa pun, lalu lanjut ke aplikasi.
import { cleanup, fireEvent, render, screen, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AkunError, type AkunPort } from '@base/entity/akun.model';
import { pakaiBahasaTampilan } from '@base/helper/message/tampilan.message';
import { sesiUji, tunggu } from '@base/helper/testing/sesi.testing';
import { AKUN_KOSONG } from '@base/entity/akun.model';
import { App } from './app.component';

afterEach(() => { cleanup(); pakaiBahasaTampilan('id'); });

/** Akun tiruan yang wajib; `masuk` berubah setelah berhasil. */
function akunTiruan(ubah: Partial<AkunPort> = {}) {
  const pendengar = new Set<() => void>();
  let sudah = false;
  const masukSandi = vi.fn(async (_e: string, sandi: string) => {
    if (sandi === 'salah-sandi') throw new AkunError('salah');
    sudah = true;
    for (const l of pendengar) l();
  });
  const akun: AkunPort = {
    ...AKUN_KOSONG, aktif: true,
    get masuk() { return sudah; },
    subscribe: (l) => { pendengar.add(l); return () => pendengar.delete(l); },
    masukSandi,
    daftar: vi.fn(async () => 'kode' as const),
    ...ubah,
  };
  return { akun, masukSandi };
}

const tulis = (label: string | RegExp, nilai: string): void => { fireEvent.change(screen.getByLabelText(label), { target: { value: nilai } }); };
const kirim = async (): Promise<void> => { await act(async () => { fireEvent.submit(document.querySelector('form')!); }); };

describe('wajib masuk', () => {
  it('tanpa masuk hanya layar masuk yang tampil, di alamat mana pun', () => {
    const { akun } = akunTiruan();
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    expect(screen.getByRole('heading', { name: 'Masuk dulu, yuk' })).toBeTruthy();
    expect(document.querySelector('nav')).toBeNull();
    expect(screen.queryByText('Mau belajar gimana?')).toBeNull();
  });

  it('menu Inggris menautkan bagian Inggris kebijakan privasi', () => {
    const { akun } = akunTiruan();
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    const tautan = (): string | null => document.querySelector('.masuk__privasi')!.getAttribute('href');
    expect(tautan()).toBe('./privasi.html');
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'English' })); });
    expect(tautan()).toBe('./privasi.html#english');
  });

  it('sandi salah menampilkan sebabnya; yang benar membuka aplikasi', async () => {
    const { akun, masukSandi } = akunTiruan();
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    tulis('Email', ' Ortu@Contoh.id ');
    tulis('Kata sandi (minimal 8)', 'salah-sandi');
    await kirim();
    expect(screen.getByText('Email atau kata sandi belum cocok.')).toBeTruthy();
    tulis('Kata sandi (minimal 8)', 'rahasia-benar');
    await kirim();
    expect(masukSandi).toHaveBeenLastCalledWith('ortu@contoh.id', 'rahasia-benar');
    expect(screen.getByText('Mau belajar gimana?')).toBeTruthy();
  });

  it('buat akun yang perlu konfirmasi pindah ke layar kode', async () => {
    const { akun } = akunTiruan();
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Belum punya akun? Buat akun' }));
    tulis('Email', 'ortu@contoh.id');
    tulis('Kata sandi (minimal 8)', 'rahasia-benar');
    await kirim();
    expect(screen.getByRole('heading', { name: 'Cek email' })).toBeTruthy();
    expect(screen.getByLabelText('Kode dari email')).toBeTruthy();
  });

  it('tombol Google memanggil masuk Google; bila belum dinyalakan, sebabnya tampil', async () => {
    const masukGoogle = vi.fn(async () => { throw new AkunError('googleMati'); });
    const { akun } = akunTiruan({ masukGoogle });
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Masuk dengan Google' })); });
    expect(masukGoogle).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Masuk dengan Google belum dinyalakan. Pakai email dulu.')).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
  });

  it('kegagalan saat kembali dari Google tampil di layar masuk', () => {
    const { akun } = akunTiruan({ galatAwal: 'googleGagal' });
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    expect(screen.getByText('Masuk dengan Google belum berhasil. Coba lagi.')).toBeTruthy();
  });

  it('sedang menyelesaikan masuk: layar masuk belum ditampilkan', () => {
    const { akun } = akunTiruan({ memuat: true });
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    expect(screen.queryByRole('heading', { name: 'Masuk dulu, yuk' })).toBeNull();
  });

  it('tanpa akun (bawaan) aplikasi langsung terbuka seperti biasa', () => {
    render(<App sesi={sesiUji({ pengunjungBaru: true })} />);
    expect(screen.getByText('Mau belajar gimana?')).toBeTruthy();
  });

  it('pengirim email belum dipasang: tidak bisa daftar atau lupa sandi, akun lama tetap bisa masuk', async () => {
    const { akun, masukSandi } = akunTiruan({ emailSiap: false });
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    expect(screen.getByRole('button', { name: 'Masuk dengan Google' })).toBeTruthy();
    expect(screen.queryByLabelText('Email')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Belum punya akun? Buat akun' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Sudah punya akun email?' }));
    expect(screen.queryByRole('button', { name: 'Lupa kata sandi?' })).toBeNull();
    tulis('Email', 'ortu@contoh.id');
    tulis('Kata sandi (minimal 8)', 'rahasia-benar');
    await kirim();
    expect(masukSandi).toHaveBeenCalledWith('ortu@contoh.id', 'rahasia-benar');
  });
});

describe('coba tanpa masuk', () => {
  afterEach(() => { window.location.hash = ''; vi.useRealTimers(); });

  it('tombol di layar masuk memulai telepon panda; menutupnya kembali ke layar masuk tanpa menyimpan apa pun', async () => {
    const { akun } = akunTiruan();
    const sesi = sesiUji({ akun: () => akun, pengunjungBaru: true });
    render(<App sesi={sesi} />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Coba telepon panda dulu' })); });
    await tunggu(50);
    expect(screen.getByText('Memanggil…')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Xiongxiong/ })).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Akhiri' })); });
    await tunggu(50);
    expect(screen.getByRole('heading', { name: 'Masuk dulu, yuk' })).toBeTruthy();
    expect(sesi.modes.hasChosen).toBe(false);
    expect(sesi.progress.xp).toBe(0);
  });

  it('sesudah menjawab, ringkasannya mengajak masuk', { timeout: 15000 }, async () => {
    const { akun } = akunTiruan();
    const sesi = sesiUji({ akun: () => akun, pengunjungBaru: true });
    window.location.hash = '#/coba';
    render(<App sesi={sesi} />);
    // Menunggu dering selesai: lamanya ikut waktu memuat materi, jadi ditunggu sampai kolom jawaban muncul.
    await waitFor(() => expect(document.querySelector('.telepon__kolom')).toBeTruthy(), { timeout: 8000 });
    await act(async () => { sesi.suara.selesaiBicara(); });
    expect(screen.queryByRole('button', { name: /mikrofon|bicara/i })).toBeNull();
    fireEvent.change(document.querySelector('.telepon__kolom')!, { target: { value: '你好' } });
    await act(async () => { fireEvent.submit(document.querySelector('.telepon__form')!); });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Akhiri' })); });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Masuk untuk lanjut' })); });
    await tunggu(50);
    expect(screen.getByRole('heading', { name: 'Masuk dulu, yuk' })).toBeTruthy();
    expect(sesi.progress.xp).toBe(0);
  });

  it('alamat lain tetap wajib masuk', () => {
    window.location.hash = '#/panggilan/panda/b1';
    const { akun } = akunTiruan();
    render(<App sesi={sesiUji({ akun: () => akun, pengunjungBaru: true })} />);
    expect(screen.getByRole('heading', { name: 'Masuk dulu, yuk' })).toBeTruthy();
  });
});
