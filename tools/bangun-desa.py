"""Menyalin gambar tokoh dan latar dari desain (docs/desain/v.py) ke aplikasi: python3 tools/bangun-desa.py"""
import json
import os
import sys

AKAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(AKAR, "docs", "desain"))
sys.dont_write_bytecode = True
import v  # noqa: E402

TINGGI_LATAR = 240


def peta(isi):
    return "{\n" + "".join(f"  {k if k.isidentifier() else json.dumps(k)}: {json.dumps(s, ensure_ascii=False)},\n" for k, s in isi.items()) + "}"


baris = ["// Dibuat oleh `tools/bangun-desa.py`; jangan disunting langsung. Isinya SVG tetap (bukan dari materi)."]
baris.append(f"export const TINGGI_LATAR = {TINGGI_LATAR};")
baris.append(f"export const TOKOH = {peta({k: f(False) for k, f in v.TOKOH.items()})} as const;")
baris.append(f"export const TOKOH_BICARA: Readonly<Record<keyof typeof TOKOH, string>> = {peta({k: f(True) for k, f in v.TOKOH.items()})};")
# Tinggi gambar tiap layar di desain. Dibuat terpisah per tinggi supaya matahari dan bulan tidak terpotong atau diperbesar.
TINGGI = dict(kota=[290, 320, 380, 400, 500], kedai=[290, 320, 380, 420, 440], kelas=[290, 320, 340, 380], taman=[200, 290, 320, 380, 390], pustaka=[300, 320, 330, 380], kebun=[290, 320, 380], malam=[440], bioskop=[290, 300, 320, 380])
latar = {k: f(TINGGI_LATAR) for k, f in v.LATAR.items()} | {f"{k}-{t}": v.LATAR[k](t) for k, ts in TINGGI.items() for t in ts}
baris.append(f"export const LATAR = {peta(latar)} as const;")
with open(os.path.join(AKAR, "src/base/components/atoms/desa/desa.data.ts"), "w") as f:
    f.write("\n".join(baris) + "\n")
