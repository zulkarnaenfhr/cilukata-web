// Jenis suara tiap pembicara di percakapan materi: wanita ('w') atau pria ('p'). Dipakai bagian Menyimak dan daftar rekaman.

const WANITA: ReadonlySet<string> = new Set([
  '李娜', '玛丽', '母亲', '阿姨', '李妈妈', '妈妈', '王妈妈', '护士',
  'Emma', 'Sarah', 'Rina', 'Woman', 'Landlady', 'Laura',
  'Yumi', 'Ibu', 'Okasan', 'Obasan', 'Obaasan', 'Okusan',
]);

/** Suara untuk seorang pembicara; yang tidak terdaftar dianggap pria. */
export function suaraPembicara(nama: string): 'w' | 'p' {
  return WANITA.has(nama) ? 'w' : 'p';
}
