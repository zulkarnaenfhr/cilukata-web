// Aturan reaksi tokoh: apakah jawaban pelajar diterima, supaya wajahnya boleh senang.
import type { Giliran, MesinPercakapan } from '@base/entity/panggilan.model';
import { pesan } from '@base/helper/message/id.message';
import { mintaUlang } from '@service/teks-panggilan.service';

/**
 * `sebelum` adalah giliran yang dijawab, `sesudah` balasannya. Latihan bercerita memberi umpan balik di `koreksi` juga
 * untuk jawaban yang diterima, jadi di sana yang dilihat: ceritanya maju (contoh jawabannya berganti) dan tidak dilewati.
 */
export function jawabanDiterima(
  jenis: MesinPercakapan['jenis'], sebelum: Giliran, sesudah: Giliran, teks: string,
  daftarMintaUlang: Parameters<typeof mintaUlang>[1],
): boolean {
  if (mintaUlang(teks, daftarMintaUlang)) return false;
  if (jenis !== 'bercerita') return sesudah.koreksi === '';
  const contoh = sebelum.saran[0]?.hz ?? '';
  if (sesudah.koreksi === pesan('cerita.lewati', { contoh })) return false;
  return sesudah.tamat || sesudah.saran[0]?.hz !== contoh;
}
