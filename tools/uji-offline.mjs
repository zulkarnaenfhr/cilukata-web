// Uji PWA di Chrome sungguhan (tanpa tampilan): memakai hasil `npm run build` di dist/, menjalankannya lewat server kecil,
// lalu memeriksa: (1) service worker terpasang dan semua berkas tersimpan, (2) setelah server DIMATIKAN aplikasi tetap
// terbuka dan menampilkan peta, Profil, dan Video Call dari cache, (3) versi baru (sw.js berbeda) memunculkan kartu "Versi baru tersedia",
// dan "Perbarui sekarang" mengganti versi serta membuang cache lama. Kamus: potongan tidak ikut pra-simpan,
// yang pernah dibuka bisa dipakai lagi tanpa server, dan tetap tersimpan sesudah aplikasi berganti versi.
// Materi Jepang tingkat lanjut (N4) diperiksa dengan cara yang sama.
// Hanya memakai Chrome yang sudah terpasang dan Node; tidak ada unduhan. Chrome dijalankan dengan profil sementara,
// jadi Chrome yang sedang dipakai tidak disentuh.
//
// Pemakaian:  npm run build && npm run uji:offline   (setara: node --experimental-websocket tools/uji-offline.mjs [--chrome <jalur>])
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const folderProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(folderProyek, 'dist');
const CHROME_BAWAAN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };

/** Menunggu `ms` milidetik. */
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

/** Mengulang `fungsi` sampai hasilnya benar atau waktu habis; galat bila habis. */
async function tunggu(nama, fungsi, batasMs = 20000) {
  const mulai = Date.now();
  for (;;) {
    let hasil;
    try { hasil = await fungsi(); } catch { hasil = false; }
    if (hasil) return hasil;
    if (Date.now() - mulai > batasMs) throw new Error(`Habis waktu menunggu: ${nama}`);
    await tidur(150);
  }
}

/** Server statis kecil untuk dist/. `timpa` mengganti isi alamat tertentu (untuk meniru versi baru). */
function mulaiServer(port, timpa) {
  const server = http.createServer((req, res) => {
    const alamat = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const jalur = alamat === '/' ? '/index.html' : alamat;
    const isi = timpa.has(jalur) ? Buffer.from(timpa.get(jalur)) : (() => { try { return fs.readFileSync(path.join(DIST, jalur)); } catch { return null; } })();
    if (!isi) { res.writeHead(404); res.end('tidak ada'); return; }
    // Seperti server nyata: sw.js tidak boleh disimpan cache HTTP.
    res.writeHead(200, { 'content-type': JENIS[path.extname(jalur)] ?? 'application/octet-stream', 'cache-control': jalur === '/sw.js' ? 'no-cache' : 'max-age=3600' });
    res.end(isi);
  });
  return new Promise((selesai) => server.listen(port, '127.0.0.1', () => selesai(server)));
}

/** Klien CDP sederhana ke satu halaman Chrome. */
async function bukaHalaman(portDebug) {
  const daftar = await tunggu('Chrome siap', async () => (await fetch(`http://127.0.0.1:${portDebug}/json/list`)).json().then((d) => (d.length ? d : false)));
  const sasaran = daftar.find((t) => t.type === 'page');
  const ws = new WebSocket(sasaran.webSocketDebuggerUrl);
  await new Promise((ok, gagal) => { ws.onopen = ok; ws.onerror = gagal; });
  let nomor = 0;
  const menunggu = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && menunggu.has(d.id)) { const { ok, gagal } = menunggu.get(d.id); menunggu.delete(d.id); d.error ? gagal(new Error(d.error.message)) : ok(d.result); }
  };
  const kirim = (method, params = {}) => new Promise((ok, gagal) => { const id = ++nomor; menunggu.set(id, { ok, gagal }); ws.send(JSON.stringify({ id, method, params })); });
  /** Menjalankan ekspresi JS di halaman dan mengembalikan nilainya. */
  const jalankan = async (ekspresi) => {
    const r = await kirim('Runtime.evaluate', { expression: ekspresi, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'galat di halaman');
    return r.result.value;
  };
  await kirim('Page.enable');
  return { kirim, jalankan, tutup: () => ws.close() };
}

