// Router sederhana berbasis alamat `#/rute`. Tiap rute menggambar satu halaman; halaman lama dilepas sebelum yang baru
// dipasang. Alamat berbasis hash dipilih supaya hasil bangun bisa ditaruh di folder mana pun dan tombol kembali browser
// tetap bekerja. Hash dibaca lewat `useSyncExternalStore`, jadi tidak ada keadaan ganda.
import { GalatPage } from '@main/error/galat/galat.page';
import { TidakAdaPage } from '@main/error/tidak-ada/tidak-ada.page';
import { RouterContext, type RouterApi } from '@base/hooks/use-router.hook';
import { cocokkan, dariHash, type ParamRute } from '@base/helper/util/rute.util';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { PembatasGalat } from './pembatas-galat.component';

/** Satu rute: pola seperti `/pelajaran/:id` dan cara menggambar halamannya. */
export interface Rute {
  pola: string;
  tampil: (param: ParamRute) => ReactNode;
}

/** Properti router. */
export interface PropsRouter {
  /** Daftar rute; yang pertama cocok dipakai. */
  rute: readonly Rute[];
  /** Alamat bila hash kosong. */
  bawaan?: string;
  /** Jendela tempat hash dibaca (tes memberi jsdom). */
  win?: Window;
}

/** Router: mendengarkan `hashchange` dan menggambar halaman untuk alamat sekarang. */
export function Router({ rute, bawaan = '/peta', win = window }: PropsRouter) {
  // Pendengar hash dan pemberitahuan manual saat `go()` (supaya pindah halaman langsung, tanpa menunggu `hashchange`).
  const toko = useMemo(() => {
    const pendengar = new Set<() => void>();
    const beritahu = (): void => { for (const fn of [...pendengar]) fn(); };
    /** Halaman yang sedang menahan "kembali" (lihat `jaga`), bila ada. */
    let penahan: { alamat: string; cegah: (teruskan: () => void) => void } | null = null;
    const saatHash = (): void => {
      const dijaga = penahan;
      if (!dijaga) { beritahu(); return; }
      if (dariHash(win.location.hash) === dijaga.alamat) return;
      // Alamat dikembalikan sebagai entri baru, jadi `back()` selalu mendarat di tujuan yang tadi diminta.
      win.history.pushState(null, '', '#' + dijaga.alamat);
      dijaga.cegah(() => { penahan = null; win.history.back(); });
    };
    const ingatkan = (e: Event): void => { e.preventDefault(); };
    return {
      langgan(fn: () => void): () => void {
        pendengar.add(fn);
        win.addEventListener('hashchange', saatHash);
        return () => { pendengar.delete(fn); if (pendengar.size === 0) win.removeEventListener('hashchange', saatHash); };
      },
      beritahu,
      /** Alamat yang ditahan, atau null. */
      ditahan: (): string | null => penahan?.alamat ?? null,
      lepas(): void { penahan = null; },
      jaga(alamat: string, cegah: (teruskan: () => void) => void): () => void {
        const milik = { alamat, cegah };
        penahan = milik;
        win.addEventListener('beforeunload', ingatkan);
        return () => {
          if (penahan === milik) penahan = null;
          win.removeEventListener('beforeunload', ingatkan);
        };
      },
    };
  }, [win]);
  const path = useSyncExternalStore(toko.langgan, () => toko.ditahan() ?? (dariHash(win.location.hash) || bawaan));
  // Naik tiap "muat ulang": memaksa halaman dibuat dari awal walau alamatnya sama.
  const [nomor, setNomor] = useState(0);

  // Hash kosong diganti alamat bawaan tanpa menambah riwayat.
  useEffect(() => {
    if (dariHash(win.location.hash) === '') win.history.replaceState(null, '', '#' + path);
  }, [win, path, nomor]);

  const muatUlang = useCallback(() => setNomor((n) => n + 1), []);
  const go = useCallback((tujuan: string) => {
    const hash = '#' + (tujuan.startsWith('/') ? tujuan : '/' + tujuan);
    toko.lepas(); // pindah yang disengaja aplikasi tidak ditahan
    if (win.location.hash === hash) { muatUlang(); return; }
    win.location.hash = hash;
    toko.beritahu();
  }, [win, toko, muatUlang]);
  const jaga = useCallback<RouterApi['jaga']>((cegah) => toko.jaga(dariHash(win.location.hash) || bawaan, cegah), [win, toko, bawaan]);
  const api = useMemo<RouterApi>(() => ({ path, go, muatUlang, jaga }), [path, go, muatUlang, jaga]);

  let halaman: ReactNode = <TidakAdaPage />;
  for (const r of rute) {
    const param = cocokkan(r.pola, path);
    if (param) { halaman = r.tampil(param); break; }
  }
  return (
    <RouterContext.Provider value={api}>
      <PembatasGalat key={`${path}#${nomor}`} cadangan={(galat) => <GalatPage galat={galat} onCobaLagi={muatUlang} />}>
        {halaman}
      </PembatasGalat>
    </RouterContext.Provider>
  );
}
