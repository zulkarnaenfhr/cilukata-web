/** Memecah teks per kalimat supaya ada jeda di antaranya; titik di dalam angka ("3.5") bukan akhir kalimat. */
export function teksSuaraPerKalimat(teks: string): string[] {
  const potongan = teks.match(/.*?(?:[。！？]+|[.!?]+(?=\s)|$)/g) ?? [];
  return potongan.map((k) => k.trim()).filter((k) => k !== '');
}
