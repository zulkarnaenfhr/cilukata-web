#!/usr/bin/env python3
"""Memecah kamus aplikasi iOS (hanzi.sqlite, 52 MB) menjadi potongan JSON kecil di public/data/kamus/.

Repo iOS hanya dibaca. Hanya memakai pustaka bawaan Python. Jalankan:  npm run bangun-kamus
(opsi: --sumber <folder repo iOS>)

Isi hasil (bentuk baris dijelaskan di src/base/entity/kamus.model.ts):
  indeks.json       daftar isi: versi data, jumlah, dan kunci pertama tiap potongan
  py/NNN.json       kata menurut pinyin polos (pencarian pinyin dan awalan Hanzi)
  awal.json         aksara pertama kata -> potongan py yang memuatnya
  baris/NNN.json    kata menurut urutan keumuman (id), 1000 per berkas (hasil dari en/ dan isi/)
  id.json           kata yang punya arti Indonesia
  en/NNN.json       kata Inggris -> id kata (paling cocok dulu)
  isi/NNN.json      aksara -> id kata lain yang memuatnya
  huruf/NNN.json    keterangan dan goresan tiap aksara, menurut rentang kode aksara
  daftar-huruf.json aksara yang punya goresan, dan yang disembunyikan di Mode Anak
  kalimat.json      contoh kalimat
  ASAL.json         asal data

Daftar aman Mode Anak (kamus_anak.json) ditandai langsung di baris; bila daftar tidak cocok dengan basis data,
skrip berhenti (tidak pernah menghasilkan kamus anak yang terbuka).
"""
import argparse
import datetime
import hashlib
import json
import re
import shutil
import sqlite3
import subprocess
import sys
import zlib
from pathlib import Path

PROYEK = Path(__file__).resolve().parent.parent
SUMBER_BAWAAN = PROYEK.parent / "Mandarin"
TUJUAN = PROYEK / "public" / "data" / "kamus"
SUMBER_DB = "MandarinApp/Sources/Resources/hanzi.sqlite"
SUMBER_ANAK = "MandarinApp/Sources/Resources/kamus_anak.json"

# Batas ukuran potongan (byte).
BATAS_PY = 220 * 1024
BATAS_EN = 150 * 1024
BATAS_ISI = 150 * 1024
BATAS_HURUF = 250 * 1024
BARIS_PER_BERKAS = 1000
# Paling banyak id per kata Inggris dan per aksara (iOS menampilkan paling banyak 60 dan 40).
MAKS_ID = 60


def tulis(nama, data):
    """Menulis JSON ringkas ke folder tujuan."""
    jalur = TUJUAN / nama
    jalur.parent.mkdir(parents=True, exist_ok=True)
    jalur.write_text(ringkas(data), encoding="utf-8")


def ringkas(data):
    """JSON tanpa spasi, aksara ditulis apa adanya."""
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def besar(data):
    """Ukuran JSON ringkas dalam byte."""
    return len(ringkas(data).encode("utf-8"))


def potong(butir, batas):
    """Membagi daftar (ukuran, isi) menjadi potongan berurutan yang tiap potongannya tidak melewati batas."""
    potongan, sekarang, isi = [], [], 0
    for ukuran, nilai in butir:
        if sekarang and isi + ukuran > batas:
            potongan.append(sekarang)
            sekarang, isi = [], 0
        sekarang.append(nilai)
        isi += ukuran
    if sekarang:
        potongan.append(sekarang)
    return potongan


def han(c):
    """True bila aksara Han (sama dengan `adaHanzi` di aplikasi)."""
    return "\u4e00" <= c <= "\u9fff" or "\u3400" <= c <= "\u4dbf"


def kata_inggris(en):
    """Kata-kata di arti Inggris yang bisa dicari (dicocokkan dari awal kata, seperti iOS)."""
    bersih = re.sub(r"\[[^\]]*\]", " ", en.lower())
    return {t for t in re.split(r"[\s/;(),.:!?\"]+", bersih) if len(t) >= 2 and re.match(r"[a-z0-9]", t)}


def arti_persis(en):
    """Arti utuh (untuk mendahulukan kata yang artinya persis kata kunci atau "to kata kunci")."""
    return set(en.lower().replace("; ", "/").split("/"))


