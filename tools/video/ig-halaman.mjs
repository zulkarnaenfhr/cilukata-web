// Kerangka gambar Instagram (maskot dan latar dari video): judul, layar HP, chip, dan halaman HTML yang dipotret.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SINI = path.dirname(fileURLToPath(import.meta.url));

export const judul = (atas, bawah, y) => `<div class="judul" style="top:${y}px"><div class="putih">${atas}</div><div class="stiker">${bawah}</div></div>`;
/** Layar asli dalam bingkai: `lebar` bingkai, `tinggi` bingkai, `geser` = bagian layar (px HP) yang dipotong di atas. */
export const layar = (src, y, lebar, tinggi, geser = 0, putar = 0) => `<div class="hp" style="left:${540 - lebar / 2}px;top:${y}px;width:${lebar}px;height:${tinggi}px;transform:rotate(${putar}deg)"><div><img src="${src}" style="margin-top:-${geser * (lebar - 28) / 390}px"></div></div>`;
export const chip = (teks, y) => `<div class="chip" style="top:${y}px"><span>${teks}</span></div>`;
export const momo = (x, y, lebar, suasana = 'senang') => `<svg class="lapis momo" data-x="${x}" data-y="${y}" data-l="${lebar}" data-s="${suasana}"></svg>`;
export const kartu = (isi, y, tinggi) => `<div class="kartu" style="top:${y}px;height:${tinggi}px">${isi}</div>`;
export const daftar = (isi, y) => isi.map((s, i) => `<div class="daftar" style="top:${y + i * 150}px"><b>✓</b><span>${s}</span></div>`).join('');
export const geser = () => '<div class="geser">swipe ➜</div>';

export const halaman = (tinggi, latar, isi) => `<!doctype html><meta charset="utf-8"><style>
  :root { --teks: #2A1E5C; --ungu: #6B3FE0; --kuning: #FFB81C; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: 1080px; height: ${tinggi}px; overflow: hidden; position: relative; color: var(--teks); font-weight: 900; font-family: "SF Pro Rounded", ui-rounded, system-ui, "PingFang SC", sans-serif; }
  .lapis { position: absolute; left: 0; top: 0; width: 1080px; height: ${tinggi}px; }
  .asia { font-family: "PingFang SC", "Hiragino Sans", sans-serif; font-weight: 600; line-height: 1.15; }
  .judul { position: absolute; left: 40px; width: 1000px; display: flex; flex-direction: column; align-items: center; gap: 18px; font-size: 104px; line-height: 1.1; white-space: nowrap; }
  .putih { color: #fff; -webkit-text-stroke: 16px var(--teks); paint-order: stroke fill; }
  .stiker { font-size: 126px; background: var(--kuning); border: 7px solid var(--teks); border-radius: 46px; padding: 0 40px 10px; box-shadow: 0 12px 0 rgba(0,0,0,.25); transform: rotate(-1.5deg); }
  .kartu { position: absolute; left: 170px; width: 740px; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #fff; border: 9px solid var(--teks); border-radius: 70px; box-shadow: 0 22px 0 rgba(0,0,0,.22); }
  .hp { position: absolute; background: #241C48; border-radius: 64px; padding: 14px; box-shadow: 0 26px 60px rgba(0,0,0,.35); }
  .hp > div { width: 100%; height: 100%; border-radius: 52px; overflow: hidden; background: #FFF9F0; }
  .hp img { display: block; width: 100%; }
  .chip { position: absolute; left: 0; width: 1080px; display: flex; justify-content: center; }
  .chip span { white-space: nowrap; font-size: 40px; font-weight: 800; background: #fff; border: 5px solid var(--teks); border-radius: 40px; padding: 8px 32px; }
  .daftar { position: absolute; left: 100px; width: 880px; height: 120px; display: flex; align-items: center; gap: 28px; font-size: 48px; background: #fff; border: 6px solid var(--teks); border-radius: 60px; padding: 0 28px; box-shadow: 0 10px 0 rgba(0,0,0,.22); }
  .daftar b { width: 72px; height: 72px; border-radius: 36px; background: var(--kuning); border: 5px solid var(--teks); display: grid; place-items: center; }
  .alamat { position: absolute; left: 80px; width: 920px; text-align: center; font-size: 66px; color: var(--ungu); background: #fff; border: 8px solid var(--teks); border-radius: 80px; padding: 26px 0; box-shadow: 0 14px 0 rgba(0,0,0,.22); }
  .geser { position: absolute; right: 44px; bottom: 16px; font-size: 36px; background: #fff; border: 5px solid var(--teks); border-radius: 40px; padding: 6px 28px; }
</style><body><svg class="lapis" id="latar" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice"></svg>${isi}<script src="${pathToFileURL(path.join(SINI, 'gambar-anak.js')).href}"></script><script>
  document.getElementById('latar').innerHTML = LATAR.${latar}(3);
  for (const s of document.querySelectorAll('.momo')) {
    const { x, y, l, s: suasana } = s.dataset;
    s.innerHTML = '<g transform="translate(' + x + ' ' + y + ') scale(' + l / 100 + ') translate(-50 -124)">' + panda(suasana, null, null, false) + '</g>';
  }
  const kucing = document.getElementById('kucing');
  if (kucing) kucing.innerHTML = GAMBAR.kucing();
</script></body>`;
