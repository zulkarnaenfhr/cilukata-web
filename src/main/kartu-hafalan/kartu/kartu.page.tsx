// Halaman Kartu hafalan: ringkasan kata tersimpan, daftar, dan sesi mengulang berjadwal. Padanan `FlashcardsView` iOS.
import { Ikon, PenandaMemuat, Tombol, TokohDesa } from '@base/components/atoms';
import { TombolKembali, KepalaGambar } from '@base/components/molecules';
import { KartuUlang } from '@base/components/organisms';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { pesan } from '@base/helper/message/id.message';
import { idKata } from '@base/helper/util/kata.util';
import { useHalaman, useLangganan, usePemuat, useRouter, useSession } from '@base/hooks';
import { resolveKartu } from '@resolver/kartu.resolver';
import type { Penilaian } from '@service/jadwal.service';
import type { Kartu } from '@service/library-store.service';
import { useState } from 'react';
import './kartu.page.css';

/** Halaman kartu hafalan: memuat kartu yang boleh tampil di mode aktif, lalu menampilkannya. */
export function KartuPage() {
  const session = useSession();
  const kartu = usePemuat(() => resolveKartu(session), [session, session.modes.mode]);
  if (!kartu) return <TataLetakBertab aktif="kamus"><PenandaMemuat /></TataLetakBertab>;
  return <KartuIsi muatan={kartu} />;
}

/** Sesi mengulang yang sedang jalan. */
interface Sesi {
  antre: Kartu[];
  diulas: number;
  /** Naik tiap kartu, supaya kartu yang sama (diulang karena lupa) mulai tertutup lagi. */
  langkah: number;
}

/** Tanaman di pot: makin sering diingat makin tumbuh (tunas, daun, bunga). */
function Pot({ tahap }: { tahap: 0 | 1 | 2 }) {
  return (
    <svg className="pot" width="60" height="54" viewBox="0 0 60 54" aria-hidden="true" focusable="false" data-tahap={tahap}>
      <path className="pot__daun" d={['M30 46V34M30 38q-12-1-14-11q12-1 14 11', 'M30 46V22M30 36q-15-1-18-15q16-1 18 15M30 28q13-1 18-15q-16-1-18 15', 'M30 46V22M30 40q-13 0-17-11q13-2 17 11'][tahap]} />
      {tahap === 2 ? <><circle className="pot__bunga" cx="30" cy="17" r="11" /><circle className="pot__putik" cx="30" cy="17" r="4.5" /></> : null}
      <path className="pot__wadah" d="M16 44h28l-4 10H20z" />
    </svg>
  );
}

