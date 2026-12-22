// Tambahan untuk panggung-anak.html saat membuat video Instagram Story; disuntikkan susun-anak.mjs sesudah halaman siap.
// Zona aman Story (piksel video): tanpa isi penting di 250 px atas dan 340 px bawah, jadi y 250..1580.
// Isi panggung anak (tengah x 500, y 180..1600) dikecilkan sedikit dan dipindah ke tengah daerah itu; latar tetap penuh.
/* global $, KHUSUS, GAMBAR, taruh, lapisSvg, konfeti, momo, gaya, muncul, tengah */
(() => {
  const S = 0.93;
  const isi = document.querySelector('body > div.lapis');
  Object.assign(isi.style, { transformOrigin: '0 0', transform: `translate(${540 - 500 * S}px, ${250 - 180 * S}px) scale(${S})` });
  // Gambar yang masuk dari luar layar tidak boleh terpotong di tepi lapisan yang sudah digeser.
  document.head.insertAdjacentHTML('beforeend', '<style>svg.lapis { overflow: visible; }</style>');

  // Versi cepat adegan lama: waktunya dimajukan supaya gambar langsung tampil.
  const percepat = (nama, ubah) => ({ bangun: (k) => KHUSUS[nama].bangun(k), perbarui: (t, k) => KHUSUS[nama].perbarui(ubah(t), k) });
  KHUSUS.tekaCepat = percepat('teka', (t) => t + 1);
  KHUSUS.pulauCepat = percepat('pulau', (t) => t * 1.4 + 0.2);
  KHUSUS.perangkatCepat = percepat('perangkat', (t) => t * 1.8 + 0.2);

  // Penutup: alamat besar, Momo, ajakan; di bawahnya kosong untuk stiker tautan.
  KHUSUS.ajakanStory = {
    // Momo dan hewan digambar di belakang kartu alamat (mengintip), supaya alamat selalu terbaca utuh.
    bangun: () => '<div class="lapis" id="hias"></div><div class="pil penting" id="besar" style="font-size:100px;line-height:1.18;padding:36px 52px;text-align:center;color:var(--ungu)">cilukata-web<br>.vercel.app</div>'
      + '<div class="baris" id="ajak" style="position:absolute;font-size:104px"><span class="kata penting putih">Tap the link!</span></div>',
    perbarui: (t, k) => {
      tengah($('besar'), 565);
      gaya($('besar'), muncul(t, 0, 0.4) * (1 + 0.018 * Math.sin(k.T * 4)), -1.5);
      $('hias').innerHTML = lapisSvg(taruh(GAMBAR.kucing(), 160, 975 + Math.sin(k.T * 2.5) * 12, 170, -8)
        + taruh(GAMBAR.ikan(), 840, 975 + Math.cos(k.T * 2.2) * 12, 170, 8) + konfeti(t - 0.3, 500, 700) + konfeti(t - 3.4, 500, 700))
        + lapisSvg(momo([{ suasana: 'senang', x: 500, y: 1062, lebar: 150, lambai: true, lompat: [1.8, 3.6] }], t, k.T));
      tengah($('ajak'), 1068);
      gaya($('ajak'), muncul(t, 0.5) * (1 + 0.025 * Math.sin(k.T * 6)));
    },
  };

  // Pemeriksaan zona aman diganti: diukur dalam piksel video.
  const tampil = (el) => el.getBoundingClientRect().width && getComputedStyle(el).visibility !== 'hidden';
  const nama = (el) => `${el.id || el.className} "${el.textContent.trim().slice(0, 30)}"`;
  const lama = window.periksa;
  window.periksa = () => {
    // Tumpang tindih judul tetap diperiksa cara lama; batas tepinya memakai batas Story.
    const salah = lama().filter((s) => !s.includes('keluar zona'));
    for (const el of document.querySelectorAll('.penting')) {
      if (!tampil(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.left < 40 || r.right > 1040 || r.top < 250 || r.bottom > 1580) salah.push(`${nama(el)} keluar zona x ${Math.round(r.left)}..${Math.round(r.right)} y ${Math.round(r.top)}..${Math.round(r.bottom)}`);
      // Adegan penutup: ruang stiker tautan (mulai y 1190) harus kosong.
      if (document.getElementById('ajak') && r.bottom > 1190) salah.push(`${nama(el)} masuk ruang stiker (bawah ${Math.round(r.bottom)})`);
    }
    return salah;
  };
})();
