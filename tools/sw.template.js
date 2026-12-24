// Service worker Cilukata Web (kerangka). `tools/pwa-plugin.mjs` mengisi VERSI dan DAFTAR lalu menulis hasilnya ke
// `dist/sw.js` saat build. Tugasnya: menyimpan kerangka aplikasi, materi, dan efek suara waktu pertama dimuat
// supaya aplikasi bisa dibuka tanpa internet, dan menunggu izin pelajar sebelum berganti ke versi baru.
//
// Aturan:
// - Semua berkas di DAFTAR disimpan di cache bernama `cilukata-<VERSI>` saat `install`. Gagal satu berkas = pemasangan
//   gagal dan versi lama tetap dipakai (tidak pernah setengah terpasang).
// - Versi baru TIDAK langsung mengambil alih: ia menunggu pesan `LEWATI_TUNGGU` dari halaman (tombol "Perbarui sekarang"),
//   supaya pelajaran yang sedang jalan tidak berubah di tengah jalan. Pemasangan pertama langsung aktif.
// - Cache versi lama dibuang saat versi baru aktif.
// - Potongan kamus (`data/kamus/`, puluhan MB) TIDAK ikut DAFTAR. Potongan disimpan saat pertama dipakai di cache
//   terpisah `kamus-cilukata` (tidak dibuang saat aplikasi berganti versi). Alamatnya membawa `?v=<versi data>`;
//   daftar isinya (`indeks.json`) selalu dicoba dari jaringan dulu, dan potongan versi lain dibuang.
// - Kamus Jepang (`data/kamus_ja.json`) dan goresan aksara Jepang (`data/goresan_ja.json`) juga tidak ikut DAFTAR: jaringan
//   dulu, salinan disimpan di `kamus-cilukata` untuk saat putus.
// - Materi Jepang tingkat lanjut (`data/course_ja_*.json`) juga tidak ikut DAFTAR: disimpan saat pertama dipakai di cache
//   `materi-cilukata`, beralamat `?v=<versi isi>`. Versi baru menggantikan yang lama; saat putus versi lama tetap dipakai.
// - Rekaman suara (`suara/`, ratusan MB) juga tidak ikut DAFTAR: disimpan satu per satu saat pertama diputar.
// - Hanya permintaan GET ke alamat yang sama (same-origin) yang dilayani. Halaman (navigasi) selalu dijawab `index.html`
//   dari cache karena aplikasi satu halaman dengan alamat `#/rute`. Yang tidak ada di cache diambil dari jaringan.
const VERSI = '__VERSI__';
const DAFTAR = __DAFTAR__;
const AWAL_NAMA_CACHE = 'cilukata-';
const NAMA_CACHE = AWAL_NAMA_CACHE + VERSI;

/** Folder tempat sw.js berada; semua alamat di DAFTAR relatif terhadapnya (aplikasi boleh ditaruh di folder mana pun). */
const DASAR = new URL('./', self.location.href);
/** Alamat lengkap sebuah berkas di DAFTAR. */
const alamat = (jalur) => new URL(jalur, DASAR).href;
const ALAMAT_INDEKS = alamat('index.html');
/** Awalan alamat potongan kamus, daftar isinya, dan nama cache-nya. */
const FOLDER_KAMUS = alamat('data/kamus/');
const INDEKS_KAMUS = FOLDER_KAMUS + 'indeks.json';
const CACHE_KAMUS = 'kamus-cilukata';
const AWAL_MATERI = alamat('data/course_ja_');
const CACHE_MATERI = 'materi-cilukata';
// Bila rekaman yang sudah terbit direkam ulang dengan nama sama, naikkan angkanya supaya salinan lama tidak dipakai.
const CACHE_SUARA = 'suara-cilukata-1';
/** Kamus bahasa Jepang (sekitar 2,5 MB) dan goresan aksara Jepang (sekitar 2 MB): tidak ikut pra-simpan, tersimpan di cache kamus saat dipakai. */
const KAMUS_JEPANG = alamat('data/kamus_ja.json');
const GORESAN_JEPANG = alamat('data/goresan_ja.json');

/** Menyimpan salinan jawaban; ruang penuh tidak menggagalkan permintaannya. */
const simpan = (cache, permintaan, jawaban) => cache.put(permintaan, jawaban.clone()).catch(() => {});

/** Daftar isi kamus: jaringan dulu (supaya versi data terbaru ketahuan), salinan bila putus. */
async function daftarIsiKamus(permintaan) {
  const cache = await caches.open(CACHE_KAMUS);
  try {
    const jawaban = await fetch(permintaan);
    if (!jawaban.ok) return (await cache.match(permintaan, { ignoreVary: true })) || jawaban;
    const { versi } = await jawaban.clone().json();
    await simpan(cache, permintaan, jawaban);
    const lama = (await cache.keys()).filter((r) => r.url !== INDEKS_KAMUS && new URL(r.url).searchParams.get('v') !== versi);
    await Promise.all(lama.map((r) => cache.delete(r)));
    return jawaban;
  } catch {
    return (await cache.match(permintaan, { ignoreVary: true })) || Response.error();
  }
}

/** Potongan kamus: cache dulu (alamat lengkap dengan versinya), kalau belum ada diambil lalu disimpan. */
async function potonganKamus(permintaan) {
  const cache = await caches.open(CACHE_KAMUS);
  const cocok = await cache.match(permintaan, { ignoreVary: true });
  if (cocok) return cocok;
  try {
    const jawaban = await fetch(permintaan);
    if (jawaban.ok) await simpan(cache, permintaan, jawaban);
    return jawaban;
  } catch {
    return Response.error();
  }
}

