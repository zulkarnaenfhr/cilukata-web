// Rekaman suara tokoh Video Call: satu berkas per kalimat di `public/suara/`, dibuat oleh `tools/suara/rekam.py`.
import DAFTAR from '@base/constants/rekaman.json';
import { teksSuaraPerKalimat } from '@base/helper/util/kalimat.util';

/** Nama berkas sebuah kalimat (FNV-1a), sama untuk aplikasi dan pembuat rekaman. */
export function kunciRekaman(suara: string, kalimat: string): string {
  let h = 0x811c9dc5;
  for (const huruf of `${suara}|${kalimat}`) h = Math.imul(h ^ huruf.codePointAt(0)!, 0x01000193) >>> 0;
  return `${suara}-${h.toString(16).padStart(8, '0')}`;
}

const ADA = new Set<string>(DAFTAR);

/** Alamat rekaman tiap kalimat; null bila kalimat itu belum direkam. */
export function cariRekaman(suara: string, teks: string): Array<{ kalimat: string; alamat: string | null }> {
  return teksSuaraPerKalimat(teks).map((kalimat) => {
    const kunci = kunciRekaman(suara, kalimat);
    return { kalimat, alamat: ADA.has(kunci) ? `suara/${kunci}.m4a` : null };
  });
}
