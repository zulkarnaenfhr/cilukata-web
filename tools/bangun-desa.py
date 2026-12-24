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
    return "{\n" + "".join(f"  {k}: {json.dumps(s, ensure_ascii=False)},\n" for k, s in isi.items()) + "}"


baris = ["// Dibuat oleh `tools/bangun-desa.py`; jangan disunting langsung. Isinya SVG tetap (bukan dari materi)."]
baris.append(f"export const TINGGI_LATAR = {TINGGI_LATAR};")
baris.append(f"export const TOKOH = {peta({k: f(False) for k, f in v.TOKOH.items()})} as const;")
baris.append(f"export const TOKOH_BICARA: Readonly<Record<keyof typeof TOKOH, string>> = {peta({k: f(True) for k, f in v.TOKOH.items()})};")
baris.append(f"export const LATAR = {peta({k: f(TINGGI_LATAR) for k, f in v.LATAR.items()})} as const;")
with open(os.path.join(AKAR, "src/base/components/atoms/desa/desa.data.ts"), "w") as f:
    f.write("\n".join(baris) + "\n")