def baca_anak(berkas, db):
    """Membaca daftar aman dan memastikan cocok dengan basis data (aturan yang sama dengan `HanziDB.apply`)."""
    daftar = json.loads(berkas.read_text(encoding="utf-8"))
    total = db.execute("SELECT count(*) FROM words").fetchone()[0]
    if daftar["total"] != total:
        sys.exit(f"kamus_anak.json dibuat untuk {daftar['total']} kata, basis data punya {total}.")
    kata = {int(i): w for i, w in daftar["words"].items()}
    simp = dict(db.execute("SELECT id, simp FROM words"))
    huruf = {r[0] for r in db.execute("SELECT ch FROM chars")}
    if any(simp.get(i) != w["simp"] for i, w in kata.items()) or any(c not in huruf for c in daftar["chars"]):
        sys.exit("kamus_anak.json tidak cocok dengan basis data. Bangun ulang daftarnya di repo iOS.")
    return kata, daftar["chars"]


def baca_kata(db, anak):
    """Semua kata terurut menurut keumuman; id baru = urutannya. Mengembalikan (baris, pinyin polos, kunci urut isi)."""
    hasil = []
    kueri = "SELECT id, simp, trad, py, pyp, en, idn, cls, book, rank FROM words ORDER BY rank, id"
    for nomor, (asli, simp, trad, py, pyp, en, idn, cls, buku, rank) in enumerate(db.execute(kueri)):
        baris = [nomor, simp, "" if trad == simp else trad, py, en, idn or "", cls or "", 1 if buku else 0]
        if asli in anak:
            baris.append(anak[asli]["en"] if anak[asli]["en"] is not None else 0)
        hasil.append((baris, pyp, (-baris[7], rank, len(simp), nomor)))
    return hasil


def tulis_pinyin(kata):
    """py/ dan awal.json. Kata berpinyin polos sama selalu satu potongan."""
    urut = sorted(kata, key=lambda k: (k[1], k[0][0]))
    kelompok = []
    for baris, pyp, _ in urut:
        if not kelompok or kelompok[-1][0] != pyp:
            kelompok.append((pyp, []))
        kelompok[-1][1].append(baris)
    potongan = potong([(besar(g[1]), g) for g in kelompok], BATAS_PY)
    awal = {}
    kunci = []
    for i, p in enumerate(potongan):
        isi = [b for _, g in p for b in g]
        tulis(f"py/{i:03d}.json", isi)
        kunci.append(p[0][0])
        for b in isi:
            for w in (b[1], b[2]):
                if w and i not in awal.setdefault(w[0], []):
                    awal[w[0]].append(i)
    tulis("awal.json", dict(sorted(awal.items())))
    return kunci


def tulis_inggris(kata):
    """en/: daftar [kata, [id]] terurut."""
    daftar = {}
    persis = {}
    for baris, _, _ in kata:
        arti = arti_persis(baris[4])
        for t in kata_inggris(baris[4]):
            daftar.setdefault(t, []).append((0 if t in arti or f"to {t}" in arti else 1, baris[0]))
    for t, ids in daftar.items():
        persis[t] = [i for _, i in sorted(ids)[:MAKS_ID]]
    potongan = potong([(besar([t, persis[t]]) + 1, [t, persis[t]]) for t in sorted(persis)], BATAS_EN)
    for i, p in enumerate(potongan):
        tulis(f"en/{i:03d}.json", p)
    return [p[0][0] for p in potongan]


def tulis_isi(kata, huruf):
    """isi/: aksara -> id kata lain yang memuatnya (buku dulu, lalu yang umum, lalu yang pendek)."""
    daftar = {}
    for baris, _, urut in kata:
        for c in set(baris[1]):
            if (han(c) or c in huruf) and baris[1] != c:
                daftar.setdefault(c, []).append(urut)
    butir = []
    for c in sorted(daftar):
        ids = [u[3] for u in sorted(daftar[c])[:MAKS_ID]]
        butir.append((besar({c: ids}), (c, ids)))
    potongan = potong(butir, BATAS_ISI)
    for i, p in enumerate(potongan):
        tulis(f"isi/{i:03d}.json", dict(p))
    return [p[0][0] for p in potongan]


def rapatkan(path):
    """Membuang spasi yang tidak perlu dari path SVG ("M 1 2 Q 3 4" -> "M1 2Q3 4")."""
    return re.sub(r"\s*([MLQCZ])\s*", r"\1", path).strip()


