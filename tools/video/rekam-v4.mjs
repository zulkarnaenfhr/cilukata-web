// Rekaman tambahan untuk video versi 4: layar masuk (tanpa sesi) dan tombol pasang di layar awal, di HP.
// Digabung dengan klip rekam-anak.mjs dan rekam-callwrite.mjs oleh buat-v4.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { bukaChrome, tidur, tunggu } from './chrome.mjs';
import { sesiUji } from './sesi-uji.mjs';
import { SITUS, buatPerekam, tombol } from './rekam.mjs';
import { TAMPILAN } from './rekam-anak.mjs';

const HP = { lebar: 390, tinggi: 844, skala: 3, hp: true };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

export async function rekamV4(folder) {
  fs.mkdirSync(folder, { recursive: true });
  const chrome = await bukaChrome(HP);
  const hasil = {};
  try {
    await sesiUji(chrome, { masuk: false });
    await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: TAMPILAN });
    await chrome.kirim('Emulation.setUserAgentOverride', { userAgent: UA_IPHONE });
    // Chrome tanpa tampilan menawarkan pasang langsung; iPhone tidak, jadi tawaran itu ditahan supaya langkah iPhone tampil.
    await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('beforeinstallprompt', (e) => e.stopImmediatePropagation(), true)` });
    await chrome.kirim('Page.navigate', { url: SITUS });
    await tunggu('layar masuk', () => chrome.jalankan(`document.querySelector('h1')?.textContent === 'Sign in first'`), 40000);
    await chrome.jalankan(`document.head.insertAdjacentHTML('beforeend', '<style>*:focus, *:focus-visible { outline: none !important; }</style>')`);
    await tidur(800);
    const p = buatPerekam(chrome, folder, { jedaKetuk: 1.1 });
    hasil.masuk = await p.rekam('masuk', async () => {
      p.tanda('awal');
      await p.diam(1.5);
      p.tanda('google');
      await p.sorot(tombol('Sign in with Google'), 2.5);
      p.tanda('akhir');
    });
    hasil.pasangTombol = await p.rekam('pasangTombol', async () => {
      await p.lompati(async () => {
        await p.jalankan(`(${tombol('Save to Home Screen')}).scrollIntoView({ block: 'center' })`);
        await tidur(600);
      });
      p.tanda('tombol');
      await p.diam(0.6);
      await p.ketuk(tombol('Save to Home Screen'));
      await p.lompati(async () => {
        await p.jalankan(`document.querySelector('.ajak-pasang').scrollIntoView({ block: 'center' })`);
        await tidur(500);
      });
      p.tanda('langkah');
      await p.diam(3);
      p.tanda('akhir');
    });
  } finally {
    await chrome.tutup();
  }
  fs.writeFileSync(path.join(folder, 'klip-v4.json'), JSON.stringify(hasil));
}
