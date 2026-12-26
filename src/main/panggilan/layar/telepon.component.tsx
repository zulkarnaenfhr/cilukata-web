// Layar telepon: berdering, percakapan (tokoh, teks ucapan, dan cara menjawab), jeda babak, dan ringkasan.
// Tanpa kamera. Mikrofon hanya muncul bila pengenalan ucapan boleh dipakai (tidak pernah di Mode Anak).
import { Ikon, LatarDesa, latarTokoh, TeksFurigana, TeksMarkdown, TokohPanggilan, Tombol } from '@base/components/atoms';
import { TombolMik, TombolSuara } from '@base/components/molecules';
import { BawahPelajaran, IsiPelajaran, TataLetakPelajaran } from '@base/components/templates';
import { languageInfo } from '@base/entity/app-language.model';
import { pesan } from '@base/helper/message/id.message';
import { label } from '@base/helper/message/label.message';
import { bacaanJepang, tulisanJepang } from '@base/helper/util/furigana.util';
import { gayaVar } from '@base/helper/util/css.util';
import { useHalaman, useRouter } from '@base/hooks';
import { MAKS_JAWABAN } from '@service/teks-panggilan.service';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { JedaBabak } from './jeda-babak.component';
import { KartuUcapan } from './kartu-ucapan.component';
import { DaftarMisi, jumlahMisi } from './misi.component';
import { Ringkasan } from './ringkasan.component';
import { TesDengar } from './tes-dengar.component';
import { useTelepon, type BahanTelepon, type Telepon } from './telepon.hook';

/** Kalimat perpisahan di ringkasan, menurut bahasa. */
const DADAH = { mandarin: 'panggilan.dadah', english: 'panggilan.dadahInggris', japanese: 'panggilan.dadahJepang' } as const;

/** Lama panggilan (detik) menjadi mm:ss. */
function jamTelepon(detik: number): string {
  const dua = (n: number) => String(n).padStart(2, '0');
  return `${dua(Math.floor(detik / 60))}:${dua(detik % 60)}`;
}

/** Penghitung detik sejak layar dipasang; berhenti saat `jalan` false. */
function useLama(jalan: boolean): number {
  const [detik, setDetik] = useState(0);
  useEffect(() => {
    if (!jalan) return;
    const id = window.setInterval(() => setDetik((d) => d + 1), 1000);
    return () => window.clearInterval(id);
  }, [jalan]);
  return detik;
}

