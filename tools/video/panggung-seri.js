// Tambahan panggung untuk seri konten (disuntikkan sesudah panggung-callwrite.js dan panggung-v4.js): panggilan
// berdering dengan nama teman yang berbeda, dan penutup dengan ajakan yang bisa diganti.
/* global $, KHUSUS */
(() => {
  const { deringan, akhirV4 } = KHUSUS;
  KHUSUS.dering = { bangun: deringan.bangun, perbarui: (t, k) => { $('nama').textContent = k.opsi.nama; deringan.perbarui(t, k); } };
  KHUSUS.akhirSeri = { bangun: akhirV4.bangun, perbarui: (t, k) => { $('ajak').firstElementChild.textContent = k.opsi.ajak; akhirV4.perbarui(t, k); } };
  // Kata berhuruf Latin lebih panjang daripada dua aksara, jadi dikecilkan supaya muat di kartu.
  for (const nama of ['kuis', 'kuisJawab']) {
    const { bangun, perbarui } = KHUSUS[nama];
    KHUSUS[nama] = { bangun: (k) => bangun(k).replace(/font-size:(290|240)px/, (semua, px) => `font-size:${Math.min(Number(px), Math.round(1100 / Math.max(1, k.opsi.kata.length)))}px`), perbarui };
  }
})();
