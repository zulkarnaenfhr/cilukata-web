// Halaman Kartu hafalan: ringkasan kata tersimpan, daftar, dan sesi mengulang berjadwal. Padanan `FlashcardsView` iOS.
import { Ikon, Kartu as KartuKotak, Lencana, PenandaMemuat, Tombol } from '@base/components/atoms';
import { LayarPesan, TombolKembali } from '@base/components/molecules';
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
  return (
    <TataLetakBertab aktif="kamus" bahasa={session.language}>
      <TataLetakSatuKolom akarRef={akar} kelas="hafalan">
        {/* Selama mengulang, tombol atas menutup sesi; layar "Selesai." punya tombol kembalinya sendiri. */}
        {!sesi ? <div><TombolKembali cadangan={() => router.go('/kamus')} /></div>
          : depan ? <div><Tombol gaya="kedua" kelas="btn--kecil" onKlik={() => setSesi(null)}><Ikon nama="silang" ukuran={20} />{pesan('umum.tutup')}</Tombol></div> : null}
        <h1 className="judul judul--besar" tabIndex={-1}>{pesan('kartu.judul')}</h1>
        {sesi ? (
          depan ? (
            <KartuUlang key={sesi.langkah} sisa={sesi.antre.length} kata={depan.word} py={depan.py} arti={depan.meaning} speech={session.speech} onNilai={nilai} />
          ) : (
            <LayarPesan tempat="kebun" tokoh="kelinci" tingkat={2} judul={pesan('ulang.selesai')} isi={pesan('ulang.hasil', { n: sesi.diulas })}>
              <Tombol onKlik={() => setSesi(null)}>{pesan('umum.kembali')}</Tombol>
            </LayarPesan>
          )
        ) : kartu.length === 0 ? (
          <LayarPesan tempat="kebun" tokoh="kelinci" tingkat={2} judul={pesan('kartu.jumlah', { n: 0 })} isi={pesan('kartu.kosong')} suasana="berpikir">
            <Tombol onKlik={() => router.go('/kamus')}>{pesan('kartu.cari')}</Tombol>
          </LayarPesan>
        ) : (
          <>
            <KartuKotak kelas="hafalan__ringkas">
              <p className="judul">{pesan('kartu.perlu', { n: jatuhTempo.length })}</p>
              <p className="teks-kedua">{pesan('kartu.jumlah', { n: kartu.length })}</p>
              <Tombol disabled={jatuhTempo.length === 0} onKlik={() => mulai(jatuhTempo)}>{pesan('kartu.mulai')}</Tombol>
              <Tombol gaya="kedua" onKlik={() => mulai(session.shuffle(kartu))}>{pesan('kartu.semua')}</Tombol>
            </KartuKotak>
            <h2 className="judul">{pesan('kartu.daftar')}</h2>
            <ul className="hafalan__daftar">
              {kartu.map((k) => (
                <li key={idKata(k.word, k.py)} className="hafalan__baris">
                  <span className="hafalan__kata hanzi">{k.word}</span>
                  <span className="hafalan__teks"><span className="hafalan__py">{k.py}</span><span className="teks-kedua">{k.meaning}</span></span>
                  <Lencana gaya={k.box === 0 ? undefined : 'benar'}>{k.box === 0 ? pesan('kartu.baru') : pesan('kartu.level', { n: k.box })}</Lencana>
                  <button type="button" className="hafalan__hapus" aria-label={pesan('kartu.hapusKata', { kata: k.word })} onClick={() => library.remove(idKata(k.word, k.py))}>
                    <Ikon nama="silang" ukuran={18} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
