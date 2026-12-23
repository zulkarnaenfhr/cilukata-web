// Tambahan panggung untuk promosi versi 4 (disuntikkan sesudah panggung-callwrite.js): tebak kata pembuka, kartu
// penutup, dan subtitle yang menyala per kata (opsi.sub, waktunya detik sebenarnya sejak adegan mulai).
/* global $, KHUSUS, taruh, lapisSvg, konfeti, momo, gaya, muncul, tengah, letakkan, tampilkan, maju, letup, f */
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    #sub { position: absolute; left: 60px; width: 880px; top: 1462px; display: flex; justify-content: center; gap: 16px; white-space: nowrap; font-size: 66px; font-weight: 900; line-height: 1.2; }
    #sub span { color: #fff; -webkit-text-stroke: 14px #2A1E5C; paint-order: stroke fill; display: inline-block; }
    #sub span.kini { color: #FFD84D; transform: translateY(-6px) scale(1.08); }
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="sub" class="penting"></div>');

  KHUSUS.kuis = {
    bangun: (k) => `<div class="kartu penting" id="kk" style="width:720px;height:580px"><span class="asia" style="font-size:290px">${k.opsi.kata}</span></div>`
      + `<div class="pil penting" id="kl" style="font-size:52px;padding:6px 44px;background:var(--kuning)">${k.opsi.bahasa}</div>`
      + '<div class="pil penting" id="kh" style="width:180px;height:180px;border-radius:50%;background:var(--kuning);text-align:center;line-height:166px;font-size:110px"></div>',
    perbarui: (t, k) => {
      letakkan($('kk'), 140, 650);
      gaya($('kk'), 1 + 0.02 * Math.sin(k.T * 5), Math.sin(k.T * 2.3) * 1.8);
      tengah($('kl'), 605);
      gaya($('kl'), 1);
      const ke = Math.floor((t - 1) / 0.75);
      tampilkan($('kh'), ke >= 0);
      if (ke < 0) return;
      $('kh').textContent = Math.max(1, 3 - ke);
      tengah($('kh'), 1262);
      gaya($('kh'), 0.7 + 0.3 * letup(maju(t, 1 + ke * 0.75, 0.3)));
    },
  };
  KHUSUS.kuisJawab = {
    bangun: (k) => `<div class="kartu penting" id="kk" style="width:720px;height:620px;gap:14px"><span class="asia" style="font-size:240px">${k.opsi.kata}</span>`
      + `<span style="font-size:88px;font-weight:900;color:var(--ungu)">${k.opsi.baca}</span><span style="font-size:96px;font-weight:900;background:var(--kuning);border:6px solid var(--teks);border-radius:70px;padding:0 48px">${k.opsi.arti}</span></div>`
      + '<div class="lapis" id="hias"></div>',
    perbarui: (t, k) => {
      letakkan($('kk'), 140, 580);
      gaya($('kk'), 0.75 + 0.25 * letup(maju(t, 0, 0.35)));
      $('hias').innerHTML = lapisSvg(konfeti(t - 0.1, 500, 800) + konfeti(t - 1.8, 500, 800));
    },
  };
  KHUSUS.akhirV4 = {
    bangun: () => '<div class="lapis" id="hias"></div><div class="pil penting" id="besar" style="font-size:96px;line-height:1.18;padding:36px 52px;text-align:center;color:var(--ungu)">cilukata-web<br>.vercel.app</div>'
      + '<div class="baris" id="ajak" style="position:absolute;font-size:104px"><span class="kata penting putih">Tap the link!</span></div>'
      + '<div class="pil penting" id="buka" style="font-size:48px;padding:12px 40px">Open it in Safari or Chrome</div>',
    perbarui: (t, k) => {
      tengah($('besar'), 580);
      gaya($('besar'), muncul(t, 0, 0.4) * (1 + 0.018 * Math.sin(k.T * 4)), -1.5);
      tengah($('ajak'), 920);
      gaya($('ajak'), muncul(t, 0.4) * (1 + 0.03 * Math.sin(k.T * 6)));
      tengah($('buka'), 1075);
      gaya($('buka'), muncul(t, 0.9));
      const kartu = (x, huruf, warna, sudut) => `<g transform="translate(${x} ${f(1300 + Math.sin(k.T * 2.4 + x) * 14)}) rotate(${sudut})"><rect x="-90" y="-95" width="180" height="190" rx="36" fill="#fff" stroke="#2A1E5C" stroke-width="9"/>`
        + `<text y="44" class="asia" font-size="126" text-anchor="middle" fill="${warna}">${huruf}</text></g>`;
      $('hias').innerHTML = lapisSvg(konfeti(t - 0.3, 500, 800) + konfeti(t - 2.8, 500, 800) + kartu(185, '好', '#E5484D', -8) + kartu(815, 'あ', '#B82C7C', 8)
        + momo([{ suasana: 'senang', x: 500, y: 1440, lebar: 225, lambai: true, lompat: [1.6, 2.8] }], t, k.T));
    },
  };

  // Layar utama HP (ikon lain hanya kotak warna polos): tombol diketuk, lalu ikon Cilukata mendarat.
  KHUSUS.layarUtama = {
    bangun: () => {
      const warna = ['#FF8FB1', '#5BBF62', '#4AA8FF', '#FFB81C', '#9B7BFF', '#FF7A59', '#2FC4B2', '#C9C3E6', '#E5484D', '#7FD36B', '#FFD84D'];
      const kotak = warna.map((w, i) => `<div style="position:absolute;left:${48 + (i % 3) * 160}px;top:${56 + Math.floor(i / 3) * 160}px;width:118px;height:118px;border-radius:30px;background:${w}"></div>`).join('');
      return `<div class="hp penting" id="hpu" style="width:540px;height:690px;border-radius:70px;padding:14px"><div style="position:relative;width:100%;height:100%;border-radius:58px;overflow:hidden;background:linear-gradient(#BFE8FF,#FFE3EF)">${kotak}</div></div>`
        + '<div class="lapis" id="kilau"></div><img id="ikon" class="penting" src="../../public/icons/ikon-512.png" alt="" style="position:absolute;width:118px;height:118px;border-radius:30px;box-shadow:0 8px 18px rgba(0,0,0,.3)">'
        + '<div class="pil penting" id="nm" style="font-size:30px;padding:0 16px;box-shadow:none;border-width:4px">Cilukata</div>'
        + '<div class="pil penting" id="tbl" style="font-size:52px;padding:12px 44px;background:var(--kuning)">Save to Home Screen</div>';
    },
    perbarui: (t, k) => {
      const hp = $('hpu'), x = 230, y = 560;
      letakkan(hp, x, y);
      gaya(hp, muncul(t, 0, 0.35));
      // Kotak ke-12 (baris 4, kolom 3) sengaja kosong: di situlah ikon mendarat.
      const tx = x + 14 + 48 + 2 * 160, ty = y + 14 + 56 + 3 * 160 - 0;
      const u = maju(t, 1.3, 0.6);
      const ikon = $('ikon');
      tampilkan(ikon, u > 0);
      letakkan(ikon, tx, ty - (1 - letup(u)) * 420);
      gaya(ikon, 1 + 1.1 * (1 - Math.min(1, u)) + (t > 2.2 ? 0.07 * Math.abs(Math.sin(k.T * 5)) : 0), Math.sin(k.T * 4) * 4);
      const nm = $('nm');
      tampilkan(nm, t >= 1.9);
      tengah(nm, ty + 126, tx + 59);
      const tbl = $('tbl');
      tengah(tbl, 1282);
      gaya(tbl, muncul(t, 0.3) * (t >= 0.9 && t < 1.2 ? 0.9 : 1));
      $('kilau').innerHTML = lapisSvg((t >= 0.9 && t < 1.3 ? `<circle cx="500" cy="1325" r="${f(40 + 260 * (t - 0.9))}" fill="#6B3FE0" opacity="${f(0.35 * (1.3 - t) / 0.4)}"/>` : '') + konfeti(t - 1.9, tx + 59, ty + 40));
    },
  };

  const lama = window.gambar;
  window.gambar = async (k) => {
    await lama(k);
    const baris = (k.opsi.sub ?? []).filter((b) => k.tNyata >= b.a - 0.08).at(-1);
    const el = $('sub');
    const tampil = baris && k.tNyata < baris.z + 0.35;
    el.style.display = tampil ? 'flex' : 'none';
    if (tampil) {
      const kini = baris.kata.filter((w) => k.tNyata >= w.a).at(-1);
      el.innerHTML = baris.kata.map((w) => `<span class="${w === kini ? 'kini' : ''}">${w.isi}</span>`).join('');
      el.style.fontSize = '66px';
      for (let n = 66; el.scrollWidth > el.clientWidth && n > 36; n -= 2) el.style.fontSize = `${n - 2}px`;
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };
})();
