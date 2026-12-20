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
    return {
      langgan(fn: () => void): () => void {
        pendengar.add(fn);
        win.addEventListener('hashchange', fn);
        return () => { pendengar.delete(fn); win.removeEventListener('hashchange', fn); };
      },
      beritahu(): void { for (const fn of [...pendengar]) fn(); },
    };
  }, [win]);
  const path = useSyncExternalStore(toko.langgan, () => dariHash(win.location.hash) || bawaan);
  // Naik tiap "muat ulang": memaksa halaman dibuat dari awal walau alamatnya sama.
  const [nomor, setNomor] = useState(0);

  // Hash kosong diganti alamat bawaan tanpa menambah riwayat.
  useEffect(() => {
    if (dariHash(win.location.hash) === '') win.history.replaceState(null, '', '#' + path);
  }, [win, path, nomor]);

  const muatUlang = useCallback(() => setNomor((n) => n + 1), []);
  const go = useCallback((tujuan: string) => {
    const hash = '#' + (tujuan.startsWith('/') ? tujuan : '/' + tujuan);
    if (win.location.hash === hash) { muatUlang(); return; }
    win.location.hash = hash;
    toko.beritahu();
  }, [win, toko, muatUlang]);
  const api = useMemo<RouterApi>(() => ({ path, go, muatUlang }), [path, go, muatUlang]);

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
