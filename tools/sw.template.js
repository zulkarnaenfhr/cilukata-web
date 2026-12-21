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
