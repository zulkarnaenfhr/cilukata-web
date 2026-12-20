# Hasil uji: Cilukata Web

Tiap tugas mencatat perintah dan hasil aslinya.

## T1 Kerangka (K: -)
Perintah: `npm run check` lalu `npm run build`.
Hasil: typecheck bersih; vitest 1 berkas, 3 tes lulus; `check:data` penanda (belum ada materi); build sukses (`dist/index.html` dan satu berkas js).
Catatan: vitest 5 dan jsdom 31 meminta Node 22, sedangkan mesin ini Node 20.20, jadi dipakai vitest 4.1 dan jsdom 27.
