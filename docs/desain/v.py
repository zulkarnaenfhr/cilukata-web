# Versi C: lebih dewasa dan profesional. Jalankan: python3 v.py
import os

AKAR = os.path.dirname(os.path.abspath(__file__))
TINTA, REDUP, KERTAS, TEAL, EMAS, BATA = "#152A2F", "#4C6166", "#FBFBF9", "#0F5257", "#E9A23B", "#A84A34"

IKON = {
    "kembali": "M15 5l-7 7 7 7", "tutup": "M6 6l12 12M18 6L6 18", "kanan": "M9 5l7 7-7 7", "bawah": "M6 9l6 6 6-6",
    "suara": "M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12",
    "mik": "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
    "mikmati": "M4 4l16 16M9 9v3a3 3 0 0 0 5 2M15 10V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11 5.7M19 11a7 7 0 0 1-.5 2.6M12 18v3",
    "video": "M3 7h12v10H3zM15 10l6-3v10l-6-3", "telepon": "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
    "kota": "M3 21h18M5 21V9l5-4 5 4v12M15 21v-8h4v8M9 21v-4h2v4", "film": "M4 5h16v14H4zM10 9l5 3-5 3z",
    "buku": "M4 5q4-2 8 1q4-3 8-1v14q-4-2-8 1q-4-3-8-1zM12 6v14", "saya": "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21q1-7 8-7t8 7",
    "cari": "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5", "benar": "M5 13l4 4L19 7", "kunci": "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
    "putar": "M8 5l11 7-11 7z", "pensil": "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3", "peta": "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
    "kartu": "M4 7h13v12H4zM8 7V4h12v12h-3", "nada": "M9 18a3 3 0 1 1-.1 0M12 20V5l8-2v4l-8 2", "simpan": "M7 4h10v16l-5-4-5 4z", "awas": "M12 4l9 16H3zM12 10v4M12 17v.5",
    "sinyal": "M3 3l18 18M5 9a12 12 0 0 1 3-2M12 5a12 12 0 0 1 8 4M8 13a7 7 0 0 1 2-1M15 12a7 7 0 0 1 2 1M12 18v.5",
}


def i(nama, ukuran=22):
    return (f'<svg width="{ukuran}" height="{ukuran}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{IKON[nama]}"/></svg>')


CSS = """
body{margin:0}
a{color:#152A2F;text-decoration:none}a:hover{color:#152A2F}
.l{width:390px;height:844px;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;background:#FBFBF9;color:#152A2F;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:15px;line-height:1.45;position:relative}
.h{font-weight:800;font-size:25px;letter-spacing:-.4px;line-height:1.2;margin:0}
.t{font-weight:700;font-size:16px;line-height:1.3}
.s{font-size:13px;color:#4C6166}
.zh{font-family:'Noto Serif SC',serif;font-weight:600;line-height:1.25}
.panggung{position:relative;flex:none;overflow:hidden}
.panggung>svg.latar{display:block}
.lembar{position:relative;z-index:3;flex:1;min-height:0;overflow:auto;background:#FBFBF9;border-radius:24px 24px 0 0;margin-top:-24px;padding:20px 20px 18px;display:flex;flex-direction:column;gap:14px;box-sizing:border-box}
.bawah{margin-top:auto}
.br{display:flex;align-items:center;gap:12px}
.antar{display:flex;align-items:center;justify-content:space-between;gap:12px}
.tengah{text-align:center}
.kol2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.tmb{display:flex;align-items:center;justify-content:center;gap:8px;flex:none;min-height:52px;border:1.5px solid #C5D0CD;border-radius:14px;background:#FFFFFF;font:700 16px 'Plus Jakarta Sans',system-ui,sans-serif;color:#152A2F;padding:0 18px;box-sizing:border-box;cursor:pointer}
.utama{background:#0F5257;border-color:#0F5257;color:#FFFFFF}a.utama:hover{color:#FFFFFF}
.teks{border-color:transparent;background:transparent;color:#0F5257}
.ikon{width:44px;height:44px;border-radius:22px;border:0;background:#FFFFFF;display:flex;align-items:center;justify-content:center;flex:none;color:#152A2F;padding:0;cursor:pointer;box-shadow:0 1px 2px rgba(21,42,47,.18)}
.garis{border:1.5px solid #DDE4E2;box-shadow:none}
.atas{position:absolute;left:16px;right:16px;top:18px;display:flex;align-items:center;justify-content:space-between;gap:12px;z-index:4}
.pil{background:#FFFFFF;border:0;border-radius:22px;min-height:44px;padding:0 14px;display:flex;align-items:center;gap:6px;font:700 13px 'Plus Jakarta Sans',system-ui,sans-serif;color:#152A2F}
.maju{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.45);overflow:hidden}.maju i{display:block;height:8px;border-radius:4px;background:#E9A23B}
.kartu{background:#FFFFFF;border:1.5px solid #DDE4E2;border-radius:16px;padding:14px;box-sizing:border-box}
.baris{display:flex;align-items:center;gap:14px;min-height:62px;border-bottom:1px solid #E4E9E7;flex:none}
.baris:last-child{border-bottom:0}
.opsi{display:flex;align-items:center;gap:14px;min-height:56px;flex:none;border:1.5px solid #DDE4E2;border-radius:14px;background:#FFFFFF;padding:0 14px;font:600 16px 'Plus Jakarta Sans',system-ui,sans-serif;color:#152A2F;cursor:pointer;text-align:left}
.opsi b{width:28px;height:28px;border-radius:14px;border:1.5px solid #C5D0CD;display:flex;align-items:center;justify-content:center;font-size:12px;color:#4C6166;flex:none}
.opsi.ya{border-color:#0F5257;background:#EDF5F3}.opsi.ya b{background:#0F5257;border-color:#0F5257;color:#FFFFFF}
.foto{border-radius:14px;overflow:hidden;flex:none;display:flex;align-items:flex-end;justify-content:center}
.nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));background:#FFFFFF;border-top:1px solid #E4E9E7;padding:0 8px 14px;flex:none;position:relative;z-index:4}
.nav a{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:12px;font-weight:600;color:#4C6166;padding:8px 0 0;border-top:3px solid transparent;margin:0 4px;min-height:48px;white-space:nowrap}
.nav a.aktif{color:#0F5257;font-weight:800;border-top-color:#0F5257}
.mik{width:84px;height:84px;border-radius:42px;border:0;background:#0F5257;color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.cincin{box-shadow:0 0 0 0 rgba(15,82,87,.35);animation:cincin 2s ease-out infinite}
.gelombang{display:flex;align-items:center;justify-content:center;gap:4px;height:32px}.gelombang i{width:4px;height:28px;border-radius:2px;background:#0F5257;animation:gelombang .9s ease-in-out infinite alternate}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #E9A23B;outline-offset:2px}
.napas{animation:napas 4.5s ease-in-out infinite}
.kd{animation:kedip 5s infinite;transform-box:fill-box;transform-origin:center}
.bc{animation:ucap .42s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
.kuping{animation:kuping 6s ease-in-out infinite;transform-box:fill-box;transform-origin:bottom center}
.ayun{animation:ayun 5s ease-in-out infinite;transform-box:fill-box;transform-origin:top center}
.pendar{animation:pendar 3.5s ease-in-out infinite alternate}
.kilau{animation:kilau 4s ease-in-out infinite alternate}
.awan{animation:awan 18s ease-in-out infinite alternate}
.uap{animation:uap 3.2s ease-in-out infinite}
.lembar{animation:masuk .5s ease-out}
.putar{animation:putar 1s linear infinite}
@keyframes napas{50%{transform:translateY(-3px)}}
@keyframes kedip{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes ucap{from{transform:scaleY(.25)}to{transform:scaleY(1)}}
@keyframes kuping{0%,84%,100%{transform:rotate(0)}89%{transform:rotate(-7deg)}94%{transform:rotate(3deg)}}
@keyframes ayun{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
@keyframes pendar{from{opacity:.25}to{opacity:.6}}
@keyframes kilau{from{transform:translateX(-10px);opacity:.35}to{transform:translateX(10px);opacity:.9}}
@keyframes awan{from{transform:translateX(-18px)}to{transform:translateX(26px)}}
@keyframes uap{0%{transform:translateY(4px);opacity:0}50%{opacity:.7}100%{transform:translateY(-10px);opacity:0}}
@keyframes cincin{to{box-shadow:0 0 0 22px rgba(15,82,87,0)}}
@keyframes gelombang{from{transform:scaleY(.2)}to{transform:scaleY(1)}}
@keyframes masuk{from{transform:translateY(18px);opacity:.3}to{transform:translateY(0);opacity:1}}
@keyframes putar{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
"""


# ---------- tokoh: datar, tanpa garis tepi, satu sisi dibayangi ----------
def bayang(cx, cy, rx, ry, pekat=.11):
    return f'<path d="M{cx} {cy - ry}A{rx} {ry} 0 0 1 {cx} {cy + ry}A{rx * .6:.0f} {ry} 0 0 0 {cx} {cy - ry}Z" fill="#000000" opacity="{pekat}"/>'


def elips(cx, cy, rx, ry, warna, lain=""):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{warna}" {lain}/>'


def mata(y=92, jarak=20, r=4.3):
    return "".join(f'<g class="kd">{elips(100 + s * jarak, y, r, r * 1.15, TINTA)}<circle cx="{100 + s * jarak + 1.4}" cy="{y - 1.6}" r="1.3" fill="#FFFFFF"/></g>' for s in (-1, 1))


def alis(y=80, jarak=20, warna="#152A2F"):
    return f'<path d="M{100 - jarak - 7} {y}q7-4 13-1M{100 + jarak - 6} {y - 1}q6-3 13 1" fill="none" stroke="{warna}" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>'


