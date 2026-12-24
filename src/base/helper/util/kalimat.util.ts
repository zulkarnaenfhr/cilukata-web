/** Memecah teks per kalimat supaya ada jeda di antaranya; titik di dalam angka ("3.5") bukan akhir kalimat. */
export function teksSuaraPerKalimat(teks: string): string[] {
  const potongan = teks.match(/.*?(?:[。！？]+|[.!?]+(?=\s)|$)/g) ?? [];
  return potongan.map((k) => k.trim()).filter((k) => k !== '');
}

/** Perkiraan lama bacaan (md), dipakai bila browser tidak memberi tahu bahwa suaranya selesai. */
export function perkiraanBaca(teks: string, inggris: boolean): number {
  const isi = inggris ? teks.split(/\s+/).length * 0.6 : [...teks].length * 0.45;
  return Math.round((4 + isi) * 1000);
}