/** Satu panggilan dari dering sampai ringkasan. */
export function LayarTelepon(bahan: BahanTelepon) {
  const { session, muatan, tokoh, topik } = bahan;
  const router = useRouter();
  const t = useTelepon(bahan);
  const lama = useLama(t.fase !== 'selesai');
  const akar = useHalaman<HTMLElement>(pesan('panggilan.judulTelepon', { nama: label(tokoh.nama) }));
  const [teks, setTeks] = useState(true);
  const [arti, setArti] = useState(true);
  const bahasaSuara = languageInfo(muatan.bahasa).voiceLanguage;
  const nama = tokoh.hz === tokoh.nama ? label(tokoh.nama) : `${label(tokoh.nama)} · ${tokoh.hz}`;
  // Saat suara tidak dipakai, teks dan arti selalu tampil.
  const tanpaSuara = session.listeningOff;
  // Kalimat tokoh sepanjang panggilan, untuk tes dengar di ringkasan.
  const didengar = useRef(new Map<string, NonNullable<Telepon['giliran']>>());
  if (t.giliran) didengar.current.set(t.giliran.hz, t.giliran);

  // Tombol yang baru diketuk bisa hilang (dering berakhir, contoh jawaban tertutup): fokus kembali ke judul.
  useEffect(() => {
    if ((t.fase !== 'bicara' && t.fase !== 'giliranmu' && t.fase !== 'berpikir') || akar.current?.contains(document.activeElement)) return;
    akar.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [t.fase]);

  // Giliran baru: di layar pendek kartunya bisa berada di bawah area yang terlihat, jadi digulir ke sana.
  useEffect(() => {
    const kartuKini = akar.current?.querySelector<HTMLElement>('.telepon__kartu');
    if (kartuKini && typeof kartuKini.scrollIntoView === 'function') kartuKini.scrollIntoView({ block: 'nearest' });
  }, [t.giliran, akar]);

  const keDaftar = (): void => router.go('/panggilan');

  const gambar = (ukuran: number) => (
    <TokohPanggilan tokoh={tokoh} ukuran={ukuran} hiasan bicara={t.fase === 'bicara'} mendengar={t.merekam && !t.memeriksa} ekspresi={t.ekspresi} />
  );
  const kartu = (children?: ReactNode) => t.giliran ? (
    <KartuUcapan
      giliran={t.giliran} label={pesan('panggilan.ucapan', { nama: label(tokoh.nama) })} bahasa={bahasaSuara}
      tampilTeks={teks || tanpaSuara} tampilPinyin={session.showPinyin} tampilArti={arti || tanpaSuara}
    >
      {children}
    </KartuUcapan>
  ) : null;

  if (t.fase === 'berdering') {
    return (
      <TataLetakPelajaran akarRef={akar}>
        <div className="telepon__dering" style={gayaVar({ '--warna-tokoh': tokoh.warna })}>
          <LatarDesa tempat="malam" />
          <h1 className="judul judul--besar">{nama}</h1>
          <p role="status">{pesan('panggilan.memanggil')}</p>
          <p className="telepon__topik">{pesan('panggilan.topik', { topik: topik.judul })}</p>
          <span className="telepon__lingkar">{gambar(230)}</span>
          <button type="button" className="telepon__putus" onClick={() => { t.akhiri(); keDaftar(); }}>
            <span><Ikon nama="silang" ukuran={28} /></span>{pesan('panggilan.akhiri')}
          </button>
        </div>
      </TataLetakPelajaran>
    );
  }

  if (t.fase === 'jeda') {
    return (
      <TataLetakPelajaran akarRef={akar}>
        <IsiPelajaran>
          <JedaBabak babak={t.cerita!.babak} judulBerikut={label(t.cerita!.judulBerikut!)} koreksi={t.giliran?.koreksi ?? ''} onLanjut={t.lanjut} onBerhenti={t.berhenti}>
            {kartu()}
          </JedaBabak>
        </IsiPelajaran>
      </TataLetakPelajaran>
    );
  }

  if (t.fase === 'selesai') {
    const g = t.giliran;
    const belumTamat = t.cerita !== null && !t.cerita.tamat;
    const penutup = g !== null && (g.tamat || g.akhirBabak);
    return (
      <TataLetakPelajaran akarRef={akar}>
        <IsiPelajaran>
          <Ringkasan
            gambar={gambar(110)}
            judul={pesan(t.cerita?.tamat ? 'panggilan.tamat' : 'panggilan.usai')}
            catatan={belumTamat
              ? pesan('panggilan.belumTamat', { n: session.progress.storyChapter(topik.id) ?? 1 })
              : pesan(DADAH[muatan.bahasa])}
            koreksi={penutup ? g.koreksi : ''} penutup={penutup ? kartu() : null}
            rangkuman={g?.rangkuman ?? []} lama={jamTelepon(lama)} jumlah={t.jumlah} onSelesai={keDaftar} {...(session.tamu ? { tombol: pesan('coba.masuk') } : {})}
            latihan={(
              <>
                <p className="ringkasan__misi">{pesan('misi.hasil', { n: jumlahMisi(t.misi) })}</p>
                <DaftarMisi misi={t.misi} />
                {tanpaSuara ? null : <TesDengar didengar={[...didengar.current.values()]} bahasa={bahasaSuara} tampilPinyin={session.showPinyin} onDengar={t.dengar} />}
              </>
            )}
          />
        </IsiPelajaran>
      </TataLetakPelajaran>
    );
  }

  const giliranmu = t.fase === 'giliranmu';
  return (
    <TataLetakPelajaran akarRef={akar} kelas="telepon">
      <header className="telepon__kepala">
        <div className="pil telepon__siapa">
          <h1 tabIndex={-1}>{nama}</h1>
          <p><span role="timer">{jamTelepon(lama)}</span> · {pesan(`panggilan.jenis.${t.jenis}`)}</p>
        </div>
        <button type="button" className="telepon__alih" aria-pressed={teks} aria-label={pesan('panggilan.teksUcapan')} onClick={() => setTeks(!teks)}>{pesan('panggilan.teks')}</button>
        <button type="button" className="telepon__alih" aria-pressed={arti} onClick={() => setArti(!arti)}>{pesan('panggilan.arti')}</button>
      </header>
      {/* Panggung di luar bagian yang digulir: temannya selalu terlihat, seperti video call. */}
      <div className="telepon__panggung" style={gayaVar({ '--warna-tokoh': tokoh.warna })}>
        <LatarDesa tempat={latarTokoh(tokoh)} />
        <div className="telepon__teman">{gambar(260)}</div>
        <DaftarMisi misi={t.misi} />
      </div>
      <IsiPelajaran>
        <div className="telepon__isi">
          {t.cerita ? <p className="telepon__babak">{pesan('panggilan.babak', { n: t.cerita.babak, total: t.cerita.jumlah, judul: label(t.cerita.judul) })}</p> : null}
          {t.giliran?.koreksi ? <p className="telepon__koreksi" role="status"><TeksMarkdown teks={t.giliran.koreksi} /></p> : null}
          {t.jawaban ? (
            <p className="telepon__jawabanmu"><span className="telepon__label">{pesan('panggilan.jawabanmu')}</span><span className="hanzi">{t.jawaban}</span></p>
          ) : null}
          {kartu(tanpaSuara ? null : (
            <div className="telepon__ulangan">
              {[false, true].map((pelan) => (
                <button key={String(pelan)} type="button" className="telepon__ulang" disabled={!giliranmu} onClick={() => t.ulang(pelan)}>
                  <Ikon nama="speaker" ukuran={18} />{pesan(pelan ? 'panggilan.ulangPelan' : 'panggilan.ulang')}
                </button>
              ))}
            </div>
          ))}
        </div>
      </IsiPelajaran>
      <BawahPelajaran>
        <Jawab
          telepon={t} bahasa={pesan(`suara.bahasa.${muatan.bahasa}`)} bahasaSuara={bahasaSuara} session={session}
          jepang={muatan.bahasa === 'japanese'}
          onAkhiri={() => { if (!t.akhiri()) keDaftar(); }}
        />
      </BawahPelajaran>
    </TataLetakPelajaran>
  );
}

/** Bagian bawah: contoh jawaban, mikrofon, dan kolom ketik. */
function Jawab({ telepon: t, bahasa, bahasaSuara, session, jepang, onAkhiri }: {
  telepon: Telepon; bahasa: string; bahasaSuara: string; session: BahanTelepon['session']; jepang: boolean; onAkhiri: () => void;
}) {
  const [bantuan, setBantuan] = useState(false);
  const [ketik, setKetik] = useState(false);
  const [isi, setIsi] = useState('');
  const giliranmu = t.fase === 'giliranmu';
  const saran = t.giliran?.saran ?? [];
  // Tanpa mikrofon, kolom ketik selalu terbuka.
  const kolom = ketik || !t.mikAda;

  // Giliran berganti: contoh ditutup lagi dan kolom dikosongkan.
  useEffect(() => {
    setBantuan(false);
    setIsi('');
  }, [t.giliran]);

  const kirim = (e: FormEvent): void => {
    e.preventDefault();
    t.kirim(isi);
  };

  return (
    <>
      {bantuan && giliranmu ? (
        <section className="telepon__bantuan" aria-label={pesan('panggilan.bantuan.judul')}>
          <h2 className="telepon__label">{pesan('panggilan.bantuan.judul')}</h2>
          <ul>
            {saran.map((s) => {
              // Jawaban yang dikirim dan dibacakan memakai tulisan biasa (Jepang: tanpa bacaan kanji).
              const tulisan = jepang ? tulisanJepang(s.hz) : s.hz;
              return (
                <li key={s.hz} className="telepon__contoh">
                  <span className="telepon__contoh-teks">
                    <span className="hanzi" lang={bahasaSuara}><TeksFurigana teks={s.hz} /></span>
                    {s.py && session.showPinyin ? <span className="teks-kedua">{s.py}</span> : null}
                    <span className="teks-kedua">{s.id}</span>
                  </span>
                  {session.listeningOff ? null : <TombolSuara speech={session.speech} teks={jepang ? bacaanJepang(s.hz) : s.hz} ukuran={44} bahasa={bahasaSuara} sebelum={t.batalkanMik} />}
                  <Tombol kelas="btn--kecil" gaya="kedua" label={pesan('panggilan.pakaiContoh', { teks: tulisan })} onKlik={() => t.kirim(tulisan)}>
                    {pesan('panggilan.pakai')}
                  </Tombol>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      {t.galat ? <p className="telepon__galat" role="alert">{pesan(t.galat)}</p> : null}
      {t.merekam ? <p className="telepon__sementara hanzi" role="status">{t.sementara || pesan(t.siap ? 'bicara.mendengarkan' : 'bicara.tunggu')}</p> : null}
      <div className="telepon__kendali">
        <button type="button" className="telepon__tombol" aria-expanded={bantuan && giliranmu} disabled={!giliranmu || saran.length === 0} onClick={() => setBantuan(!bantuan)}>
          <Ikon nama="lampu" ukuran={20} />{pesan('panggilan.bantuan')}
        </button>
        {t.mikAda ? <TombolMik merekam={t.merekam} sudahBicara={false} disabled={!t.bisaBicara} onKlik={t.ketukMik} /> : null}
        {t.mikAda ? (
          <button type="button" className="telepon__tombol" aria-expanded={ketik} onClick={() => setKetik(!ketik)}>
            <Ikon nama="papanKetik" ukuran={20} />{pesan('panggilan.ketik')}
          </button>
        ) : null}
      </div>
      {kolom ? (
        <form className="telepon__form" onSubmit={kirim}>
          <input
            className="telepon__kolom" type="text" value={isi} autoComplete="off"
            maxLength={session.modes.restricted ? MAKS_JAWABAN : undefined}
            aria-label={pesan('panggilan.kolom', { bahasa })} placeholder={pesan('panggilan.kolomPendek')}
            onChange={(e) => setIsi(e.target.value)}
          />
          <button type="submit" className="telepon__tombol" disabled={!giliranmu}>
            <Ikon nama="kirim" ukuran={20} />{pesan('panggilan.kirim')}
          </button>
        </form>
      ) : null}
      {t.mikAda && !(bantuan && giliranmu) ? <p className="telepon__privasi">{pesan('bicara.privasi')}</p> : null}
      <button type="button" className="telepon__akhiri" onClick={onAkhiri}>{pesan('panggilan.akhiri')}</button>
    </>
  );
}
