"""Mendengarkan ulang tiap rekaman dengan Whisper dan mencatat apa yang terdengar.

Pakai:
  ~/.cache/cilukata-suara/venv/bin/python tools/suara/periksa.py <daftar.json> <hasil.jsonl> [jumlah]
Berkas yang sudah tercatat (dengan ukuran sama) dilewati, jadi aman dihentikan dan diulang.
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np
from mlx_audio.stt.utils import load_model

MODEL = os.environ.get("MODEL_DENGAR", os.path.expanduser("~/.cache/cilukata-suara/whisper"))
BAHASA = {"Chinese": "zh", "English": "en", "Japanese": "ja"}


def bunyi(berkas):
    """Membaca m4a menjadi gelombang 16 kHz satu kanal."""
    with tempfile.NamedTemporaryFile(suffix=".wav") as t:
        subprocess.run(["afconvert", berkas, "-f", "WAVE", "-d", "LEI16@16000", "-c", "1", t.name], check=True)
        with wave.open(t.name, "rb") as f:
            return np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768


daftar = json.load(open(sys.argv[1]))
tercatat = {}
if os.path.exists(sys.argv[2]):
    for baris in open(sys.argv[2]):
        x = json.loads(baris)
        tercatat[x["kunci"]] = x["ukuran"]
belum = []
for x in daftar:
    berkas = f"public/suara/{x['kunci']}.m4a"
    if os.path.exists(berkas) and tercatat.get(x["kunci"]) != os.path.getsize(berkas):
        belum.append((x, berkas))
if len(sys.argv) > 3:
    belum = belum[: int(sys.argv[3])]
model = load_model(MODEL)
with open(sys.argv[2], "a") as keluar:
    for i, (x, berkas) in enumerate(belum, 1):
        data = bunyi(berkas)
        hasil = model.generate(data, language=BAHASA[x["bahasa"]], temperature=0.0, condition_on_previous_text=False)
        catatan = {"kunci": x["kunci"], "bahasa": x["bahasa"], "teks": x["teks"], "dengar": hasil.text.strip(),
                   "detik": round(len(data) / 16000, 2), "ukuran": os.path.getsize(berkas)}
        keluar.write(json.dumps(catatan, ensure_ascii=False) + "\n")
        if i % 100 == 0 or i == len(belum):
            keluar.flush()
            print(f"{i}/{len(belum)} diperiksa", flush=True)