def mulut(y, bicara):
    if bicara:
        return elips(100, y + 2, 6.5, 4.5, "#5A2A27", 'class="bc"')
    return f'<path d="M92 {y}q8 7 16 0" fill="none" stroke="{TINTA}" stroke-width="2.4" stroke-linecap="round"/>'


def torso(warna, tambah="", leher=None):
    n = f'<rect x="83" y="122" width="34" height="34" rx="14" fill="{leher}"/>' if leher else ""
    return (n + f'<path d="M34 240C36 182 62 146 100 146S164 182 166 240Z" fill="{warna}"/>{tambah}'
            '<path d="M100 146C138 146 164 182 166 240H130C134 190 122 160 100 146Z" fill="#000000" opacity=".11"/>')


def _kucing(b):
    bulu, tua = "#D28A52", "#A96535"
    telinga = lambda x, s: f'<g class="kuping"><path d="M{x} 80l{s * 1}-56 {s * 38} 30z" fill="{bulu}"/><path d="M{x + s * 6} 68l{s * 1}-32 {s * 22} 18z" fill="#8F4F2C"/></g>'
    baju = f'<path d="M80 150l20 24 20-24 12 6-10 84H78l-10-84z" fill="#F4F4F1"/><path d="M70 196h60l6 44H64z" fill="{TEAL}"/><circle cx="90" cy="180" r="3" fill="{TINTA}"/><circle cx="110" cy="180" r="3" fill="{TINTA}"/>'
    return (torso("#E3E6E3", baju, bulu) + telinga(52, 1) + telinga(148, -1) + elips(100, 94, 48, 44, bulu) + bayang(100, 94, 48, 44)
            + f'<path d="M100 52v13M87 55l3 11M113 55l-3 11" stroke="{tua}" stroke-width="3.5" stroke-linecap="round"/>'
            + elips(100, 112, 24, 17, "#F2E2CE") + mata(91) + alis(78) + '<path d="M95 104h10l-5 6z" fill="#7A3B2E"/>' + mulut(115, b)
            + f'<path d="M52 104l24 4M54 118l22-3M148 104l-24 4M146 118l-22-3" stroke="{TINTA}" stroke-width="1.4" stroke-linecap="round" opacity=".4"/>'
            + '<path d="M84 48q-14-2-10-15q4-10 15-6q3-12 15-10q13-2 15 11q12-3 13 7q1 10-12 13z" fill="#FFFFFF"/><rect x="83" y="43" width="34" height="11" rx="4" fill="#DDE2E0"/>')


def _kura(b):
    kulit = "#8BAA6F"
    cangkang = elips(100, 196, 80, 62, "#556F4F") + '<path d="M36 196l18-30M164 196l-18-30" stroke="#465C41" stroke-width="5" stroke-linecap="round"/>'
    baju = '<path d="M76 152l24 40 24-40z" fill="#F4F4F1"/><path d="M76 152l24 40 24-40M100 192v48" fill="none" stroke="#4E416A" stroke-width="5"/><circle cx="108" cy="208" r="3.4" fill="#E9A23B"/><circle cx="108" cy="226" r="3.4" fill="#E9A23B"/>'
    kacamata = f'<g fill="none" stroke="{TINTA}" stroke-width="2.6"><circle cx="80" cy="91" r="14"/><circle cx="120" cy="91" r="14"/><path d="M94 90q6-5 12 0"/></g>'
    return (cangkang + torso("#66578A", baju, kulit) + elips(100, 94, 42, 46, kulit) + bayang(100, 94, 42, 46)
            + mata(91, 20, 3.6) + kacamata + alis(72) + '<circle cx="95" cy="109" r="1.6" fill="#3F5432"/><circle cx="105" cy="109" r="1.6" fill="#3F5432"/>' + mulut(118, b))


def _kelinci(b):
    bulu = "#EAE4DD"
    telinga = lambda x, m: f'<g class="kuping"><g transform="rotate({m} {x} 60)">{elips(x, 28, 13, 40, bulu)}{elips(x, 30, 6, 29, "#D9A89E")}</g></g>'
    baju = '<path d="M80 150l20 30 20-30z" fill="#F4F4F1"/><path d="M80 150l-4 22 20 8zM120 150l4 22-20 8z" fill="#8C3B28"/>'
    return (torso(BATA, baju, bulu) + telinga(80, -8) + telinga(120, 10) + elips(100, 94, 40, 42, bulu) + bayang(100, 94, 40, 42)
            + mata(92, 18) + alis(78, 18) + elips(100, 106, 6, 4.5, "#B86B6B") + mulut(115, b) + elips(70, 108, 7, 4, "#D9A89E", 'opacity=".55"') + elips(130, 108, 7, 4, "#D9A89E", 'opacity=".55"'))


def _monyet(b):
    bulu, muka = "#6F4A39", "#E2BC98"
    telinga = lambda x: f'<circle cx="{x}" cy="92" r="17" fill="{bulu}"/><circle cx="{x}" cy="92" r="9" fill="{muka}"/>'
    baju = '<path d="M78 150l22 34 22-34z" fill="#F4F4F1"/><path d="M78 150l22 34v56H64q-4-60 14-90zM122 150l-22 34v56h36q4-60-14-90z" fill="#E9A23B"/>'
    wajah = elips(86, 89, 18, 19, muka) + elips(114, 89, 18, 19, muka) + elips(100, 110, 30, 23, muka)
    return (torso("#C9861F", baju, bulu) + telinga(55) + telinga(145) + elips(100, 92, 45, 44, bulu) + bayang(100, 92, 45, 44, .14) + wajah
            + mata(90, 16) + alis(76, 16) + '<circle cx="95" cy="105" r="1.8" fill="#6F4A39"/><circle cx="105" cy="105" r="1.8" fill="#6F4A39"/>' + mulut(116, b)
            + f'<path d="M88 50q12-16 26-2q-14-2-26 2z" fill="{bulu}"/>')


def _beruang(b):
    bulu = "#93664A"
    telinga = lambda x: f'<g class="kuping"><circle cx="{x}" cy="60" r="18" fill="{bulu}"/><circle cx="{x}" cy="60" r="9" fill="#6E4A34"/></g>'
    baju = '<path d="M76 152q24 24 48 0" fill="none" stroke="#2F5470" stroke-width="11" stroke-linecap="round"/>'
    return (torso("#3E6B8C", baju, bulu) + telinga(64) + telinga(136) + elips(100, 96, 50, 45, bulu) + bayang(100, 96, 50, 45)
            + elips(100, 113, 26, 20, "#E2C9AE") + mata(90, 22) + alis(76, 22) + elips(100, 103, 9, 6.5, TINTA) + mulut(119, b))


def _katak(b):
    kulit = "#6E9F68"
    bola = lambda x: f'<circle cx="{x}" cy="66" r="19" fill="{kulit}"/><circle cx="{x}" cy="66" r="12" fill="#F4F4F1"/><g class="kd">{elips(x, 67, 5.5, 6.5, TINTA)}</g>'
    baju = '<path d="M74 146q26 16 52 0v18q-26 14-52 0z" fill="#3D3658"/>'
    bawah = mulut(110, b) if b else f'<path d="M74 106q26 18 52 0" fill="none" stroke="{TINTA}" stroke-width="2.6" stroke-linecap="round"/>'
    return (torso("#2F2946", baju, kulit) + bola(74) + bola(126) + elips(100, 101, 50, 37, kulit) + bayang(100, 101, 50, 37) + bawah
            + '<circle cx="94" cy="94" r="1.8" fill="#3F5F3B"/><circle cx="106" cy="94" r="1.8" fill="#3F5F3B"/>' + elips(62, 108, 8, 4.5, "#B7D08C", 'opacity=".5"') + elips(138, 108, 8, 4.5, "#B7D08C", 'opacity=".5"'))


def _pinguin(b):
    badan = "#233640"
    depan = f'<path d="M100 146c-26 4-36 40-36 94h72c0-54-10-90-36-94z" fill="#F4F4F1"/><path d="M84 148l16 9 16-9v20l-16-9-16 9z" fill="{BATA}"/>'
    wajah = '<path d="M100 82c-6-18-36-14-34 10c2 26 22 38 34 38s32-12 34-38c2-24-28-28-34-10z" fill="#F4F4F1"/>'
    paruh = ('<path d="M88 106h24l-12 8z" fill="#E9A23B"/>' + (elips(100, 118, 8, 5, "#B97418", 'class="bc"') if b else '<path d="M92 115h16l-8 5z" fill="#B97418"/>'))
    return (torso(badan, depan) + elips(100, 96, 46, 50, badan) + bayang(100, 96, 46, 50, .18) + wajah + mata(95, 17) + paruh)


def _panda(b):
    putih = "#F1F2EF"
    telinga = lambda x: f'<circle cx="{x}" cy="58" r="18" fill="{TINTA}"/>'
    bando = f'<path d="M50 92q-4-58 50-58t50 58" fill="none" stroke="#E9A23B" stroke-width="7" stroke-linecap="round"/><rect x="38" y="82" width="20" height="34" rx="9" fill="#E9A23B"/><rect x="142" y="82" width="20" height="34" rx="9" fill="#E9A23B"/>'
    bercak = "".join(f'<g transform="rotate({s * 24} {100 + s * 20} 94)">{elips(100 + s * 20, 94, 12, 16, TINTA)}</g>' for s in (-1, 1))
    matanya = "".join(f'<g class="kd"><circle cx="{100 + s * 19}" cy="93" r="4.6" fill="#FFFFFF"/><circle cx="{100 + s * 19}" cy="93" r="2.6" fill="{TINTA}"/></g>' for s in (-1, 1))
    return (torso(TEAL, "", putih) + telinga(62) + telinga(138) + elips(100, 94, 48, 44, putih) + bayang(100, 94, 48, 44, .08) + bercak + matanya
            + elips(100, 110, 7, 5, TINTA) + mulut(118, b) + bando)