def tulis_huruf(db, anak):
    """huruf/ (menurut rentang kode aksara) dan daftar-huruf.json."""
    butir = []
    for r in db.execute("SELECT ch, py, def, decomp, radical, etype, ehint, phon, sem, strokes, gfx FROM chars ORDER BY ch"):
        ch, gfx = r[0], json.loads(zlib.decompress(r[10], -15))
        median = ";".join(" ".join(f"{x:g},{y:g}" for x, y in g) for g in gfx["m"])
        baris = [x or "" for x in r[1:9]] + [r[9], [rapatkan(p) for p in gfx["s"]], median]
        if ch in anak:
            aturan = anak[ch]
            if aturan is None:
                baris.append(0)
            else:
                ganti = {}
                if "def" in aturan:
                    ganti["d"] = aturan["def"] or ""
                if "ehint" in aturan:
                    ganti["e"] = aturan["ehint"] or ""
                baris.append(ganti)
        butir.append((besar({ch: baris}), (ch, baris)))
    potongan = potong(butir, BATAS_HURUF)
    for i, p in enumerate(potongan):
        tulis(f"huruf/{i:03d}.json", dict(p))
    semua = "".join(c for p in potongan for c, _ in p)
    tulis("daftar-huruf.json", {"huruf": semua, "anakTersembunyi": "".join(sorted(c for c, a in anak.items() if a is None))})
    return [p[0][0] for p in potongan], len(semua)


def versi_data():
    """Hash isi semua potongan (nama dan isi, terurut)."""
    h = hashlib.sha256()
    for nama in sorted(p.relative_to(TUJUAN).as_posix() for p in TUJUAN.rglob("*.json")):
        if nama not in ("indeks.json", "ASAL.json"):
            h.update(nama.encode() + b"\0" + (TUJUAN / nama).read_bytes() + b"\0")
    return h.hexdigest()[:12]


def git(folder, *args):
    """Menjalankan perintah git baca-saja di repo sumber."""
    return subprocess.run(["git", "-C", str(folder), *args], capture_output=True, text=True, check=True).stdout.strip()


def utama():
    """Titik masuk."""
    arg = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    arg.add_argument("--sumber", type=Path, default=SUMBER_BAWAAN, help="folder repo iOS")
    sumber = arg.parse_args().sumber.resolve()
    berkas_db, berkas_anak = sumber / SUMBER_DB, sumber / SUMBER_ANAK
    if not berkas_db.is_file() or not berkas_anak.is_file():
        sys.exit(f"Sumber tidak ditemukan di {sumber}.")

    db = sqlite3.connect(f"{berkas_db.as_uri()}?mode=ro&immutable=1", uri=True)
    anak_kata, anak_huruf = baca_anak(berkas_anak, db)
    kata = baca_kata(db, anak_kata)

    shutil.rmtree(TUJUAN, ignore_errors=True)
    baris = [k[0] for k in kata]
    banyak_baris = 0
    for i in range(0, len(baris), BARIS_PER_BERKAS):
        tulis(f"baris/{banyak_baris:03d}.json", baris[i:i + BARIS_PER_BERKAS])
        banyak_baris += 1
    tulis("id.json", [b for b in baris if b[5]])
    kunci_py = tulis_pinyin(kata)
    kunci_en = tulis_inggris(kata)
    kunci_isi = tulis_isi(kata, {r[0] for r in db.execute("SELECT ch FROM chars")})
    kunci_huruf, banyak_huruf = tulis_huruf(db, anak_huruf)
    kalimat = [[i, hz, py or "", arti or ""] for i, hz, py, arti in db.execute("SELECT id, hz, py, idn FROM sentences ORDER BY id")]
    tulis("kalimat.json", kalimat)

    jumlah = {"kata": len(baris), "huruf": banyak_huruf, "kalimat": len(kalimat)}
    versi = versi_data()
    tulis("indeks.json", {"versi": versi, "jumlah": jumlah, "barisPerBerkas": BARIS_PER_BERKAS,
                          "py": kunci_py, "baris": banyak_baris, "en": kunci_en, "isi": kunci_isi, "huruf": kunci_huruf})
    tulis("ASAL.json", {
        "catatan": "Dibuat oleh tools/bangun-kamus.py. Jangan diedit; ubah kamus di repo iOS lalu bangun ulang.",
        "dari": SUMBER_DB,
        "commit": git(sumber, "rev-parse", "HEAD"),
        "bersihDiSumber": not git(sumber, "status", "--porcelain", "--", SUMBER_DB, SUMBER_ANAK),
        "tanggal": datetime.date.today().isoformat(),
        "sumberSha256": hashlib.sha256(berkas_db.read_bytes()).hexdigest(),
        "sumberUkuran": berkas_db.stat().st_size,
        "kamusAnakSha256": hashlib.sha256(berkas_anak.read_bytes()).hexdigest(),
        "versi": versi,
        "jumlah": jumlah,
    })
    total = sum(p.stat().st_size for p in TUJUAN.rglob("*.json"))
    print(f"kamus: {jumlah}, {len(list(TUJUAN.rglob('*.json')))} berkas, {total / 1e6:.1f} MB, versi {versi}")


if __name__ == "__main__":
    utama()
