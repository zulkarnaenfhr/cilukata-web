// Pembantu alamat berbasis hash (`#/rute`): mencocokkan pola dan membaca hash.

/** Parameter rute, mis. `{ id: "b1-u1-l1" }` untuk `/pelajaran/:id`. */
export type ParamRute = Record<string, string>;

/** Memecah alamat menjadi bagian tanpa garis miring di ujung. */
function bagian(path: string): string[] {
  return path.split('/').filter((b) => b !== '');
}

/** Mencocokkan alamat dengan pola; mengembalikan parameter atau null. Bagian `:nama` ditangkap. */
export function cocokkan(pola: string, path: string): ParamRute | null {
  const p = bagian(pola);
  const a = bagian(path);
  if (p.length !== a.length) return null;
  const param: ParamRute = {};
  for (let i = 0; i < p.length; i++) {
    const bagianPola = p[i]!;
    const bagianAlamat = a[i]!;
    if (bagianPola.startsWith(':')) {
      try {
        param[bagianPola.slice(1)] = decodeURIComponent(bagianAlamat);
      } catch {
        return null; // alamat rusak, mis. "%E0%A4%A"
      }
    } else if (bagianPola !== bagianAlamat) {
      return null;
    }
  }
  return param;
}

/** Alamat dari hash: "#/peta" menjadi "/peta"; hash kosong menjadi "". */
export function dariHash(hash: string): string {
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  return h === '' ? '' : h.startsWith('/') ? h : '/' + h;
}
