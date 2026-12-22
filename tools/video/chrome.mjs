// Alat bersama untuk pembuat video: menjalankan Google Chrome terpasang tanpa tampilan (profil sementara)
// dan mengendalikannya lewat CDP. Tidak ada unduhan; Chrome yang sedang dipakai tidak disentuh.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Menunggu `ms` milidetik. */
export const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

/** Mengulang `fungsi` sampai hasilnya benar; galat bila waktu habis. */
export async function tunggu(nama, fungsi, batasMs = 20000) {
  const mulai = Date.now();
  for (;;) {
    let hasil;
    try { hasil = await fungsi(); } catch { hasil = false; }
    if (hasil) return hasil;
    if (Date.now() - mulai > batasMs) throw new Error(`Habis waktu menunggu: ${nama}`);
    await tidur(100);
  }
}

/** Menjalankan Chrome dan menyambung ke satu halaman. Panggil `tutup()` sesudah selesai. */
export async function bukaChrome({ lebar, tinggi, skala, hp = false }) {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'cilukata-video-profil-'));
  const proses = spawn(CHROME, ['--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files',
    `--user-data-dir=${profil}`, '--remote-debugging-port=0', 'about:blank'], { stdio: 'ignore' });
  // Port dipilih Chrome sendiri dan dibaca dari profilnya, supaya tidak pernah menyambung ke Chrome lain yang sedang jalan.
  const daftar = await tunggu('Chrome siap', async () => {
    const [port] = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n');
    const d = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    return d.some((t) => t.type === 'page') && d;
  });
  const ws = new WebSocket(daftar.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, gagal) => { ws.onopen = ok; ws.onerror = gagal; });
  let nomor = 0;
  const menunggu = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (!d.id || !menunggu.has(d.id)) return;
    const { ok, gagal } = menunggu.get(d.id);
    menunggu.delete(d.id);
    d.error ? gagal(new Error(d.error.message)) : ok(d.result);
  };
  const kirim = (method, params = {}) => new Promise((ok, gagal) => { const id = ++nomor; menunggu.set(id, { ok, gagal }); ws.send(JSON.stringify({ id, method, params })); });
  /** Menjalankan ekspresi JS di halaman dan mengembalikan nilainya. */
  const jalankan = async (ekspresi) => {
    const r = await kirim('Runtime.evaluate', { expression: ekspresi, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'galat di halaman');
    return r.result.value;
  };
  await kirim('Page.enable');
  await kirim('Emulation.setDeviceMetricsOverride', { width: lebar, height: tinggi, deviceScaleFactor: skala, mobile: hp });
  const tutup = async () => {
    ws.close();
    proses.kill();
    await tidur(500);
    fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  return { kirim, jalankan, tutup };
}