/** Isi halaman. */
function KartuIsi({ muatan }: { muatan: Kartu[] }) {
  const session = useSession();
  const router = useRouter();
  const library = session.library;
  useLangganan(library);
  const akar = useHalaman<HTMLElement>(pesan('kartu.judul'));
  const [sesi, setSesi] = useState<Sesi | null>(null);
  // Kartu yang sudah dihapus hilang, jadwal diambil yang terbaru, dan artinya tetap menurut mode.
  const kartu = muatan.flatMap((k) => {
    const kini = library.kartu(idKata(k.word, k.py));
    return kini ? [{ ...kini, meaning: k.meaning }] : [];
  });
  const sekarang = session.progress.clock().getTime();
  const jatuhTempo = kartu.filter((k) => k.due <= sekarang).sort((a, b) => a.due - b.due);

  /** Memulai sesi mengulang. */
  const mulai = (antre: Kartu[]): void => setSesi({ antre, diulas: 0, langkah: 0 });

  /** Menyimpan penilaian; yang lupa kembali ke akhir antrean. */
  const nilai = (n: Penilaian): void => {
    if (!sesi) return;
    const [ini, ...sisa] = sesi.antre as [Kartu, ...Kartu[]];
    library.review(idKata(ini.word, ini.py), n);
    session.progress.recordStudy();
    setSesi({ antre: n === 'lupa' ? [...sisa, ini] : sisa, diulas: sesi.diulas + 1, langkah: sesi.langkah + 1 });
  };

  const depan = sesi?.antre[0];
  const tombolKembali = !sesi ? <TombolKembali bulat cadangan={() => router.go('/kamus')} />
    : depan ? <button type="button" className="bulat" aria-label={pesan('umum.tutup')} onClick={() => setSesi(null)}><Ikon nama="silang" /></button> : undefined;
  const kosong = !sesi && kartu.length === 0;
  return (
    <TataLetakBertab aktif="kamus" bahasa={session.language}>
      <TataLetakSatuKolom akarRef={akar} kelas="hafalan berlembar">
        {/* Selama mengulang, tombol atas menutup sesi; layar "Selesai." punya tombol kembalinya sendiri. */}
        <KepalaGambar tempat={kosong ? 'pustaka' : 'kebun'} tinggi={kosong ? 330 : 290} kembali={tombolKembali} pil={sesi || kosong ? undefined : pesan('kartu.judul')}>
          <TokohDesa nama={kosong ? 'panda' : 'kelinci'} ukuran={kosong ? 180 : 156} />
        </KepalaGambar>
        <div className="lembar">
        {sesi ? (
          depan ? (
            <>
              <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kartu.judul')}</h1>
              <KartuUlang key={sesi.langkah} sisa={sesi.antre.length} kata={depan.word} py={depan.py} arti={depan.meaning} speech={session.speech} onNilai={nilai} />
            </>
          ) : (
            <>
              <h1 className="judul judul--besar" tabIndex={-1}>{pesan('ulang.selesai')}</h1>
              <p className="teks-kedua">{pesan('ulang.hasil', { n: sesi.diulas })}</p>
              <Tombol kelas="hafalan__bawah" onKlik={() => setSesi(null)}>{pesan('umum.kembali')}</Tombol>
            </>
          )
        ) : kosong ? (
          <>
            <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kartu.kosong.judul')}</h1>
            <p className="teks-kedua">{pesan('kartu.kosong')}</p>
            <Tombol kelas="hafalan__bawah" onKlik={() => router.go('/panggilan')}><Ikon nama="video" ukuran={20} />{pesan('kartu.ngobrol')}</Tombol>
            <Tombol gaya="teks" onKlik={() => router.go('/kamus')}>{pesan('kartu.cari')}</Tombol>
          </>
        ) : (
          <>
            <div>
              <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kartu.perlu', { n: jatuhTempo.length })}</h1>
              <p className="teks-kedua">{pesan('kartu.layu')}</p>
            </div>
            <ul className="hafalan__daftar" aria-label={pesan('kartu.jumlah', { n: kartu.length })}>
              {kartu.map((k) => (
                <li key={idKata(k.word, k.py)}>
                  <details className="hafalan__baris">
                    <summary>
                      <Pot tahap={k.box === 0 ? 0 : k.box < 3 ? 1 : 2} />
                      <span className="hafalan__kata hanzi">{k.word}</span>
                      <span className="teks-kedua">{pesan(k.due <= sekarang ? 'kartu.haus' : k.box < 3 ? 'kartu.tumbuh' : 'kartu.hafal')}</span>
                    </summary>
                    <span className="hafalan__py">{k.py}</span>
                    <span className="teks-kedua">{k.meaning}</span>
                    <button type="button" className="hafalan__hapus" aria-label={pesan('kartu.hapusKata', { kata: k.word })} onClick={() => library.remove(idKata(k.word, k.py))}>
                      <Ikon nama="silang" ukuran={16} />
                    </button>
                  </details>
                </li>
              ))}
            </ul>
            <Tombol kelas="hafalan__bawah" disabled={jatuhTempo.length === 0} onKlik={() => mulai(jatuhTempo)}>{pesan('kartu.mulai', { n: jatuhTempo.length })}</Tombol>
            <Tombol gaya="teks" onKlik={() => mulai(session.shuffle(kartu))}>{pesan('kartu.semua')}</Tombol>
          </>
        )}
        </div>
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
