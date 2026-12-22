// Tambahan untuk panggung-anak.html saat membuat video "Video Call + menulis"; disuntikkan susun-anak.mjs sesudah
// halaman siap. Zona aman (piksel video): tanpa isi penting di 250 px atas, 340 px bawah, dan 140 px kanan, jadi
// x sampai 940 dan y 250..1580.
/* global $, KHUSUS, taruh, lapisSvg, konfeti, momo, gaya, muncul, tengah, f */
(() => {
  document.head.insertAdjacentHTML('beforeend', '<style>#judul { top: 262px !important; } #chip { font-size: 44px !important; }</style>');

  /** Gagang telepon putih di dalam bulatan berwarna. */
  const bulatan = (x, y, r, warna, sudut) => `<g transform="translate(${x} ${y}) scale(${r / 100})"><circle r="100" fill="${warna}" stroke="#2A1E5C" stroke-width="10"/>`
    + `<path transform="rotate(${sudut}) translate(-56 -56) scale(4.7)" fill="#fff" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1z"/></g>`;

  // Panggilan masuk dari Momo: lingkaran dering, Momo besar, tombol tolak dan jawab.
  KHUSUS.deringan = {
    bangun: () => '<div class="lapis" id="dering"></div><div class="pil penting" id="nama" style="font-size:66px;padding:8px 52px">Momo · モモ</div>',
    perbarui: (t, k) => {
      const goyang = Math.sin(k.T * 34) * 3.5 * Math.max(0, Math.sin(k.T * 5.2));
      const cincin = [0, 1, 2].map((i) => {
        const u = (k.T * 0.9 + i / 3) % 1;
        return `<circle cx="500" cy="862" r="${f(240 + 130 * u)}" fill="none" stroke="#fff" stroke-width="${f(22 * (1 - u))}" opacity="${f(1 - u)}"/>`;
      }).join('');
      $('dering').innerHTML = lapisSvg(cincin + '<circle cx="500" cy="862" r="245" fill="#2A1E5C"/><circle cx="500" cy="862" r="215" fill="#FFF9F0"/>'
        + `<g transform="rotate(${f(goyang)} 500 862)">${momo([{ suasana: 'senang', x: 500, y: 1040, lebar: 290 }], t, k.T)}</g>`
        + bulatan(300, 1335, 92, '#E5484D', 135) + bulatan(700, 1335, 92 + 14 * Math.abs(Math.sin(k.T * 6)), '#1FA65A', goyang * 5));
      tengah($('nama'), 1132);
      gaya($('nama'), 1);
    },
  };

  // Penutup: alamat besar dan ajakan; di bawahnya Momo serta aksara yang tadi ditulis.
  KHUSUS.akhirCW = {
    bangun: () => '<div class="lapis" id="hias"></div><div class="pil penting" id="besar" style="font-size:100px;line-height:1.18;padding:40px 52px;text-align:center;color:var(--ungu)">cilukata-web<br>.vercel.app</div>'
      + '<div class="baris" id="ajak" style="position:absolute;font-size:110px"><span class="kata penting putih">Tap the link!</span></div>',
    perbarui: (t, k) => {
      tengah($('besar'), 610);
      gaya($('besar'), muncul(t, 0, 0.4) * (1 + 0.018 * Math.sin(k.T * 4)), -1.5);
      tengah($('ajak'), 1000);
      gaya($('ajak'), muncul(t, 0.4) * (1 + 0.025 * Math.sin(k.T * 6)));
      const kartu = (x, huruf, warna, sudut) => `<g transform="translate(${x} ${f(1385 + Math.sin(k.T * 2.4 + x) * 14)}) rotate(${sudut})"><rect x="-90" y="-95" width="180" height="190" rx="36" fill="#fff" stroke="#2A1E5C" stroke-width="9"/>`
        + `<text y="44" class="asia" font-size="126" text-anchor="middle" fill="${warna}">${huruf}</text></g>`;
      $('hias').innerHTML = lapisSvg(konfeti(t - 0.3, 500, 800) + konfeti(t - 2.8, 500, 800) + kartu(185, '好', '#E5484D', -8) + kartu(815, 'あ', '#B82C7C', 8)
        + momo([{ suasana: 'senang', x: 500, y: 1550, lebar: 260, lambai: true, lompat: [1.6, 2.8] }], t, k.T));
    },
  };

  // Pemeriksaan zona aman diganti: diukur terhadap batas Story di atas. Tumpang tindih judul tetap cara lama.
  const tampil = (el) => el.getBoundingClientRect().width && getComputedStyle(el).visibility !== 'hidden';
  const nama = (el) => `${el.id || el.className} "${el.textContent.trim().slice(0, 30)}"`;
  const lama = window.periksa;
  window.periksa = () => {
    const salah = lama().filter((s) => !s.includes('keluar zona'));
    for (const el of document.querySelectorAll('.penting')) {
      if (!tampil(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.left < 40 || r.right > 940 || r.top < 250 || r.bottom > 1580) salah.push(`${nama(el)} keluar zona x ${Math.round(r.left)}..${Math.round(r.right)} y ${Math.round(r.top)}..${Math.round(r.bottom)}`);
    }
    return salah;
  };
})();
