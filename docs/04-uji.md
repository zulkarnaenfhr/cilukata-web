# Hasil uji: Cilukata Web

Tiap tugas mencatat perintah dan hasil aslinya.

## T1 Kerangka (K: -)
Perintah: `npm run check` lalu `npm run build`.
Hasil: typecheck bersih; vitest 1 berkas, 3 tes lulus; `check:data` penanda (belum ada materi); build sukses (`dist/index.html` dan satu berkas js).
Catatan: vitest 5 dan jsdom 31 meminta Node 22, sedangkan mesin ini Node 20.20, jadi dipakai vitest 4.1 dan jsdom 27.

## T2 Salin dan periksa materi (K3)
Perintah: `npm run salin-materi`, `npm run check:data`, `npm test`.
Hasil: 10 berkas disalin dari commit 4cfdb87 (bersih di sumber); `check:data`: zh 6 bagian, 74 unit, 634 pelajaran, 6.907 soal; en 6/50/423/4.215; semua baik. Tes 2 berkas, 24 lulus, 0 gagal.
Bukti tambahan: key dari kode JS dibandingkan dengan program Swift (CryptoKit, rumus salinan `contentKey`) untuk semua 11.122 soal: identik. Salinan nyata dibandingkan dengan sumber iOS setelah kolom key dibuang: sama persis. Uji sabotase: satu jenis soal diubah di `course_en.json`, 4 tes gagal seperti seharusnya (lalu dikembalikan).
Catatan: kartu info boleh punya `body` kosong bila ada `examples` (35 kartu di zh); 806 key zh kembar karena soal isi sama (mis. semua kartu info punya key sama), sama seperti di iOS.

## T3 Model dan pemuat materi (K2, K3)
Perintah: `npm test` (lalu `npm run check` di akhir kelompok).
Hasil: 4 berkas tes, 55 tes lulus, 0 gagal. Yang dicakup: muat Mandarin (6/74/634/6.907, key zh) dan Inggris (6/50/423/4.215, tingkat CEFR, key en); id pelajaran unik dan awalan `en-`; cache sekali ambil; berkas gagal tidak masuk cache; bentuk materi salah ditolak; ganti nama (Hanzi, pinyin, kata Andi utuh, pembicara dialog, tanda kutip dan `$` di nama) tanpa mengubah materi asli di cache dan tanpa mengubah key; saringan dijalankan sebelum ganti nama; contoh nama dari tes iOS.
Perbedaan sengaja dari iOS: ganti nama satu kali jalan, jadi "Andi Putra" tidak menjadi "Andi Putra Putra" di baris Hanzi (di iOS terjadi karena penggantian berurutan).
