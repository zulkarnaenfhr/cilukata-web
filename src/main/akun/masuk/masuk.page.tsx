// Layar masuk yang wajib dilewati sebelum aplikasi terbuka: lewat Google, atau email dan kata sandi
// (masuk, buat akun dengan kode email, lupa kata sandi).
import { Peringatan, Tombol, TokohDesa } from '@base/components/atoms';
import { KepalaGambar, PilihTampilan, TombolPasang } from '@base/components/molecules';
import { TataLetakSatuKolom } from '@base/components/templates';
import { AkunError } from '@base/entity/akun.model';
import { pesan } from '@base/helper/message/id.message';
import { useHalaman, usePwa, useSession } from '@base/hooks';
import { useState, type FormEvent } from 'react';
import './masuk.page.css';

/** Tahap layar masuk. */
type Tahap = 'masuk' | 'daftar' | 'kode' | 'lupa' | 'sandiBaru';

const JUDUL = {
  masuk: 'akun.masuk.judul', daftar: 'akun.daftar.judul', kode: 'akun.kode.judul', lupa: 'akun.lupa.judul', sandiBaru: 'akun.kode.judul',
} as const;
const TOMBOL = {
  masuk: 'akun.tombol.masuk', daftar: 'akun.tombol.daftar', kode: 'akun.kode.tombol', lupa: 'akun.lupa.tombol', sandiBaru: 'akun.gantiSandi',
} as const;