def _pipit(b):
    paruh = '<path d="M140 108l26 8-25 9z" fill="#E9A23B"/>' + ('<path d="M140 124l19 9-22 3z" fill="#B97418" class="bc"/>' if b else "")
    return ('<path d="M46 172l-30 26 44-6z" fill="#8A5A2E"/>' + elips(98, 150, 62, 60, "#C28A4D") + bayang(98, 150, 62, 60)
            + elips(108, 170, 40, 36, "#EFDCB9") + '<path d="M58 140q34-6 46 30q-34 16-52-8z" fill="#9C6B37"/>'
            + '<path d="M92 92q4-22 20-24q-8 12-2 24z" fill="#C28A4D"/>' + paruh
            + f'<g class="kd"><circle cx="122" cy="116" r="5" fill="{TINTA}"/><circle cx="124" cy="114" r="1.5" fill="#FFFFFF"/></g>'
            + '<path d="M84 208v20M112 208v20" stroke="#8A5A2E" stroke-width="5" stroke-linecap="round"/><path d="M28 230h150" stroke="#6E4A34" stroke-width="8" stroke-linecap="round"/>')


TOKOH = dict(kucing=_kucing, kura=_kura, kelinci=_kelinci, monyet=_monyet, beruang=_beruang, katak=_katak, pinguin=_pinguin, panda=_panda, pipit=_pipit)


def h(nama, tinggi, bicara=False, tunda=0, gerak=True):
    kelas = ' class="napas"' if gerak else ""
    return (f'<svg{kelas} style="animation-delay:-{tunda}s;display:block;flex:none;overflow:visible" width="{tinggi * 200 // 240}" height="{tinggi}" viewBox="0 -12 200 252" aria-hidden="true">'
            f'{TOKOH[nama](bicara)}</svg>')


def avatar(nama, warna, sisi=56):
    return f'<div class="foto" style="width:{sisi}px;height:{sisi}px;background:{warna}">{h(nama, int(sisi * 1.02), gerak=False)}</div>'


# ---------- latar tempat ----------
def svg(t, isi):
    return f'<svg class="latar" width="390" height="{t}" viewBox="0 0 390 {t}" aria-hidden="true">{isi}</svg>'


def kotak(x, y, w, h_, warna, rx=0, lain=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h_}" rx="{rx}" fill="{warna}" {lain}/>'


def bulan(cx, cy, r, warna, lain=""):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{warna}" {lain}/>'


def gumpal(x, y, s=1.0, tunda=0):
    return f'<g class="awan" style="animation-delay:-{tunda}s" opacity=".85"><g transform="translate({x} {y}) scale({s})">{kotak(0, 14, 84, 16, "#FFFFFF", 8)}{bulan(30, 18, 15, "#FFFFFF")}{bulan(52, 14, 11, "#FFFFFF")}</g></g>'


def pohon(x, y, r, warna="#4F7F6C"):
    return f'{kotak(x - 3, y - 6, 6, r + 12, "#6E4A34", 3)}<g class="ayun">{elips(x, y - r * .7, r, r * 1.25, warna)}{bayang(x, y - r * .7, r, r * 1.25, .12)}</g>'


def jendela(x, y, w=16, h_=20, nyala=True):
    return kotak(x, y, w, h_, "#F6D58E" if nyala else "#9FBBC0", 3) + f'<path d="M{x + w / 2} {y}v{h_}M{x} {y + h_ / 2}h{w}" stroke="#152A2F" stroke-width="1.5" opacity=".35"/>'


def _kota(t):
    b = t - 74
    ruko = (kotak(14, b - 112, 96, 112, BATA) + kotak(10, b - 122, 104, 14, "#7E3525", 3) + jendela(26, b - 96) + jendela(54, b - 96) + jendela(82, b - 96, nyala=False)
            + "".join(f'<path d="M{14 + n * 16} {b - 60}h16v14a8 8 0 0 1-16 0z" fill="{"#F4F4F1" if n % 2 else TEAL}"/>' for n in range(6)) + kotak(44, b - 40, 36, 40, "#F6D58E", 3))
    sekolah = (kotak(118, b - 118, 92, 118, "#EEF0EC") + f'<path d="M110 {b - 116}L164 {b - 162}L218 {b - 116}Z" fill="{TEAL}"/>' + bulan(164, b - 130, 11, "#F4F4F1")
               + f'<path d="M164 {b - 137}v7l5 3" fill="none" stroke="{TINTA}" stroke-width="2"/>' + "".join(jendela(x, b - 94, 18, 24, False) for x in (128, 155, 182)) + kotak(152, b - 46, 24, 46, "#7E5A44", 12))
    rumah = (kotak(218, b - 88, 74, 88, "#3E6B8C") + f'<path d="M210 {b - 86}L255 {b - 126}L300 {b - 86}Z" fill="#294A63"/>' + jendela(232, b - 68) + jendela(262, b - 68) + kotak(244, b - 34, 22, 34, "#E7D9C2", 3))
    pasar = (kotak(304, b - 74, 5, 74, "#6E4A34") + kotak(376, b - 74, 5, 74, "#6E4A34") + f'<path d="M296 {b - 66}l14-28h64l14 28z" fill="#E9A23B"/><path d="M324 {b - 94}l-6 28h16l2-28zM356 {b - 94}l2 28h16l-6-28z" fill="#F4F4F1"/>'
             + kotak(304, b - 30, 77, 30, "#8A6248", 3) + "".join(bulan(314 + n * 13, b - 34, 7, c) for n, c in enumerate(["#C4513A", "#E9A23B", "#6E9F68", "#C4513A", "#E9A23B"])))
    return (kotak(0, 0, 390, t, "#D5E6E8") + bulan(306, 92, 58, "#F5DDAE", 'class="pendar"') + bulan(306, 92, 30, "#F0BC64") + gumpal(30, 70, 1) + gumpal(196, 126, .7, 6)
            + f'<path d="M0 {t - 196}Q90 {t - 246} 196 {t - 196}T390 {t - 214}V{t}H0Z" fill="#B3CCC2"/><path d="M0 {t - 142}Q120 {t - 186} 240 {t - 140}T390 {t - 150}V{t}H0Z" fill="#8AAE9D"/>'
            + pohon(116, b - 22, 17) + pohon(296, b - 26, 15, "#3F6B5B") + ruko + sekolah + rumah + pasar + pohon(384, b - 12, 13)
            + kotak(0, b, 390, 24, "#E4D8C2") + kotak(0, b + 24, 390, t - b - 24, "#6F9EAF")
            + f'<g class="kilau" stroke="#E2EFF2" stroke-width="3" stroke-linecap="round"><path d="M40 {b + 36}h34M150 {b + 44}h52M286 {b + 34}h40"/></g>')


def lampu(x, p=62):
    return (f'<g class="ayun"><path d="M{x} 0v{p}" stroke="#0C2427" stroke-width="2"/><path d="M{x - 20} {p + 18}a20 18 0 0 1 40 0z" fill="#E9A23B"/>'
            f'<circle class="pendar" cx="{x}" cy="{p + 26}" r="30" fill="#F6D58E" opacity=".3"/></g>')


def _kedai(t):
    meja = t - 76
    rak = lambda x, y: (kotak(x, y, 96, 6, "#8A6248", 3) + f'<path d="M{x + 10} {y - 18}h26a13 14 0 0 1-26 0z" fill="#EDE7DC"/><path d="M{x + 46} {y - 16}h20a10 12 0 0 1-20 0z" fill="#C4785F"/>'
                        + kotak(x + 74, y - 28, 14, 28, "#6E9F9B", 5))
    y = t - 290
    jendela_ = (kotak(20, y, 84, 112, "#F2C27B", 42) + bulan(64, y + 50, 16, "#FBE3B4") + f'<path d="M20 {y + 76}q28-22 48-6t36-12v54H20z" fill="#B4785A"/>'
                + f'<path d="M62 {y}v112M20 {y + 56}h84" stroke="#0C2427" stroke-width="3"/>')
    return (kotak(0, 0, 390, t, "#1F4B4F") + kotak(0, t - 150, 390, 150, "#183D41") + jendela_ + lampu(100, max(26, t - 360)) + lampu(322, max(40, t - 326))
            + rak(276, t - 208) + rak(276, t - 142) + kotak(0, meja, 390, 12, "#C68C5C") + kotak(0, meja + 12, 390, t - meja - 12, "#94603C")
            + f'<path d="M30 {meja - 16}h40a20 16 0 0 1-40 0z" fill="#EDE7DC"/><path class="uap" d="M42 {meja - 24}q-7-9 0-17M56 {meja - 24}q7-9 0-17" fill="none" stroke="#F4F4F1" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>')


def _kelas(t):
    lantai = t - 60
    return (kotak(0, 0, 390, t, "#C6D9D0") + kotak(22, t - 270, 232, 150, "#24453F", 10, 'stroke="#8A6248" stroke-width="7"')
            + f'<text x="46" y="{t - 214}" font-family="Plus Jakarta Sans Variable,sans-serif" font-size="30" font-weight="700" fill="#EDF3EF">mā má</text><text x="120" y="{t - 160}" font-family="Plus Jakarta Sans Variable,sans-serif" font-size="30" font-weight="700" fill="#F3CB84">mǎ mà</text>'
            + kotak(286, t - 250, 80, 108, "#D5E6E8", 40) + f'<path d="M326 {t - 250}v108M286 {t - 190}h80" stroke="#F4F4F1" stroke-width="5"/>'
            + kotak(0, lantai, 390, 60, "#A77B55") + kotak(0, lantai, 390, 8, "#C49A70"))