/** Kamus dan goresan Jepang: jaringan dulu supaya data terbaru yang terambil; salinan disimpan dan dipakai bila putus atau galat server. */
async function jaringanDulu(permintaan) {
  const cache = await caches.open(CACHE_KAMUS);
  try {
    const jawaban = await fetch(permintaan);
    if (!jawaban.ok) return (await cache.match(permintaan, { ignoreVary: true })) || jawaban;
    await simpan(cache, permintaan, jawaban);
    return jawaban;
  } catch {
    return (await cache.match(permintaan, { ignoreVary: true })) || Response.error();
  }
}

/** Materi tingkat lanjut: cache dulu (alamat dengan versinya), kalau belum ada diambil, disimpan, dan versi lama dibuang. */
async function materiLanjutan(permintaan) {
  const cache = await caches.open(CACHE_MATERI);
  const cocok = await cache.match(permintaan, { ignoreVary: true });
  if (cocok) return cocok;
  const versiLain = () => cache.match(permintaan, { ignoreSearch: true, ignoreVary: true });
  try {
    const jawaban = await fetch(permintaan);
    if (!jawaban.ok) return (await versiLain()) || jawaban;
    const berkas = permintaan.url.split('?')[0];
    const lama = (await cache.keys()).filter((r) => r.url !== permintaan.url && r.url.split('?')[0] === berkas);
    // Yang lama baru dibuang sesudah yang baru tersimpan.
    await cache.put(permintaan, jawaban.clone()).then(() => Promise.all(lama.map((r) => cache.delete(r))), () => {});
    return jawaban;
  } catch {
    return (await versiLain()) || Response.error();
  }
}

/**
 * Rekaman suara: disimpan utuh saat pertama diputar supaya tetap terdengar tanpa internet. Safari memutar audio lewat
 * permintaan potongan (Range), jadi potongannya diiris sendiri dari salinan utuh.
 */
async function rekamanSuara(permintaan) {
  const cache = await caches.open(CACHE_SUARA);
  let utuh = await cache.match(permintaan.url, { ignoreVary: true });
  if (!utuh) {
    try {
      const jawaban = await fetch(new Request(permintaan.url));
      if (jawaban.status !== 200) return jawaban;
      await simpan(cache, permintaan.url, jawaban);
      utuh = jawaban;
    } catch {
      return Response.error();
    }
  }
  const potongan = /^bytes=(\d+)-(\d*)$/.exec(permintaan.headers?.get('range') ?? '');
  if (!potongan) return utuh;
  const isi = await utuh.arrayBuffer();
  const awal = Number(potongan[1]);
  const akhir = Math.min(potongan[2] ? Number(potongan[2]) : isi.byteLength - 1, isi.byteLength - 1);
  return new Response(isi.slice(awal, akhir + 1), {
    status: 206,
    headers: { 'Content-Type': 'audio/mp4', 'Content-Range': `bytes ${awal}-${akhir}/${isi.byteLength}`, 'Content-Length': String(akhir - awal + 1) },
  });
}

self.addEventListener('install', (peristiwa) => {
  peristiwa.waitUntil(
    caches.open(NAMA_CACHE).then((cache) =>
      // `cache: 'reload'` melewati cache HTTP browser supaya yang tersimpan benar-benar berkas versi ini.
      cache.addAll(DAFTAR.map((jalur) => new Request(alamat(jalur), { cache: 'reload' }))),
    ),
  );
});

self.addEventListener('activate', (peristiwa) => {
  peristiwa.waitUntil(
    caches.keys()
      .then((nama) => Promise.all(nama.filter((n) => n.startsWith(AWAL_NAMA_CACHE) && n !== NAMA_CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (peristiwa) => {
  if (peristiwa.data && peristiwa.data.type === 'LEWATI_TUNGGU') self.skipWaiting();
});

self.addEventListener('fetch', (peristiwa) => {
  const permintaan = peristiwa.request;
  if (permintaan.method !== 'GET') return;
  const url = new URL(permintaan.url);
  if (url.origin !== DASAR.origin) return;
  // Halaman cek mikrofon dan kebijakan privasi berdiri sendiri: jangan dijawab dengan kerangka aplikasi.
  if (url.href === alamat('cek-mikrofon.html') || url.href === alamat('privasi.html')) return;
  if (url.href.startsWith(alamat('suara/'))) {
    peristiwa.respondWith(rekamanSuara(permintaan));
    return;
  }
  if (url.href.startsWith(FOLDER_KAMUS)) {
    peristiwa.respondWith(url.href === INDEKS_KAMUS ? daftarIsiKamus(permintaan) : potonganKamus(permintaan));
    return;
  }
  if (url.href === KAMUS_JEPANG || url.href === GORESAN_JEPANG) {
    peristiwa.respondWith(jaringanDulu(permintaan));
    return;
  }
  if (url.href.startsWith(AWAL_MATERI)) {
    peristiwa.respondWith(materiLanjutan(permintaan));
    return;
  }
  peristiwa.respondWith(
    caches.open(NAMA_CACHE).then(async (cache) => {
      // Halaman: selalu kerangka aplikasi (alamat `#/rute` ditangani aplikasi sendiri).
      const cocok = permintaan.mode === 'navigate'
        ? await cache.match(ALAMAT_INDEKS, { ignoreVary: true })
        : await cache.match(permintaan, { ignoreSearch: true, ignoreVary: true });
      if (cocok) return cocok;
      // Tidak ada di cache: coba jaringan; bila putus, jawab galat jaringan biasa.
      try { return await fetch(permintaan); } catch { return Response.error(); }
    }),
  );
});
