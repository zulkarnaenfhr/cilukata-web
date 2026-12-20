// Tes tata letak dan kerangka (T10, K9): aturan CSS yang menjaga layar 360 px sampai lebar,
// serta pemasangan aplikasi (router + sesi + materi nyata) di jsdom.
import { tunggu, sesiUji } from '@base/helper/testing/sesi.testing';
import { cssSemua } from '@base/helper/testing/css.testing';
import { act, cleanup, render } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './app.component';

const css = cssSemua();
const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');

describe('aturan tata letak (CSS)', () => {
  it('halaman mengatur viewport untuk layar kecil dan notch', () => {
    expect(html).toContain('width=device-width');
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('lang="id"');
  });

  it('teks panjang turun baris (tidak terpotong) dan elemen dihitung termasuk garis tepi', () => {
    expect(css).toMatch(/overflow-wrap:\s*anywhere/);
    expect(css).toMatch(/box-sizing:\s*border-box/);
  });

  it('isi dibatasi 700 px di tengah, dan ada tata letak dua kolom di layar lebar (900 px)', () => {
    expect(css).toMatch(/\.layar\s*\{[^}]*max-width:\s*700px/);
    expect(css).toMatch(/@media \(min-width: 900px\)/);
    expect(css).toMatch(/\.peta__kolom\s*\{[^}]*width:\s*460px/);
  });

  it('tombol dan sasaran ketuk minimal 44 px', () => {
    expect(css).toMatch(/\.btn\s*\{[^}]*min-height:\s*52px/);
    expect(css).toMatch(/\.pel__tutup\s*\{[^}]*width:\s*44px;\s*height:\s*44px/);
    expect(css).toMatch(/\.alih\s*\{[^}]*min-height:\s*44px/);
  });

  it('fokus papan tombol terlihat dan gerakan dikurangi bila diminta', () => {
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*3px/);
    expect(css).toContain('prefers-reduced-motion: reduce');
  });
});

describe('pemasangan aplikasi', () => {
  afterEach(async () => { cleanup(); window.location.hash = ''; await tunggu(5); });

  it('alamat kosong membuka peta setelah materi dimuat', async () => {
    let hasil!: ReturnType<typeof render>;
    await act(async () => { hasil = render(<App sesi={sesiUji()} win={window} />); });
    await tunggu(20);
    expect(hasil.container.querySelector('h1')).not.toBeNull();
    expect(window.location.hash).toBe('#/peta');
  });
});
