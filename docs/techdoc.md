# Techdoc: Cilukata Web

Dokumen teknis untuk developer baru. Rancangan dan alasan ada di `03-rancangan.md`; di sini hanya apa yang sudah ada dan cara memakainya.

## Teknologi
TypeScript + Vite tanpa framework. Tes dengan vitest dan jsdom (jalan di Node, tanpa browser). PWA (`vite-plugin-pwa`) dipasang di tugas T17.
Catatan versi: Node di mesin ini 20.20, jadi dipakai vite 8, vitest 4, jsdom 27, TypeScript 5.9 (versi yang lebih baru meminta Node 22).

## Struktur folder
```
src/app/        titik masuk (main.ts); router dan session menyusul
src/models/     tipe materi dan pemuat materi
src/services/   aturan tanpa tampilan (penyimpanan, kemajuan, ...)
src/views/ ui/ styles/   layar, komponen, tema (menyusul)
public/data/    materi hasil salinan + ASAL.json
public/sounds/  efek suara wav
tests/          <nama>.test.ts dan tests/data/
tools/          skrip Node: salin-materi.mjs, periksa-materi.mjs
docs/           dokumen proyek
```

## Perintah
| Perintah | Fungsi |
|---|---|
| `npm run dev` | server pengembangan |
| `npm test` | semua tes vitest |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check:data` | periksa materi (`tools/periksa-materi.mjs`) |
| `npm run check` | typecheck + tes + periksa materi |
| `npm run build` | typecheck lalu bangun ke `dist/` |
| `npm run preview` | menjalankan hasil bangun |

## Aturan penulisan
Berkas `kebab-case.ts`, tipe `PascalCase`, fungsi `camelCase`. Semua kode dan tes memakai komentar Indonesia per fungsi. Kunci simpan `cilukata.<nama>.v<N>`.