/** Titik masuk. */
async function utama() {
  const i = process.argv.indexOf('--chrome');
  const chrome = i >= 0 ? process.argv[i + 1] : CHROME_BAWAAN;
  if (!fs.existsSync(chrome)) throw new Error(`Chrome tidak ditemukan di ${chrome}. Beri jalurnya dengan --chrome.`);
  if (!fs.existsSync(path.join(DIST, 'sw.js'))) throw new Error('dist/sw.js belum ada: jalankan `npm run build` dulu.');
  const portApp = 4500 + Math.floor(Math.random() * 400);
  const portDebug = 9300 + Math.floor(Math.random() * 400);
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'cilukata-uji-'));
  const timpa = new Map();
  let server = await mulaiServer(portApp, timpa);
  const proses = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profil}`, `--remote-debugging-port=${portDebug}`, '--window-size=1000,800', 'about:blank'], { stdio: 'ignore' });
  const hasil = [];
  const periksa = (nama, benar, rincian = '') => { hasil.push([nama, benar]); console.log(`${benar ? 'LULUS' : 'GAGAL'}  ${nama}${rincian ? ` (${rincian})` : ''}`); };
  let halaman;
  try {
    halaman = await bukaHalaman(portDebug);
    const { kirim, jalankan } = halaman;
    const alamat = `http://localhost:${portApp}/`;
    const buka = async (url) => { await kirim('Page.navigate', { url }); await tunggu('halaman dimuat', () => jalankan('document.readyState === "complete"')); };

    // Server akun sengaja diblokir: uji ini tidak boleh menyentuh jaringan luar.
    await kirim('Network.enable');
    await kirim('Network.setBlockedURLs', { urls: ['*supabase.co*'] });

    // 0. Bila hasil bangun ini mewajibkan akun: tanpa masuk hanya layar masuk yang tampil, lalu dipasang sesi tiruan.
    await buka(alamat);
    const wajibMasuk = await tunggu('layar awal', () => jalankan('document.querySelector(".masuk") ? "ya" : document.querySelector("h1") ? "tidak" : false')) === 'ya';
    periksa('bawaan: tampilan berbahasa Indonesia', await jalankan('document.documentElement.lang === "id" && /^(Masuk dulu|Mau belajar gimana\\?)/.test(document.querySelector("h1").textContent)'));
    // Sisa uji memeriksa teks Indonesia; pilihan disimpan supaya tidak bergantung pada bawaan.
    await jalankan(`localStorage.setItem('cilukata.tampilan.v1', ${JSON.stringify(JSON.stringify({ v: 1, data: { bahasa: 'id' } }))})`);
    if (wajibMasuk) {
      periksa('belum masuk: layar masuk tampil, aplikasi tertutup', await jalankan('!document.querySelector("[data-pelajaran]")'));
      // Sesi tiruan yang belum kedaluwarsa, seperti pengguna yang sudah pernah masuk di perangkat ini.
      const sesiTiruan = { sesi: { accessToken: 'uji', refreshToken: 'uji', userId: 'uji', expiresAt: 4102444800000, email: 'uji@contoh.id' }, perangkat: '00000000-0000-4000-8000-000000000000', pemilik: null, jejak: null };
      await jalankan(`localStorage.setItem('cilukata.akun.v1', ${JSON.stringify(JSON.stringify({ v: 1, data: sesiTiruan }))})`);
    }

    // 1. Kunjungan pertama: service worker terpasang dan semua berkas tersimpan.
    await kirim('Page.reload');
    await tidur(500);
    await tunggu('halaman dimuat', () => jalankan('document.readyState === "complete"'));
    periksa('pemakaian pertama: layar "Mau belajar gimana?" tampil', await tunggu('pilih mode', () => jalankan('document.querySelector("h1")?.textContent === "Mau belajar gimana?"')));
    await jalankan('[...document.querySelectorAll("button")].find(b => b.textContent.startsWith("Tanpa mikrofon")).click()');
    await tunggu('peta tampil', () => jalankan('!!document.querySelector("[data-pelajaran]")'));
    await jalankan('navigator.serviceWorker.ready.then(() => true)');
    const daftarSw = fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8');
    const berkas = JSON.parse(daftarSw.match(/const DAFTAR = (\[[\s\S]*?\]);/)[1]);
    const versi = daftarSw.match(/const VERSI = '([^']+)'/)[1];
    const tersimpan = await tunggu('cache terisi', () => jalankan(`caches.open('cilukata-${versi}').then(c => c.keys()).then(k => k.length === ${berkas.length} ? k.length : 0)`));
    periksa('service worker aktif dan semua berkas tersimpan di cache', tersimpan === berkas.length, `${tersimpan} berkas, versi ${versi}`);
    periksa('manifest terbaca browser', await jalankan('fetch(document.querySelector("link[rel=manifest]").href).then(r => r.json()).then(m => m.name === "Cilukata")'));

    // Kamus: tidak ikut pra-simpan; dibuka sekali selagi online.
    periksa('potongan kamus tidak ikut pra-simpan', !berkas.some((b) => b.startsWith('data/kamus/')));
    const hurufTampil = 'document.querySelectorAll(".goresan").length >= 6 && !!document.querySelector(".baris-kata")';
    await jalankan('location.hash = "#/kamus/huruf/%E5%A5%BD"');
    await tunggu('detail aksara', () => jalankan(hurufTampil), 30000);
    periksa('kamus: detail aksara dan goresan tampil, potongannya tersimpan saat dipakai', await jalankan('caches.open("kamus-cilukata").then(c => c.keys()).then(k => k.some(r => r.url.includes("/huruf/")))'));
    await jalankan('location.hash = "#/peta"');

    // Materi Jepang tingkat lanjut: tidak ikut pra-simpan; diambil dan disimpan saat bahasa Jepang dibuka.
    periksa('materi Jepang N4 tidak ikut pra-simpan', !berkas.some((b) => b.startsWith('data/course_ja_')));
    const pilihBahasa = (nama) => jalankan(`[...document.querySelectorAll(".bahasa button")].find(b => b.textContent === "${nama}").click()`);
    const adaN4 = '!!document.querySelector("[data-pelajaran=ja-b39l1]")';
    await tunggu('peta sebelum ganti bahasa', () => jalankan('!!document.querySelector(".bahasa button")'));
    await pilihBahasa('Jepang');
    await tunggu('peta jepang dengan N4', () => jalankan(adaN4));
    periksa('materi Jepang N4 tersimpan saat dipakai', await tunggu('cache materi', () => jalankan('caches.open("materi-cilukata").then(c => c.keys()).then(k => k.some(r => r.url.includes("course_ja_n4.json?v=")))')));
    await pilihBahasa('Mandarin');
    await tunggu('peta mandarin', () => jalankan('!!document.querySelector("[data-pelajaran]:not([data-pelajaran^=ja-])")'));

    // 2. Server dimatikan: aplikasi tetap terbuka dari cache (peta dan Profil).
    await new Promise((ok) => server.close(ok));
    server.closeAllConnections?.();
    await buka(alamat);
    await tunggu('peta offline tampil', () => jalankan('document.querySelectorAll("[data-pelajaran]").length > 100'));
    periksa('offline: peta belajar tampil dengan ratusan pelajaran (materi dari cache)', true);
    await jalankan('location.hash = "#/profil"');
    await tunggu('profil offline tampil', () => jalankan('document.title.startsWith("Profil")'));
    periksa('offline: Profil terbuka dan menyatakan siap dipakai tanpa internet', await tunggu('status offline', () => jalankan('document.body.textContent.includes("Sudah bisa dipakai tanpa internet: kerangka")')));
    // Video Call: data tokoh dan cerita ikut pra-simpan, jadi panggilan bisa dimulai tanpa pernah dibuka saat online.
    await jalankan('location.hash = "#/panggilan"');
    periksa('offline: tab Video Call menampilkan teman bicara dan topik', await tunggu('hub', () => jalankan('document.querySelectorAll(".kartu-tokoh").length === 4 && document.querySelectorAll(".baris-topik").length > 5')));
    await jalankan('location.hash = "#/panggilan/lina/b1"');
    periksa('offline: panggilan tersambung dan kalimat tokoh tampil', await tunggu('telepon', () => jalankan('!!document.querySelector(".telepon__hz")?.textContent'), 30000));
    // Ponsel dimiringkan (740x360): dering muat tanpa gulir, kalimat tokoh terbaca utuh, dan tombol jawab tampil.
    await kirim('Emulation.setDeviceMetricsOverride', { width: 740, height: 360, deviceScaleFactor: 1, mobile: true });
    await jalankan('location.hash = "#/panggilan"');
    await tunggu('hub lagi', () => jalankan('!!document.querySelector(".baris-topik")'));
    await jalankan('location.hash = "#/panggilan/lina/b1"');
    await tunggu('dering', () => jalankan('!!document.querySelector(".telepon__dering")'));
    const dering = await jalankan('(() => { const d = document.querySelector(".telepon__dering"); return { bawah: Math.round(d.querySelector(".btn").getBoundingClientRect().bottom), gulir: d.parentElement.scrollHeight - d.parentElement.clientHeight }; })()');
    periksa('ponsel miring: layar berdering muat tanpa gulir', dering.bawah <= 360 && dering.gulir <= 0, `bawah tombol ${dering.bawah}px, lebih ${dering.gulir}px`);
    await tunggu('telepon miring', () => jalankan('!!document.querySelector(".telepon__hz")?.textContent'), 30000);
    const miring = await jalankan(`(() => {
      const isi = document.querySelector(".pel__isi").getBoundingClientRect();
      const teks = [...document.querySelectorAll(".telepon__kartu p")].at(-1).getBoundingClientRect();
      const kendali = document.querySelector(".telepon__kendali").getBoundingClientRect();
      return { isi: Math.round(isi.height), teks: Math.round(teks.bottom), batas: Math.round(isi.bottom), kendali: Math.round(kendali.bottom) };
    })()`);
    periksa('ponsel miring: kalimat, pinyin, arti, dan tugas terbaca tanpa gulir', miring.isi >= 220 && miring.teks <= miring.batas, `tinggi isi ${miring.isi}px, teks sampai ${miring.teks} dari ${miring.batas}`);
    periksa('ponsel miring: tombol jawab tampil', miring.kendali <= 360, `sampai ${miring.kendali}px`);
    await kirim('Emulation.clearDeviceMetricsOverride');
    periksa('offline: efek suara tersedia', await jalankan('fetch("./sounds/correct.wav").then(r => r.ok)'));
    await jalankan('location.hash = "#/peta"');
    await tunggu('peta lagi', () => jalankan('!!document.querySelector("[data-pelajaran]")'));
    const idPertama = await jalankan('document.querySelector("[data-pelajaran]").dataset.pelajaran');
    await jalankan(`location.hash = "#/pelajaran/${idPertama}"`);
    periksa('offline: halaman pelajaran terbuka', await tunggu('pelajaran', () => jalankan('!!document.querySelector(".soal, .pelajaran, [data-fokus]") || document.querySelector("main")?.className.includes("pelajaran")')));
    await jalankan('history.back()');
    periksa('"kembali" di tengah pelajaran bertanya dulu', await tunggu('kotak tanya', () => jalankan('!!document.querySelector("[role=alertdialog]") && location.hash.startsWith("#/pelajaran/")')));
    await jalankan('[...document.querySelectorAll("[role=alertdialog] button")].find(b => b.textContent === "Keluar").click()');
    periksa('sesudah "Keluar" kembali ke peta', await tunggu('peta sesudah keluar', () => jalankan('location.hash === "#/peta" && !!document.querySelector("[data-pelajaran]")')));

    // Bahasa Jepang: materinya ikut pra-simpan, jadi bisa dipilih dan dimainkan walau belum pernah dibuka saat online.
    await jalankan('[...document.querySelectorAll(".bahasa button")].find(b => b.textContent === "Jepang").click()');
    periksa('offline: peta bahasa Jepang tampil', await tunggu('peta jepang', () => jalankan('document.querySelector("[data-pelajaran]")?.dataset.pelajaran.startsWith("ja-")')));
    periksa('offline: unit N4 yang pernah dimuat tetap ada di peta', await tunggu('N4 offline', () => jalankan(adaN4)));
    await jalankan('location.hash = "#/pelajaran/ja-b1l1"');
    periksa('offline: pelajaran hiragana pertama terbuka', await tunggu('pelajaran jepang', () => jalankan('document.body.textContent.includes("Huruf baru")')));
    await jalankan('history.back()');
    await tunggu('tanya keluar', () => jalankan('!!document.querySelector("[role=alertdialog]")'));
    await jalankan('[...document.querySelectorAll("[role=alertdialog] button")].find(b => b.textContent === "Keluar").click()');
    await tunggu('peta jepang lagi', () => jalankan('location.hash === "#/peta" && !!document.querySelector("[data-pelajaran]")'));

    await jalankan('location.hash = "#/kamus/huruf/%E5%A5%BD"');
    periksa('offline: aksara yang pernah dibuka tetap tampil (dimuat ulang dari cache)', await tunggu('detail offline', async () => {
      await kirim('Page.reload');
      await tunggu('muat ulang', () => jalankan('document.readyState === "complete"'));
      return tunggu('detail', () => jalankan(hurufTampil), 8000);
    }, 20000));

    // 3. Versi baru: sw.js berbeda muncul di server, halaman memeriksa, kartu muncul, Perbarui sekarang menggantinya.
    timpa.set('/sw.js', daftarSw.replace(`const VERSI = '${versi}'`, "const VERSI = 'versi-uji-baru'"));
    server = await mulaiServer(portApp, timpa);
    await jalankan('location.hash = "#/peta"');
    await tunggu('peta', () => jalankan('!!document.querySelector("[data-pelajaran]")'));
    await jalankan('navigator.serviceWorker.getRegistration().then(r => r.update()).then(() => true)');
    periksa('versi baru terdeteksi: kartu "Versi baru tersedia" tampil', await tunggu('kartu pembaruan', () => jalankan('!![...document.querySelectorAll("section")].find(s => s.getAttribute("aria-label") === "Versi baru tersedia")')));
    const masihLama = await jalankan('caches.keys().then(k => k.sort().join(","))');
    periksa('sebelum diperbarui versi lama masih dipakai (cache lama dan baru ada berdampingan)', masihLama.includes(`cilukata-${versi}`) && masihLama.includes('cilukata-versi-uji-baru'), masihLama);
    await jalankan('[...document.querySelectorAll("button")].find(b => b.textContent === "Perbarui sekarang").click()');
    const sesudah = await tunggu('cache lama dibuang', () => jalankan('caches.keys().then(k => k.filter(n => n.startsWith("cilukata-")).length === 1 ? k.find(n => n.startsWith("cilukata-")) : false)'));
    periksa('sesudah Perbarui sekarang: hanya cache versi baru tersisa', sesudah === 'cilukata-versi-uji-baru', sesudah);
    await tunggu('halaman dimuat ulang dan peta tampil', () => jalankan('!!document.querySelector("[data-pelajaran]") && !document.body.textContent.includes("Versi baru tersedia")'));
    periksa('halaman dimuat ulang dan kartu pembaruan hilang', true);
    periksa('materi N4 yang tersimpan tidak ikut terbuang saat versi aplikasi berganti', await jalankan('caches.keys().then(k => k.includes("materi-cilukata"))'));
    periksa('kamus yang tersimpan tidak ikut terbuang saat versi aplikasi berganti', await jalankan('caches.keys().then(k => k.includes("kamus-cilukata"))'));
  } finally {
    halaman?.tutup();
    proses.kill();
    server.closeAllConnections?.();
    server.close();
    await tidur(300);
    fs.rmSync(profil, { recursive: true, force: true });
  }
  const gagal = hasil.filter(([, ok]) => !ok);
  console.log(`\n${hasil.length - gagal.length}/${hasil.length} pemeriksaan lulus`);
  process.exit(gagal.length ? 1 : 0);
}

utama().catch((galat) => { console.error(`GAGAL: ${galat.message}`); process.exit(1); });