/** Halaman masuk. */
export function MasukPage() {
  const session = useSession();
  const { akun } = session;
  const pwa = usePwa();
  const akar = useHalaman<HTMLElement>(pesan('akun.judulTab'));
  const [tahap, setTahap] = useState<Tahap>('masuk');
  const [email, setEmail] = useState('');
  const [sandi, setSandi] = useState('');
  const [kode, setKode] = useState('');
  const [galat, setGalat] = useState(() => (akun.galatAwal ? pesan(`akun.galat.${akun.galatAwal}`) : ''));
  const [kabar, setKabar] = useState('');
  const [sibuk, setSibuk] = useState(false);
  // Tanpa pengirim email, formulir email hanya untuk akun yang sudah ada dan baru tampil bila diminta.
  const emailSiap = akun.emailSiap !== false;
  const [pakaiEmail, setPakaiEmail] = useState(emailSiap);

  /** Pindah tahap; sandi, kode, dan pesan lama dibuang. */
  const ke = (t: Tahap): void => { setTahap(t); setSandi(''); setKode(''); setGalat(''); setKabar(''); };

  /** Menjalankan satu permintaan; kegagalannya ditampilkan. */
  const jalankan = async (kerja: () => Promise<void>): Promise<void> => {
    if (sibuk) return;
    setSibuk(true);
    setGalat('');
    setKabar('');
    try {
      await kerja();
    } catch (g) {
      setGalat(pesan(`akun.galat.${g instanceof AkunError ? g.jenis : 'server'}`));
    } finally {
      setSibuk(false);
    }
  };

  const kirim = (e: FormEvent): void => {
    e.preventDefault();
    const alamat = email.trim().toLowerCase();
    void jalankan(async () => {
      if (tahap === 'masuk') await akun.masukSandi(alamat, sandi);
      else if (tahap === 'daftar') { if (await akun.daftar(alamat, sandi) === 'kode') ke('kode'); }
      else if (tahap === 'kode') await akun.konfirmasi(alamat, kode.trim());
      else if (tahap === 'lupa') { await akun.lupa(alamat); ke('sandiBaru'); }
      else await akun.gantiSandi(alamat, kode.trim(), sandi);
    });
  };

  const perluEmail = tahap === 'masuk' || tahap === 'daftar' || tahap === 'lupa';
  const perluKode = tahap === 'kode' || tahap === 'sandiBaru';
  const perluSandi = tahap === 'masuk' || tahap === 'daftar' || tahap === 'sandiBaru';

  return (
    <TataLetakSatuKolom akarRef={akar} kelas="masuk berlembar">
      <KepalaGambar tempat="kota" tinggi={400}>
        <TokohDesa nama="kelinci" ukuran={110} tunda={1} /><TokohDesa nama="panda" ukuran={160} /><TokohDesa nama="beruang" ukuran={120} tunda={2} />
      </KepalaGambar>
      <div className="lembar">
      <PilihTampilan bahasa={session.tampilan.bahasa} onPilih={(b) => session.tampilan.pilih(b)} />
      <h1 className="judul judul--besar" tabIndex={-1}>{pesan(JUDUL[tahap])}</h1>
      {tahap === 'masuk' || tahap === 'daftar' ? <p className="masuk__isi teks-kedua">{pesan('akun.masuk.isi')}</p> : null}
      {tahap === 'lupa' ? <p className="masuk__isi teks-kedua">{pesan('akun.lupa.isi')}</p> : null}
      {perluKode ? <p className="masuk__isi teks-kedua">{pesan('akun.kode.isi', { email: email.trim() })}</p> : null}

      {tahap === 'masuk' || tahap === 'daftar' ? (
        <div className="masuk__google">
          {tahap === 'masuk' ? <Tombol onKlik={() => { window.location.hash = '#/coba'; }}>{pesan('coba.tombol')}</Tombol> : null}
          {pwa.caraPasang === 'dalam-aplikasi' ? <Peringatan>{pesan('akun.google.dalamAplikasi')}</Peringatan> : null}
          <Tombol gaya="kedua" disabled={sibuk} onKlik={() => { void jalankan(() => akun.masukGoogle()); }}>{pesan('akun.google')}</Tombol>
          {pakaiEmail ? <p className="masuk__atau teks-kedua">{pesan('akun.atau')}</p> : null}
        </div>
      ) : null}

      {pakaiEmail ? <form className="masuk__form" onSubmit={kirim}>
        {perluEmail ? (
          <label className="masuk__kolom">{pesan('akun.email')}
            <input type="email" name="email" autoComplete="email" autoCapitalize="none" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        ) : null}
        {perluKode ? (
          <label className="masuk__kolom">{pesan('akun.kode')}
            <input name="kode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" required value={kode} onChange={(e) => setKode(e.target.value)} />
          </label>
        ) : null}
        {perluSandi ? (
          <label className="masuk__kolom">{pesan(tahap === 'sandiBaru' ? 'akun.sandiBaru' : 'akun.sandi')}
            <input
              type="password" name="password" autoComplete={tahap === 'masuk' ? 'current-password' : 'new-password'} required
              minLength={tahap === 'masuk' ? undefined : 8} maxLength={72} value={sandi} onChange={(e) => setSandi(e.target.value)}
            />
          </label>
        ) : null}
        {galat ? <Peringatan>{galat}</Peringatan> : null}
        <button type="submit" className="btn btn--utama" disabled={sibuk}>{pesan(sibuk ? 'akun.tunggu' : TOMBOL[tahap])}</button>
      </form> : <button type="button" className="masuk__tautan" onClick={() => setPakaiEmail(true)}>{pesan('akun.punyaEmail')}</button>}
      <p role="status" className="masuk__kabar teks-kedua">{kabar}</p>

      {galat && !pakaiEmail ? <Peringatan>{galat}</Peringatan> : null}
      {tahap === 'masuk' ? (
        emailSiap ? <div className="masuk__pilihan">
          <button type="button" className="masuk__tautan masuk__tautan--utama" onClick={() => ke('daftar')}>{pesan('akun.keDaftar')}</button>
          <button type="button" className="masuk__tautan" onClick={() => ke('lupa')}>{pesan('akun.lupa')}</button>
        </div> : null
      ) : (
        <button type="button" className="masuk__tautan" onClick={() => ke('masuk')}>{pesan('akun.keMasuk')}</button>
      )}
      {tahap === 'kode' ? (
        <button type="button" className="masuk__tautan" onClick={() => { void jalankan(async () => { await akun.kirimUlang(email.trim().toLowerCase()); setKabar(pesan('akun.kode.terkirim')); }); }}>{pesan('akun.kode.ulang')}</button>
      ) : null}

      <div className="masuk__bawah">
        <TombolPasang cara={pwa.caraPasang} pasang={pwa.pasang} />
        <p className="teks-kedua">{pesan('akun.privasi')} <a className="masuk__privasi" href={session.tampilan.bahasa === 'en' ? './privasi.html#english' : './privasi.html'}>{pesan('akun.privasi.tautan')}</a></p>
      </div>
      </div>
    </TataLetakSatuKolom>
  );
}
