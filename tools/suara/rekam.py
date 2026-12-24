"""Merekam suara tokoh Video Call (Qwen3-TTS, Apache-2.0, jalan di Mac) ke public/suara/.

Pakai:
  REKAM_DAFTAR=/tmp/daftar.json npx vitest run src/service/rekaman.service.spec.ts
  ~/.cache/cilukata-suara/venv/bin/python tools/suara/rekam.py /tmp/daftar.json [jumlah]
Kalimat yang berkasnya sudah ada dilewati, jadi aman dihentikan dan diulang.
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np
from mlx_audio.tts.utils import load_model

# Bahasa Inggris direkam `rekam-inggris.mjs` (penutur asli).
# Mandarin: gaya ngobrol biasa (instruksi pelan membuatnya patah-patah).
# Jepang: tanpa instruksi; instruksi apa pun menambah bunyi seperti "haa..." atau tawa.
NGOBROL = {"Chinese": "用自然、亲切的语气说话，像朋友聊天一样，语速适中。",
           "Japanese": ""}
# Kalimat instruksi ini yang terukur paling pelan: sekitar 3 huruf Hanzi atau kana per detik.
PELAN = "Very slow speaking rate. Pause briefly between words. Articulate clearly."
# Teks sangat pendek dengan instruksi pelan jadi melantur (ketawa, bunyi diulang-ulang), jadi instruksinya lain.
SINGKAT = "Say it once, clearly, in a calm neutral voice. Read only the given word."
PEMBICARA = {"zh-w": "vivian", "zh-p": "dylan", "ja-w": "ono_anna", "ja-p": "uncle_fu"}
# Tokoh cerita Nonton (`en-sora`, `zh-kaito`, …).
for _b in ("zh", "en", "ja"):
    PEMBICARA.update({f"{_b}-sora": "ono_anna" if _b == "ja" else "vivian", f"{_b}-hana": "serena", f"{_b}-kaito": "ryan",
                      f"{_b}-kuroda": "uncle_fu", f"{_b}-mochi": "sohee"})
FOLDER = "public/suara"
DAFTAR = "src/base/constants/rekaman.json"
# Nama di Hugging Face, atau folder salinannya bila diunduh sendiri.
MODEL = os.environ.get("MODEL_SUARA", "mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit")


def batas_wajar(teks, bahasa):
    """Rentang lama yang masuk akal (detik): kurang berarti terburu-buru atau terpotong, lebih berarti mengulang-ulang."""
    if bahasa == "English":
        kata = len(teks.replace("-", " ").split())  # nomor telepon "oh-eight-one-two" = empat kata
        return kata / 4.5, 3 + kata * 0.9
    huruf = sum(c.isalnum() for c in teks)
    return huruf / 5, 3 + huruf * 0.6


def instruksi(teks, bahasa, gaya=None):
    pendek = len(teks.split()) <= 2 if bahasa == "English" else sum(c.isalnum() for c in teks) <= 4
    return SINGKAT if pendek else gaya or NGOBROL.get(bahasa, PELAN)


def rekam(model, x, tujuan):
    paling_cepat, paling_lama = batas_wajar(x["teks"], x["bahasa"])
    hasil_terbaik = None
    # Model mengeluarkan 12 potong per detik. Tanpa batas ini ia bisa melantur bermenit-menit, hasilnya pun dibuang.
    paling_potong = int(paling_lama * 12) + 25
    for percobaan in range(3):
        bunyi = []
        for hasil in model.generate_custom_voice(text=x["teks"], speaker=PEMBICARA[x["suara"]], language=x["bahasa"], instruct=instruksi(x["teks"], x["bahasa"], x.get("gaya")), temperature=0.8 - 0.2 * percobaan, max_tokens=paling_potong):
            laju = hasil.sample_rate
            bunyi.append(np.array(hasil.audio, dtype=np.float32))
        data = np.concatenate(bunyi)
        lama, puncak = len(data) / laju, float(np.abs(data).max())
        if puncak > 0.05 and 0.3 < lama <= paling_lama:
            # Simpan yang paling pelan; berhenti begitu cukup pelan.
            if hasil_terbaik is None or len(data) > len(hasil_terbaik):
                hasil_terbaik = data
            if lama >= paling_cepat:
                break
    if hasil_terbaik is None:
        return f"{lama:.1f} dtk, puncak {puncak:.2f}"
    data = hasil_terbaik * (0.9 / float(np.abs(hasil_terbaik).max()))  # volume sama rata
    data = np.concatenate([data, np.zeros(laju // 8, dtype=np.float32)])  # ujung tidak terasa terpotong
    with tempfile.NamedTemporaryFile(suffix=".wav") as t:
        with wave.open(t.name, "wb") as f:
            f.setnchannels(1)
            f.setsampwidth(2)
            f.setframerate(laju)
            f.writeframes((np.clip(data, -1, 1) * 32767).astype(np.int16).tobytes())
        subprocess.run(["afconvert", t.name, "-f", "m4af", "-d", "aac", "-b", "24000", tujuan], check=True)
    return None


def tulis_daftar(daftar):
    ada = sorted(x["kunci"] for x in daftar if os.path.exists(f"{FOLDER}/{x['kunci']}.m4a"))
    with open(DAFTAR, "w") as f:
        json.dump(ada, f, separators=(",", ":"))
    return len(ada)


daftar = json.load(open(sys.argv[1]))
os.makedirs(FOLDER, exist_ok=True)
# Yang rekamannya sengaja dibuang karena meragukan tidak direkam lagi.
LEWATI = "tools/suara/tanpa-rekaman.json"
lewati = set(json.load(open(LEWATI))) if os.path.exists(LEWATI) else set()
belum = [x for x in daftar if x["kunci"] not in lewati and x["suara"] in PEMBICARA and not os.path.exists(f"{FOLDER}/{x['kunci']}.m4a")]
if len(sys.argv) > 2:
    belum = belum[: int(sys.argv[2])]
model = load_model(MODEL)
gagal = []
for i, x in enumerate(belum, 1):
    alasan = rekam(model, x, f"{FOLDER}/{x['kunci']}.m4a")
    if alasan:
        gagal.append((x["teks"], alasan))
    if i % 50 == 0 or i == len(belum):
        print(f"{i}/{len(belum)} direkam, gagal {len(gagal)}", flush=True)
        tulis_daftar(daftar)
print("terdaftar", tulis_daftar(daftar), "dari", len(daftar))
for teks, alasan in gagal[:30]:
    print("GAGAL", alasan, teks)