def _taman(t):
    tanah = t - 70
    return (kotak(0, 0, 390, t, "#D5E6E8") + bulan(76, 108, 26, "#F0BC64") + gumpal(210, 84, 1, 3) + gumpal(40, 150, .6, 9)
            + f'<path d="M0 {tanah - 60}Q110 {tanah - 112} 224 {tanah - 56}T390 {tanah - 74}V{t}H0Z" fill="#B3CCC2"/>'
            + pohon(34, tanah - 40, 30) + pohon(352, tanah - 46, 34, "#3F6B5B") + pohon(308, tanah - 18, 20)
            + kotak(0, tanah, 390, 70, "#8AAE9D") + f'<path d="M150 {tanah}h90l60 70H90z" fill="#E4D8C2"/>')


def _malam(t):
    bintang = "".join(f'<circle class="pendar" style="animation-delay:-{n * .4:.1f}s" cx="{x}" cy="{y}" r="{r}" fill="#FFFFFF"/>' for n, (x, y, r) in enumerate([(40, 80, 2), (96, 150, 1.5), (320, 120, 2), (356, 230, 1.5), (30, 260, 1.5), (250, 60, 1.5), (150, 40, 1.5)]))
    gedung = "".join(kotak(x, t - tg, 52, tg, "#141B30") + "".join(kotak(x + 10 + (n % 2) * 20, t - tg + 12 + (n // 2) * 20, 10, 12, "#F6D58E", 2, 'opacity=".75"') for n in range(4))
                     for x, tg in [(0, 120), (58, 86), (116, 142), (222, 104), (280, 156), (338, 94)])
    return kotak(0, 0, 390, t, "#1C2642") + bulan(330, 66, 26, "#F5E3B8") + bulan(318, 58, 24, "#1C2642") + bintang + gedung


def _bioskop(t):
    tirai = lambda d: f'<path d="{d}" fill="#8E3B46"/>'
    return (kotak(0, 0, 390, t, "#241D36") + f'<path class="pendar" d="M195 0L40 {t - 60}H350Z" fill="#F4F0FF" opacity=".12"/>' + kotak(60, 76, 270, t - 190, "#EEF0EC", 8)
            + tirai(f"M0 0h66q-12 {t / 2} 6 {t}H0z") + tirai(f"M390 0h-66q12 {t / 2}-6 {t}h72z")
            + "".join(bulan(x, t - 8, 30, "#161123") for x in (40, 108, 282, 350)))


def _pustaka(t):
    warna = ["#A84A34", "#0F5257", "#E9A23B", "#3E6B8C", "#66578A", "#6E9F68"]
    def deret(x0, y, n, geser):
        return kotak(x0 - 6, y, n * 17 + 10, 7, "#8A6248", 3) + "".join(kotak(x0 + k * 17, y - 40 - (k * 7 + geser) % 17, 13, 40 + (k * 7 + geser) % 17, warna[(k + geser) % 6], 2) for k in range(n))
    return (kotak(0, 0, 390, t, "#D3DEDB") + deret(18, t - 164, 6, 0) + deret(18, t - 92, 6, 3) + deret(272, t - 164, 6, 2) + deret(272, t - 92, 6, 5)
            + kotak(0, t - 58, 390, 58, "#A77B55") + kotak(0, t - 58, 390, 8, "#C49A70"))


def _kebun(t):
    tanah = t - 62
    return (kotak(0, 0, 390, t, "#DCEBE3") + bulan(320, 98, 28, "#F0BC64") + gumpal(40, 90, .9, 4)
            + "".join(kotak(x, tanah - 56, 12, 56, "#F4F4F1", 6) for x in range(14, 390, 34)) + kotak(0, tanah - 40, 390, 7, "#F4F4F1")
            + pohon(42, tanah - 20, 26) + pohon(346, tanah - 18, 22, "#3F6B5B") + kotak(0, tanah, 390, 62, "#7A5A45") + kotak(0, tanah, 390, 10, "#8AAE9D"))


LATAR = dict(kota=_kota, kedai=_kedai, kelas=_kelas, taman=_taman, malam=_malam, bioskop=_bioskop, pustaka=_pustaka, kebun=_kebun)


# ---------- potongan layar ----------
def panggung(tema, t, isi=""):
    return f'<div class="panggung" style="height:{t}px">{svg(t, LATAR[tema](t))}{isi}</div>'


def orang(isi, bawah=24, celah=4):
    return f'<div style="position:absolute;left:0;right:0;bottom:{bawah}px;display:flex;justify-content:center;align-items:flex-end;gap:{celah}px">{isi}</div>'


def tautan_ikon(ke, ik, label):
    return f'<a class="ikon" href="{ke}.dc.html" aria-label="{label}">{i(ik)}</a>'


def tombol_ikon(ik, label, kelas="ikon"):
    return f'<button class="{kelas}" aria-label="{label}">{i(ik)}</button>'


def atas(kembali, judul="", kanan=""):
    tengah = f'<div class="pil">{judul}</div>' if judul else "<span></span>"
    return f'<div class="atas">{tautan_ikon(kembali, "kembali", "Kembali")}{tengah}<div style="width:44px">{kanan}</div></div>'


def atas_maju(ke, persen, langkah):
    return (f'<div class="atas">{tautan_ikon(ke, "tutup", "Tutup latihan")}<div class="maju" role="progressbar" aria-label="Kemajuan latihan" aria-valuenow="{persen}" aria-valuemin="0" aria-valuemax="100"><i style="width:{persen}%"></i></div>'
            f'<div class="pil">{langkah}</div></div>')


def lembar(isi):
    return f'<div class="lembar">{isi}</div>'


def tombol(teks, ke, kelas="utama", ik=""):
    return f'<a class="tmb {kelas}" href="{ke}.dc.html">{i(ik, 20) if ik else ""}{teks}</a>'


def nav(aktif):
    butir = [("Belajar", "peta", "Modul"), ("Video Call", "video", "Main"), ("Kamus", "buku", "BukuSaku"), ("Menulis", "pensil", "Tulis"), ("Profil", "saya", "Album")]
    return '<nav class="nav">' + "".join(f'<a href="{ke}.dc.html"{" class=" + chr(34) + "aktif" + chr(34) + " aria-current=" + chr(34) + "page" + chr(34) if n == aktif else ""}>{i(ik)}{n}</a>' for n, ik, ke in butir) + "</nav>"


def ucapan(hz, py, arti, besar=30):
    return (f'<div class="br" style="align-items:flex-start"><div style="flex:1"><div class="zh" style="font-size:{besar}px">{hz}</div><div style="font-weight:600;color:{TEAL}">{py}</div>'
            f'<div class="s">{arti}</div></div>{tombol_ikon("suara", "Dengarkan", "ikon garis")}</div>')


def opsi(huruf, teks, dipilih=False):
    return f'<button class="opsi{" ya" if dipilih else ""}" aria-pressed="{"true" if dipilih else "false"}"><b>{huruf}</b>{teks}</button>'


def baris(ke, gambar, judul, ket, kanan=None):
    return (f'<a class="baris" href="{ke}.dc.html">{gambar}<div style="flex:1"><div class="t">{judul}</div><div class="s">{ket}</div></div>'
            f'<span style="color:{REDUP}">{kanan if kanan is not None else i("kanan", 20)}</span></a>')


def pesan_kosong(ik, warna, judul, ket):
    return (f'<div class="br" style="align-items:flex-start"><div style="width:44px;height:44px;border-radius:22px;background:{warna};display:flex;align-items:center;justify-content:center;flex:none">{i(ik)}</div>'
            f'<div style="flex:1"><h1 class="h" style="font-size:21px">{judul}</h1><div class="s" style="margin-top:4px">{ket}</div></div></div>')


LAYAR = []


def layar(berkas, judul, isi):
    LAYAR.append((berkas, judul, isi))


# ---------- layar ----------
judul_kota = (f'<div class="atas"><div style="font-weight:800;font-size:21px;letter-spacing:-.5px">Cilukata</div><button class="pil" aria-label="Ganti bahasa yang dipelajari">Mandarin {i("bawah", 16)}</button></div>')
di_kota = ('<div style="position:absolute;left:28px;bottom:56px">' + h("kucing", 104) + '</div><div style="position:absolute;left:142px;bottom:58px">' + h("kura", 88, tunda=1.5)
           + '</div><div style="position:absolute;right:16px;bottom:56px">' + h("monyet", 82, tunda=2.5) + "</div>")
layar("Main", "Kota", panggung("kota", 320, judul_kota + di_kota)
      + lembar('<h1 class="h">Mau ngobrol di mana?</h1>'
               f'<div class="kartu" style="flex:none"><div class="br">{avatar("kucing", "#F1DCC6")}<div style="flex:1"><div class="t">Pesan makan di Kedai Mimi</div><div class="s">3 menit, 3 kata baru</div></div></div>'
               f'<div style="margin-top:12px">{tombol("Mulai ngobrol", "Kedai", "utama", "video")}</div></div>'
               '<div>' + baris("Telepon", avatar("kura", "#D3E3D4", 48), "Sekolah Kuku", "Ngobrol dengan guru")
               + baris("Kedai", avatar("beruang", "#D5E2EC", 48), "Rumah Bobo", "Kenalan dengan keluarga")
               + baris("Kedai", avatar("monyet", "#F6E3C2", 48), "Pasar Momo", "Menawar harga buah")
               + baris("Menyimak", avatar("kelinci", "#F0D6CD", 48), "Taman Lili", "Menyimak percakapan")
               + baris("Kedai", avatar("katak", "#DCD7EA", 48), "Panggung Koko", "Lagu dan permainan bunyi") + "</div>") + nav("Video Call"))

layar("Masuk", "Masuk", panggung("kota", 400, orang(h("kelinci", 110, tunda=1) + h("panda", 160) + h("beruang", 120, tunda=2), 56))
      + lembar('<div><h1 class="h">Latih percakapan, bukan hafalan</h1><div class="s" style="margin-top:4px">Ngobrol pendek dengan penghuni kota, kapan saja</div></div>'
               + tombol("Lanjut dengan Google", "Mode", "")
               + '<label class="kartu br" style="padding:0 14px;min-height:52px"><input type="email" autocomplete="email" placeholder="Alamat email" aria-label="Alamat email" style="border:0;outline:0;flex:1;font:inherit;background:transparent"></label>'
               + tombol("Masuk dengan email", "Mode") + tombol("Buat akun baru", "Mode", "teks bawah")))

layar("Mode", "Cara belajar", panggung("kota", 320, orang(h("panda", 190, True), 56))
      + lembar('<h1 class="h">Gimana kamu mau belajar?</h1>'
               + baris("Main", f'<span style="color:{TEAL}">{i("mik", 26)}</span>', "Pakai suara", "Ngobrol langsung, semua tempat terbuka")
               + baris("Main", f'<span style="color:{TEAL}">{i("buku", 26)}</span>', "Ketik atau pilih", "Mikrofon tidak dipakai")
               + '<div class="s">Kalau pakai suara, ucapanmu dikirim ke layanan browser untuk diubah jadi teks</div><div class="s bawah tengah">Bisa diganti kapan saja di halaman Saya</div>'))

layar("Kedai", "Kedai Mimi", panggung("kedai", 400, atas("Main", "Kedai Mimi") + orang(h("kucing", 230, True), 76))
      + lembar(ucapan("你想吃什么？", "Nǐ xiǎng chī shénme?", "Kamu mau makan apa?")
               + '<div class="t">Siapkan 3 kata</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">'
               + "".join(f'<button class="kartu tengah" style="font:inherit;color:inherit;padding:12px 4px;cursor:pointer"><div class="zh" style="font-size:24px">{a}</div><div class="s">{b}</div><div style="font-weight:700;font-size:13px">{c}</div></button>'
                         for a, b, c in [("米饭", "mǐfàn", "nasi"), ("菜单", "càidān", "daftar menu"), ("好吃", "hǎochī", "enak")])
               + '</div><div class="kol2 bawah" style="grid-template-columns:1fr 1.35fr">' + tombol("Latih dulu", "Materi", "") + tombol("Mulai ngobrol", "Telepon", "utama", "video") + "</div>"))

layar("Materi", "Kata baru", panggung("kedai", 380, atas_maju("Kedai", 20, "1 dari 5") + orang(h("kucing", 196, True), 76))
      + lembar('<div class="s">Dengarkan, lalu tirukan</div>' + ucapan("米饭", "mǐfàn", "nasi", 46)
               + '<div class="kartu"><div class="zh" style="font-size:20px">我要米饭。</div><div class="s">Wǒ yào mǐfàn. Aku mau nasi.</div></div>'
               + tombol("Lanjutkan", "Pilih", "utama bawah")))

layar("Pilih", "Memilih arti", panggung("kedai", 340, atas_maju("Kedai", 40, "2 dari 5") + orang(h("kucing", 172, True), 76))
      + lembar(f'<div class="antar"><div><div class="zh" style="font-size:40px">菜单</div><div style="font-weight:600;color:{TEAL}">càidān</div></div>{tombol_ikon("suara", "Dengarkan", "ikon garis")}</div>'
               '<div class="t">Mimi bilang apa?</div>' + opsi("A", "Nasi") + opsi("B", "Daftar menu", True) + opsi("C", "Teh panas") + tombol("Periksa jawaban", "Salah", "utama bawah")))

layar("Salah", "Jawaban belum tepat", panggung("kedai", 380, atas_maju("Kedai", 40, "2 dari 5") + orang(h("kucing", 200), 76))
      + lembar(pesan_kosong("awas", "#F6DDD5", "Belum tepat", "Jawabannya daftar menu. Kata ini akan muncul lagi nanti")
               + '<div class="kartu">' + ucapan("菜单", "càidān", "daftar menu", 28) + "</div>" + tombol("Lanjutkan", "Susun", "utama bawah")))

keping = lambda t: f'<button class="tmb zh" style="min-height:52px;font-size:24px;font-weight:600">{t}</button>'
layar("Susun", "Menyusun kalimat", panggung("kedai", 330, atas_maju("Kedai", 60, "3 dari 5") + orang(h("kucing", 164), 76))
      + lembar('<div><h1 class="h" style="font-size:21px">Pesan nasi ke Mimi</h1><div class="s">Susun kalimatnya: aku mau nasi</div></div>'
               '<div class="br" style="min-height:76px;border-bottom:2px solid #C5D0CD">' + keping("我") + keping("要") + "</div>"
               '<div class="br" style="justify-content:center;flex-wrap:wrap">' + keping("米饭") + keping("很") + keping("好") + "</div>" + tombol("Periksa jawaban", "Bicara", "utama bawah")))

gelombang = '<div class="gelombang" aria-hidden="true">' + "".join(f'<i style="animation-delay:-{n * .13:.2f}s"></i>' for n in range(11)) + "</div>"
layar("Bicara", "Latihan bicara", panggung("kedai", 350, atas_maju("Kedai", 80, "4 dari 5") + orang(h("kucing", 180), 76))
      + lembar(ucapan("我要米饭。", "Wǒ yào mǐfàn", "Aku mau nasi")
               + f'<div class="bawah" style="display:flex;flex-direction:column;align-items:center;gap:10px">{gelombang}<button class="mik cincin" aria-label="Selesai bicara">{i("mik", 34)}</button>'
               '<div class="tengah"><div class="t">Sedang mendengarkan</div><div class="s">Ketuk tombol kalau sudah selesai</div></div>' + tombol("Lewati latihan ini", "Tulis", "teks") + "</div>"))

kanvas = ('<svg class="kartu" style="align-self:center;padding:0;flex:none" width="300" height="300" viewBox="0 0 340 340" role="img" aria-label="Kanvas menulis huruf ren">'
          '<path d="M170 8v324M8 170h324M14 14l312 312M326 14L14 326" stroke="#D5DEDB" stroke-width="1.5" stroke-dasharray="5 8"/>'
          '<path d="M180 60q-10 130-110 220M172 150q34 90 112 120" fill="none" stroke="#DCE5E2" stroke-width="28" stroke-linecap="round"/>'
          f'<path d="M180 60q-10 130-110 220" fill="none" stroke="{TINTA}" stroke-width="20" stroke-linecap="round"/><circle class="pendar" cx="172" cy="150" r="22" fill="{EMAS}" opacity=".4"/><circle cx="172" cy="150" r="10" fill="{BATA}"/></svg>')
layar("Tulis", "Menulis huruf", f'<div style="position:relative;height:80px;flex:none">{atas("BukuSaku", "Menulis", tombol_ikon("suara", "Dengarkan", "ikon garis"))}</div>'
      + '<div class="lembar" style="margin-top:0;border-radius:0;gap:12px"><div class="antar"><div><div class="zh" style="font-size:36px">人</div></div>'
        f'<div style="flex:1"><div style="font-weight:700;color:{TEAL}">rén</div><div class="s">orang</div></div>{h("katak", 76)}</div>' + kanvas
      + '<div class="s tengah">Goresan 2 dari 2, mulai dari titik merah</div><div class="kol2 bawah"><button class="tmb">Lihat contoh</button>' + tombol("Selesai", "Nada") + "</div></div>")

nada = lambda garis, label: (f'<button class="kartu tengah" style="font:inherit;color:inherit;font-weight:700;cursor:pointer"><svg width="90" height="54" viewBox="0 0 90 54" aria-hidden="true"><path d="{garis}" fill="none" stroke="{TEAL}" stroke-width="5" stroke-linecap="round"/></svg><div>{label}</div></button>')
layar("Nada", "Tebak nada", panggung("taman", 390, atas_maju("Sekolah", 50, "3 dari 6") + orang(h("pipit", 190, True), 26))
      + lembar(f'<div class="antar"><h1 class="h" style="font-size:21px">Nada yang mana?</h1>{tombol_ikon("suara", "Putar lagi", "ikon garis")}</div>'
               '<div class="kol2">' + nada("M12 16h66", "1, datar") + nada("M14 44L76 10", "2, naik") + nada("M10 18q30 50 46 22t24-28", "3, turun naik") + nada("M14 10L76 44", "4, turun") + "</div>"))

angka = lambda n, t: f'<div class="kartu tengah" style="padding:10px"><div style="font-weight:800;font-size:22px">{n}</div><div class="s">{t}</div></div>'
layar("Hasil", "Latihan selesai", panggung("kedai", 320, orang(h("kucing", 180) + h("panda", 130, tunda=1.2), 76))
      + lembar('<div><h1 class="h">Pesananmu dipahami Mimi</h1><div class="s">Latihan di Kedai Mimi selesai</div></div>'
               '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + angka("3", "kata baru") + angka("4/5", "tepat") + angka("3:12", "menit") + "</div>"
               f'<div class="kartu" style="padding:4px 14px"><div class="baris" style="min-height:54px"><div class="zh" style="font-size:19px;flex:1">米饭、菜单、好吃</div></div>'
               f'<div class="baris" style="min-height:54px"><div style="flex:1"><div class="t">Perlu diulang</div><div class="s">服务员 fúwùyuán, pelayan</div></div>{tombol_ikon("suara", "Dengarkan", "ikon garis")}</div></div>'
               + tombol("Kembali ke kota", "Main", "utama bawah")))

layar("Telepon", "Panggilan masuk", panggung("malam", 844, '<div class="tengah" style="position:absolute;left:0;right:0;top:96px;color:#FFFFFF"><h1 class="h" style="font-size:34px">Mimi</h1><div>Panggilan video dari Kedai Mimi</div></div>'
      f'<div style="position:absolute;left:75px;top:220px;width:240px;height:240px;border-radius:120px;background:#1F4B4F;display:flex;align-items:flex-end;justify-content:center;overflow:hidden">{h("kucing", 220, True)}</div>'
      '<div style="position:absolute;left:0;right:0;bottom:200px;display:flex;justify-content:center;gap:96px;color:#FFFFFF;font-weight:700;font-size:13px">'
      f'<a href="Kedai.dc.html" class="tengah" style="color:#FFFFFF"><span class="mik" style="background:#B4533C;margin-bottom:8px;width:72px;height:72px;border-radius:36px">{i("tutup", 30)}</span>Nanti</a>'
      f'<a href="Memuat.dc.html" class="tengah" style="color:#FFFFFF"><span class="mik cincin" style="background:#2E8B6C;margin-bottom:8px;width:72px;height:72px;border-radius:36px">{i("video", 30)}</span>Angkat</a></div>'))

layar("Memuat", "Menyambungkan (memuat)", panggung("kedai", 440, atas("Kedai", "Kedai Mimi") + orang('<div style="opacity:.55">' + h("kucing", 240) + "</div>", 76))
      + lembar(f'<div class="br" role="status"><svg class="putar" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11" fill="none" stroke="#DDE4E2" stroke-width="4"/><path d="M14 3a11 11 0 0 1 11 11" fill="none" stroke="{TEAL}" stroke-width="4" stroke-linecap="round"/></svg>'
               '<div><div class="t">Menyambungkan ke Mimi</div><div class="s">Menyiapkan suara, biasanya beberapa detik</div></div></div>'
               + '<div style="display:flex;flex-direction:column;gap:10px" aria-hidden="true"><div class="pendar" style="height:30px;width:70%;border-radius:8px;background:#C9D6D3"></div><div class="pendar" style="height:14px;width:50%;border-radius:7px;background:#C9D6D3"></div></div>'
               + tombol("Batalkan panggilan", "Kedai", "bawah") + tombol("Buka percakapan", "Ngobrol", "teks")))

layar("Ngobrol", "Ngobrol", panggung("kedai", 420, atas("Keluar", "00:24", tombol_ikon("suara", "Ulangi suara")) + orang(h("kucing", 246, True), 76))
      + lembar(ucapan("你想吃什么？", "Nǐ xiǎng chī shénme?", "Kamu mau makan apa?")
               + '<div style="align-self:flex-end;background:#E3EFEC;border-radius:16px 16px 4px 16px;padding:8px 14px"><span class="zh" style="font-size:18px">我要米饭！</span></div>'
               f'<div class="bawah" style="display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center"><button class="tmb">Pelankan</button><button class="mik" aria-label="Ketuk untuk bicara">{i("mik", 34)}</button><button class="tmb">Ketik</button></div>'
               '<div class="s tengah">Ketuk untuk bicara, ketuk lagi kalau selesai</div>' + tombol("Akhiri percakapan", "Hasil", "teks")))

layar("Menyimak", "Menyimak", panggung("taman", 320, atas("Main", "Percakapan 1 dari 4") + orang(h("kelinci", 156, True) + h("beruang", 162, tunda=1.6), 26, 30))
      + lembar(f'<div class="kartu br"><button class="mik" style="width:52px;height:52px;border-radius:26px" aria-label="Putar percakapan">{i("putar", 24)}</button><div style="flex:1"><div class="t">Lili dan Bobo di taman</div><div class="s">0:18, bisa diputar ulang</div></div></div>'
               '<h1 class="h" style="font-size:21px">Lili mau ke mana?</h1>' + opsi("A", "Ke sekolah") + opsi("B", "Ke pasar") + opsi("C", "Pulang") + tombol("Periksa jawaban", "Main", "utama bawah")))

cerita = lambda judul, ket, a, warna: baris("Nonton", avatar(a, warna, 60), judul, ket, i("putar", 20))
layar("Bioskop", "Cerita", panggung("bioskop", 300, '<div class="tengah" style="position:absolute;left:0;right:0;top:112px"><h1 class="h">Bioskop Nana</h1><div class="s">4 cerita pendek</div></div>' + orang(h("pinguin", 108), 24))
      + lembar('<div>' + cerita("Pesanan tertukar", "3 menit, mudah", "kucing", "#F1DCC6") + cerita("Hujan di taman", "4 menit, mudah", "kelinci", "#F0D6CD")
               + cerita("Kado untuk Bobo", "5 menit, sedang", "beruang", "#D5E2EC") + cerita("Kelas yang ribut", "4 menit, sedang", "kura", "#D3E3D4") + "</div>") + nav("Video Call"))

layar("Nonton", "Menonton cerita", panggung("kedai", 470, atas("Bioskop", "Pesanan tertukar") + orang(h("kucing", 220, True) + h("monyet", 200, tunda=1.4), 76, 10))
      + lembar('<div class="maju" style="background:#DDE4E2;flex:none" role="progressbar" aria-label="Kemajuan cerita" aria-valuenow="45" aria-valuemin="0" aria-valuemax="100"><i style="width:45%"></i></div>'
               f'<div class="tengah"><div class="zh" style="font-size:28px">这不是我的菜！</div><div style="font-weight:600;color:{TEAL}">Zhè bú shì wǒ de cài!</div><div class="s">Ini bukan pesananku!</div></div>'
               f'<div class="br bawah" style="justify-content:center;gap:28px">{tombol_ikon("suara", "Ulangi kalimat", "ikon garis")}<button class="mik" aria-label="Putar">{i("putar", 30)}</button>{tombol_ikon("simpan", "Simpan kalimat", "ikon garis")}</div>'))

cari = f'<label class="kartu br" style="padding:0 14px;min-height:50px;flex:none">{i("cari", 20)}<input style="border:0;outline:0;flex:1;min-width:0;font:inherit;background:transparent" aria-label="Cari kata" placeholder="Cari kata atau huruf"></label>'
menu = lambda judul, ket, ke, a, warna: baris(ke, avatar(a, warna, 48), judul, ket)
layar("BukuSaku", "Buku saku", panggung("pustaka", 240, '<div style="position:absolute;left:0;right:0;bottom:26px;display:flex;justify-content:center">' + h("panda", 150) + "</div>")
      + lembar('<h1 class="h">Kamus</h1>' + cari + '<div>' + menu("Kebun kata", "12 kata perlu diulang", "Kebun", "kelinci", "#F0D6CD") + menu("Menulis", "Latih urutan goresan", "Tulis", "katak", "#DCD7EA")
               + menu("Menyimak", "Percakapan pendek", "Menyimak", "pipit", "#F6E3C2") + menu("Tes penempatan", "Cari titik mulaimu", "Ujian", "kura", "#D3E3D4") + "</div>") + nav("Kamus"))

layar("Kosong", "Buku saku (kosong)", panggung("pustaka", 330, '<div style="position:absolute;left:0;right:0;bottom:26px;display:flex;justify-content:center">' + h("panda", 180) + "</div>")
      + lembar(pesan_kosong("buku", "#DDEBE8", "Belum ada kata tersimpan", "Kata yang kamu simpan saat ngobrol atau menonton akan muncul di sini")
               + tombol("Mulai ngobrol", "Kedai", "utama bawah", "video") + tombol("Cari di kamus", "BukuSaku", "teks")) + nav("Kamus"))

layar("Kata", "Detail kata", panggung("pustaka", 300, atas("BukuSaku", "Kamus") + '<div style="position:absolute;left:0;right:0;bottom:26px;display:flex;justify-content:center">' + h("beruang", 170, True) + "</div>")
      + lembar(ucapan("朋友", "péngyou", "teman", 48) + '<div class="kartu"><div class="zh" style="font-size:20px">他是我的朋友。</div><div class="s">Tā shì wǒ de péngyou. Dia temanku.</div></div>'
               '<div class="kol2"><div class="kartu br"><span class="zh" style="font-size:32px">朋</span><span class="s">sahabat</span></div><div class="kartu br"><span class="zh" style="font-size:32px">友</span><span class="s">kawan</span></div></div>'
               + tombol("Simpan kata", "Kebun", "utama bawah", "simpan")))


def pot(tahap, hz):
    daun = {0: '<path d="M30 46V34M30 38q-12-1-14-11q12-1 14 11" fill="#6E9F68"/>', 1: '<path d="M30 46V22M30 36q-15-1-18-15q16-1 18 15M30 28q13-1 18-15q-16-1-18 15" fill="#6E9F68"/>',
            2: '<path d="M30 46V22M30 40q-13 0-17-11q13-2 17 11" fill="#6E9F68"/><circle cx="30" cy="17" r="11" fill="#C4513A"/><circle cx="30" cy="17" r="4.5" fill="#F0BC64"/>'}[tahap]
    status = ["Haus", "Tumbuh", "Hafal"][tahap]
    return (f'<div class="kartu tengah" style="padding:8px"><svg class="ayun" style="animation-delay:-{tahap}s" width="60" height="54" viewBox="0 0 60 54" aria-hidden="true"><g stroke="#4F7F52" stroke-width="2">{daun}</g>'
            f'<path d="M16 44h28l-4 10H20z" fill="#B4724C"/></svg><div class="zh" style="font-size:19px">{hz}</div><div class="s">{status}</div></div>')


layar("Kebun", "Kebun kata", panggung("kebun", 290, atas("BukuSaku", "Kebun kata") + orang(h("kelinci", 156), 30))
      + lembar('<div><h1 class="h">12 kata perlu diulang</h1><div class="s">Kata yang lama tidak dilatih akan layu</div></div>'
               '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + pot(2, "你好") + pot(1, "米饭") + pot(0, "服务员") + pot(2, "朋友") + pot(0, "便宜") + pot(1, "喜欢") + "</div>"
               + tombol("Ulangi 12 kata", "Pilih", "utama bawah")))

layar("Ujian", "Tes penempatan", panggung("kelas", 340, atas_maju("BukuSaku", 27, "4 dari 15") + '<div style="position:absolute;right:8px;bottom:34px">' + h("kura", 170, True) + "</div>")
      + lembar(ucapan("你叫什么名字？", "Nǐ jiào shénme míngzi?", "Pilih artinya", 28) + opsi("A", "Siapa namamu?") + opsi("B", "Kamu dari mana?") + opsi("C", "Berapa umurmu?")
               + tombol("Periksa jawaban", "Sekolah", "utama bawah")))

atur = lambda a, b: f'<button class="baris" style="border:0;border-bottom:1px solid #E4E9E7;background:transparent;font:inherit;color:inherit;min-height:48px;padding:0;cursor:pointer;text-align:left"><span style="flex:1;font-weight:600">{a}</span><span class="s">{b}</span><span style="color:{REDUP}">{i("kanan", 18)}</span></button>'
teman = lambda a, nama, warna: f'<div class="tengah" style="flex:none">{avatar(a, warna, 50)}<div class="s" style="margin-top:4px">{nama}</div></div>'
layar("Album", "Saya", '<div class="lembar" style="margin-top:0;border-radius:0;padding-top:28px"><h1 class="h">Profil</h1>'
      '<div><div class="antar"><div class="t">Teman yang sudah kenal</div><div class="s">6 dari 8</div></div><div class="antar" style="margin-top:10px;gap:6px">'
      + teman("kucing", "Mimi", "#F1DCC6") + teman("kura", "Kuku", "#D3E3D4") + teman("kelinci", "Lili", "#F0D6CD") + teman("beruang", "Bobo", "#D5E2EC") + teman("panda", "Panda", "#D6E6E6") + teman("katak", "Koko", "#DCD7EA") + "</div></div>"
      '<div style="display:flex;flex-direction:column">' + atur("Bahasa yang dipelajari", "Mandarin") + atur("Bahasa tampilan", "Indonesia") + atur("Cara belajar", "Pakai suara") + atur("Pengingat", "Sore hari")
      + atur("Cadangan data", "Unduh atau pulihkan") + atur("Akun", "Kelola") + "</div>" + tombol("Keluar dari akun", "Masuk", "teks bawah") + "</div>" + nav("Profil"))

layar("MikTutup", "Mikrofon ditolak (error)", panggung("kedai", 390, atas("Kedai", "Kedai Mimi") + orang(h("kucing", 204), 76))
      + lembar('<div role="alert">' + pesan_kosong("mikmati", "#F6DDD5", "Mikrofon belum diizinkan", "Izinkan mikrofon di pengaturan browser, atau lanjut dengan mengetik") + "</div>"
               + '<ol class="s" style="margin:0;padding-left:20px"><li>Buka ikon di sebelah alamat situs</li><li>Pilih Mikrofon, lalu Izinkan</li></ol>'
               + tombol("Coba lagi", "Ngobrol", "utama bawah") + tombol("Lanjut dengan mengetik", "Ngobrol", "")))

layar("Offline", "Tidak ada koneksi (error)", panggung("malam", 440, orang(h("monyet", 220), 24))
      + lembar('<div role="alert">' + pesan_kosong("sinyal", "#F6DDD5", "Koneksi terputus", "Percakapan butuh internet. Kemajuanmu sudah tersimpan") + "</div>"
               + tombol("Sambungkan lagi", "Memuat", "utama bawah") + tombol("Ulangi kata tanpa internet", "Kebun", "")))

layar("Keluar", "Keluar latihan (peringatan)", panggung("kedai", 420, orang(h("kucing", 246), 76)) + lembar('<div class="t">Percakapan dengan Mimi</div>')
      + '<div style="position:absolute;inset:0;background:rgba(12,36,39,.55);z-index:5;display:flex;align-items:flex-end"><div role="alertdialog" aria-labelledby="keluar-judul" style="background:#FBFBF9;border-radius:24px 24px 0 0;padding:24px 20px 24px;width:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:12px">'
        '<h1 class="h" id="keluar-judul" style="font-size:21px">Akhiri percakapan sekarang?</h1><div class="s">Percakapan ini belum selesai, jadi stiker Mimi belum didapat. Kata yang sudah dilatih tetap tersimpan</div>'
        + tombol("Lanjut ngobrol", "Ngobrol") + tombol("Akhiri percakapan", "Kedai", "") + "</div></div>")

layar("Nyasar", "Halaman tidak ditemukan", panggung("kota", 500, orang(h("monyet", 190), 58))
      + lembar(pesan_kosong("awas", "#F6E3C2", "Halaman ini tidak ada", "Alamatnya mungkin salah atau sudah dipindahkan") + tombol("Kembali ke kota", "Main", "utama bawah")))


# ---------- modul belajar ----------
def bar(persen):
    return f'<div style="height:6px;border-radius:3px;background:#E4E9E7;margin-top:6px;overflow:hidden" aria-hidden="true"><div style="height:6px;width:{persen}%;background:{TEAL};border-radius:3px"></div></div>'


def tingkat(ke, a, warna, judul, ket, persen, kunci=False):
    kanan = i("kunci", 20) if kunci else i("kanan", 20)
    return (f'<a class="baris" href="{ke}.dc.html">{avatar(a, warna, 46)}<div style="flex:1"><div class="t">{judul}</div><div class="s">{ket}</div>{"" if kunci else bar(persen)}</div>'
            f'<span style="color:{REDUP}">{kanan}</span></a>')


def lanjut(hz, judul, ket, ke):
    return (f'<div class="kartu" style="flex:none"><div class="br"><div class="foto zh" style="width:56px;height:56px;align-items:center;background:#E7F0EC;font-size:21px">{hz}</div>'
            f'<div style="flex:1"><div class="t">{judul}</div><div class="s">{ket}</div></div></div><div style="margin-top:12px">{tombol("Lanjutkan pelajaran", ke)}</div></div>')


def pintas(ke, ik, label):
    return f'<a class="tengah" href="{ke}.dc.html" style="display:flex;flex-direction:column;align-items:center;gap:6px;min-height:68px"><span class="ikon garis" style="color:{TEAL}">{i(ik)}</span><span style="font-size:12px;font-weight:600">{label}</span></a>'


def kepala_belajar(bahasa):
    return (f'<div class="atas"><h1 class="pil" style="margin:0;font-size:18px;font-weight:800">Belajar</h1><button class="pil" aria-label="Ganti bahasa yang dipelajari">{bahasa} {i("bawah", 16)}</button></div>'
            '<div style="position:absolute;left:0;right:0;bottom:34px;display:flex;justify-content:center;gap:18px;align-items:flex-end">' + h("kura", 72, tunda=1) + h("kucing", 84) + h("monyet", 74, tunda=2) + "</div>")


latihan = ('<div><div class="t" style="margin-bottom:8px">Latihan tambahan</div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">'
           + pintas("Menyimak", "suara", "Menyimak") + pintas("Nada", "nada", "Nada") + pintas("Kebun", "kartu", "Ulang 12") + pintas("Salah", "awas", "Salah 5") + "</div></div>")

layar("Modul", "Belajar (Mandarin)", panggung("taman", 200, kepala_belajar("Mandarin"))
      + lembar('<div class="antar"><div class="s">Hari ini 20 dari 30 poin</div><div class="s">4 hari beruntun</div></div>'
               + lanjut("你好", "Kosakata 3", "Unit 1, Halo! Salam dan sapaan", "Mulai") + latihan + "<div>"
               + tingkat("Sekolah", "kura", "#D3E3D4", "Fondasi", "Sekolah Kuku, 13 dari 13 pelajaran", 100)
               + tingkat("Bagian", "kucing", "#F1DCC6", "Percakapan dasar", "Kedai Mimi, 2 dari 107", 4)
               + tingkat("Bagian", "monyet", "#F6E3C2", "Kehidupan sehari-hari", "Pasar Momo, 113 pelajaran", 0, True)
               + tingkat("Bagian", "kelinci", "#F0D6CD", "Percakapan lanjutan", "Taman Lili, 107 pelajaran", 0, True)
               + tingkat("Bagian", "beruang", "#D5E2EC", "Mahir bercakap", "Rumah Bobo, 64 pelajaran", 0, True)
               + tingkat("Bagian", "katak", "#DCD7EA", "HSK 4", "Panggung Koko, 230 pelajaran", 0, True)
               + "</div>" + tombol("Tes penempatan", "Ujian", "teks")) + nav("Belajar"))

layar("ModulJepang", "Belajar (Jepang, per level)", panggung("taman", 200, kepala_belajar("Jepang"))
      + lembar(lanjut("あ", "Hiragana: あ sampai そ", "Kana, pelajaran 2", "Mulai") + "<div>"
               + tingkat("Sekolah", "kura", "#D3E3D4", "Kana", "Dasar, 1 dari 60 pelajaran", 3)
               + tingkat("Bagian", "kucing", "#F1DCC6", "N5", "29 unit, 147 pelajaran", 0, True)
               + tingkat("Bagian", "monyet", "#F6E3C2", "N4", "28 unit, 140 pelajaran", 0, True)
               + tingkat("Bagian", "kelinci", "#F0D6CD", "N3", "52 unit, 260 pelajaran", 0, True)
               + tingkat("Bagian", "beruang", "#D5E2EC", "N2", "60 unit, 300 pelajaran", 0, True)
               + tingkat("Bagian", "katak", "#DCD7EA", "N1", "40 unit, 200 pelajaran", 0, True) + "</div>") + nav("Belajar"))


def unit(no, hz, judul, ket, persen, ke="Unit", kunci=False):
    gambar = f'<div class="foto zh" style="width:48px;height:48px;align-items:center;background:{"#EEF1F0" if kunci else "#E7F0EC"};font-size:19px">{hz}</div>'
    return (f'<a class="baris" href="{ke}.dc.html">{gambar}<div style="flex:1;padding:8px 0"><div class="t">{judul}</div><div class="s">{no}, {ket}</div>{"" if kunci else bar(persen)}</div>'
            f'<span style="color:{REDUP}">{i("kunci" if kunci else "kanan", 20)}</span></a>')


layar("Sekolah", "Tingkat: Fondasi", panggung("kelas", 290, atas("Modul", "Sekolah Kuku") + '<div style="position:absolute;right:8px;bottom:34px">' + h("kura", 150, True) + "</div>")
      + lembar('<div><h1 class="h">Fondasi</h1><div class="s">Pinyin, nada, Hanzi, dan angka</div></div><div>'
               + unit("Unit 1", "bā", "Bunyi Mandarin: pinyin", "selesai", 100) + unit("Unit 2", "mǎ", "Empat nada", "selesai", 100)
               + unit("Unit 3", "人", "Mengenal Hanzi", "selesai", 100) + unit("Unit 4", "三", "Angka", "selesai", 100) + "</div>") + nav("Belajar"))

layar("Bagian", "Tingkat: Percakapan dasar", panggung("kedai", 290, atas("Modul", "Kedai Mimi") + orang(h("kucing", 150, True), 76))
      + lembar('<div><h1 class="h">Percakapan dasar</h1><div class="s">Ikuti kisah Andi, mahasiswa yang baru tiba di Beijing</div></div><div>'
               + unit("Unit 1", "你好", "Halo! Salam dan sapaan", "2 dari 12", 17) + unit("Unit 2", "名字", "Siapa namamu?", "10 pelajaran", 0, kunci=True)
               + unit("Unit 3", "国", "Dari mana asalmu?", "11 pelajaran", 0, kunci=True) + unit("Unit 4", "家", "Keluargaku", "9 pelajaran", 0, kunci=True)
               + unit("Unit 5", "岁", "Umur dan ulang tahun", "11 pelajaran", 0, kunci=True) + "</div>"
               + tombol("Mulai dari bagian ini", "Keluar", "")) + nav("Belajar"))


def pel(judul, ket, status):
    tanda = {"selesai": f'<span style="width:28px;height:28px;border-radius:14px;background:{TEAL};color:#FFFFFF;display:flex;align-items:center;justify-content:center;flex:none">{i("benar", 16)}</span>',
             "kini": f'<span style="width:28px;height:28px;border-radius:14px;border:3px solid {EMAS};box-sizing:border-box;flex:none"></span>',
             "nanti": '<span style="width:28px;height:28px;border-radius:14px;border:1.5px solid #C5D0CD;box-sizing:border-box;flex:none"></span>'}[status]
    label = {"selesai": "Selesai", "kini": "Sekarang", "nanti": ""}[status]
    return f'<a class="baris" href="Mulai.dc.html" style="min-height:58px">{tanda}<div style="flex:1"><div class="t">{judul}</div><div class="s">{ket}</div></div><span class="s" style="font-weight:700">{label}</span></a>'


kepala_unit = (f'<div style="flex:none;background:#1F4B4F;color:#FFFFFF;padding:18px 16px 44px"><div class="antar">{tautan_ikon("Bagian", "kembali", "Kembali")}<a class="pil" href="Panduan.dc.html">{i("buku", 18)} Panduan unit</a></div>'
               '<div class="br" style="margin-top:14px;gap:16px"><div class="zh" style="font-size:44px">你好</div><div><h1 class="h" style="color:#FFFFFF;font-size:21px">Halo! Salam dan sapaan</h1><div style="font-size:13px;opacity:.85">Unit 1, 2 dari 12 pelajaran</div></div></div></div>')
isi_unit = ('<div>' + pel("Kosakata 1", "你、好、我", "selesai") + pel("Kosakata 2", "呢、也、老师", "selesai") + pel("Kosakata 3", "晚、了、没关系", "kini")
            + pel("Kosakata 4", "见、你们、我们", "nanti") + pel("Percakapan 1", "Di depan asrama, pagi hari", "nanti") + pel("Percakapan 2", "Di kelas, bertemu guru", "nanti")
            + pel("Percakapan 3", "Pulang kuliah", "nanti") + pel("Tata bahasa 1", "Kata ganti orang", "nanti") + "</div>")
layar("Unit", "Unit: daftar pelajaran", kepala_unit + lembar(isi_unit) + f'<div style="padding:12px 20px 18px;border-top:1px solid #E4E9E7;background:#FBFBF9;position:relative;z-index:4">{tombol("Lanjutkan pelajaran", "Mulai")}</div>')

layar("Mulai", "Mulai pelajaran", kepala_unit + lembar(isi_unit)
      + '<div style="position:absolute;inset:0;background:rgba(12,36,39,.55);z-index:5;display:flex;align-items:flex-end"><div role="dialog" aria-labelledby="mulai-judul" style="background:#FBFBF9;border-radius:24px 24px 0 0;width:100%;box-sizing:border-box;padding:0 20px 24px;display:flex;flex-direction:column;gap:14px">'
      + f'<div style="display:flex;justify-content:center;height:96px;margin-top:16px">{h("kucing", 100, True)}</div>'
      + '<div class="antar"><div><h1 class="h" id="mulai-judul">Kosakata 3</h1><div class="s">12 soal, sekitar 4 menit</div></div>' + tautan_ikon("Unit", "tutup", "Tutup") + "</div>"
      + '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">'
      + "".join(f'<div class="kartu tengah" style="padding:10px 4px"><div class="zh" style="font-size:24px">{a}</div><div class="s">{b}</div></div>' for a, b in [("晚", "wǎn"), ("了", "le"), ("请", "qǐng")])
      + "</div>" + tombol("Mulai pelajaran", "Materi") + "</div></div>")

layar("Panduan", "Panduan unit", atas("Unit", "Panduan unit") + '<div class="lembar" style="margin-top:0;border-radius:0;padding-top:80px">'
      '<div><h1 class="h">Tujuan unit ini</h1><ul style="margin:10px 0 0;padding-left:20px;line-height:1.7"><li>Menyapa secara formal dan santai</li><li>Menanyakan kabar dan menjawabnya</li><li>Bilang terima kasih, maaf, dan sampai jumpa</li><li>Memakai kata ganti orang</li></ul></div>'
      '<div><h2 class="h" style="font-size:19px">Kata ganti orang</h2><div class="s" style="margin:4px 0 8px">Tambahkan 们 (men) untuk bentuk jamak</div>'
      + "".join(f'<div class="baris" style="min-height:58px"><span class="zh" style="font-size:24px;width:52px">{a}</span><div style="flex:1"><div style="font-weight:700;color:{TEAL}">{b}</div><div class="s">{c}</div></div>{tombol_ikon("suara", "Dengarkan " + b, "ikon garis")}</div>'
                for a, b, c in [("我", "wǒ", "saya, jamaknya 我们"), ("你", "nǐ", "kamu, jamaknya 你们"), ("您", "nín", "Anda, lebih hormat"), ("他", "tā", "dia, jamaknya 他们")])
      + "</div>" + tombol("Mulai belajar", "Unit", "utama bawah") + "</div>")

# ---------- tulis berkas ----------
FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap">'
KEPALA = ('<!doctype html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n<title>{judul}</title>\n<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n'
          + FONT + '\n<style>{css}</style>\n</helmet>\n')
EKOR = ('\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props=\'{"$preview":{"width":390,"height":844}}\'>\nclass Component extends DCLogic {\n'
        'renderVals() { return {}; }\n}\n</script>\n</body>\n</html>\n')

if __name__ == "__main__":
    os.makedirs(AKAR + "/project-c", exist_ok=True)
    for berkas, judul, isi in LAYAR:
        halaman = KEPALA.replace("{judul}", judul).replace("{css}", CSS) + f'<div class="l">{isi}</div>' + EKOR
        assert "{{" not in halaman, berkas
        with open(f"{AKAR}/project-c/{berkas}.dc.html", "w") as f:
            f.write(halaman)
    with open(AKAR + "/pratinjau-c.html", "w") as f:
        f.write('<!doctype html><meta charset="utf-8">' + FONT + f'<style>{CSS}</style><div style="display:grid;grid-template-columns:repeat(6,390px);gap:20px;padding:10px">'
                + "".join(f'<div class="kotak"><p style="font:14px sans-serif;margin:4px">{n + 1}. {j}</p><div class="l">{isi}</div></div>' for n, (b, j, isi) in enumerate(LAYAR)) + "</div>")
    nama = {b for b, _, _ in LAYAR}
    import re
    putus = sorted({t for _, _, isi in LAYAR for t in re.findall(r'href="(\w+)\.dc\.html"', isi)} - nama)
    assert not putus, putus
    print(len(LAYAR), "layar C")
