# Cilukata Web

Versi web (PWA) dari aplikasi belajar Mandarin dan Inggris Cilukata. Dibuat terpisah dari aplikasi iOS supaya bisa dibuka di iPhone, iPad, Android, dan laptop tanpa akun toko aplikasi.

Status: fase 1 sedang dibangun. Kelompok A selesai (kerangka, salin dan periksa materi, pemuat materi, penyimpanan berversi); belum ada layar.

## Cara jalan
Butuh Node 20.19 atau lebih baru.

```
npm install        # pasang paket (sekali)
npm run dev        # server pengembangan
npm test           # semua tes
npm run check      # typecheck + tes + periksa materi
npm run salin-materi  # salin ulang materi dari repo iOS (hanya bila materi di iOS berubah)
npm run build      # hasil bangun ke folder dist/
```

## Dokumen
- [docs/00-ide.md](docs/00-ide.md) ide dan kesepakatan
- [docs/02-kebutuhan.md](docs/02-kebutuhan.md) kebutuhan
- [docs/03-rancangan.md](docs/03-rancangan.md) rancangan dan urutan tugas
- [docs/04-uji.md](docs/04-uji.md) hasil uji tiap tugas
- [docs/techdoc.md](docs/techdoc.md) struktur kode dan cara kerja
