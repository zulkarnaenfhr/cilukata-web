// Jalannya satu panggilan: berdering, tokoh bicara, giliran pelajar, tokoh berpikir, jeda antar-babak, lalu selesai.
// Aturannya sama dengan `CallView` di iOS; isi kalimatnya dari mesin percakapan di `@service`.
import type { EkspresiTokoh } from '@base/components/atoms';
import { languageInfo } from '@base/entity/app-language.model';
import type { Giliran, Tokoh } from '@base/entity/panggilan.model';
import type { SesiDengar } from '@base/entity/speech-port.model';
import { useTunda } from '@base/hooks';
import type { KunciPesan } from '@base/helper/message/id.message';
import type { MuatanPanggilan, TopikTampil } from '@resolver/panggilan.resolver';
import { JalanCerita } from '@service/cerita-panjang.service';
import { NaskahPercakapan } from '@service/naskah-percakapan.service';
import { buatMesin, JAWABAN_SELESAI, xpPanggilan } from '@service/panggilan.service';
import type { Session } from '@service/session.service';
import { SpeechGrader } from '@service/speech-grader.service';
import { jawabanKosong, MAKS_JAWABAN } from '@service/teks-panggilan.service';
import { nilaiJepang, sasaranJepang } from '@service/japanese-grader.service';
import { bacaanJepang } from '@base/helper/util/furigana.util';
import { perkiraanBaca } from '@base/helper/util/kalimat.util';
import { useEffect, useRef, useState } from 'react';
import { PAS_UNTUK_MISI, SAPAAN } from './misi.component';
import { jawabanDiterima } from './reaksi.util';

/** Lama nada dering (md). */
export const LAMA_DERING = 1800;
/** Lama tokoh tampak berpikir sebelum membalas (md). */
export const LAMA_PIKIR = 700;
/** Lama tokoh tampak senang sesudah jawaban diterima (md). */
export const LAMA_SENANG = 1600;
/** Jeda baca saat suara tidak dipakai (md). */
const JEDA_TANPA_SUARA = 600;
/** Ketuk kedua secepat ini (md) dianggap ketuk ganda, bukan "selesai bicara". */
const JEDA_KETUK_GANDA = 1000;

/** Keadaan layar telepon. */
export type Fase = 'berdering' | 'bicara' | 'giliranmu' | 'berpikir' | 'jeda' | 'selesai';

/** Bahan satu panggilan. */
export interface BahanTelepon {
  session: Session;
  muatan: MuatanPanggilan;
  tokoh: Tokoh;
  topik: TopikTampil;
  /** Babak awal cerita panjang (diabaikan untuk topik lain). */
  babak: number;
}

/** Keadaan dan tindakan satu panggilan. */
export function useTelepon({ session, muatan, tokoh, topik, babak }: BahanTelepon) {
  const inggris = muatan.bahasa === 'english';
  const jepang = muatan.bahasa === 'japanese';
  const bahasa = languageInfo(muatan.bahasa);
  /** Teks yang dibacakan suara: kanji Jepang dibacakan lewat bacaan kana, bahasa lain apa adanya. */
  const teksSuara = (teks: string): string => (jepang ? bacaanJepang(teks) : teks);
  const [{ mesin, cerita }] = useState(() => {
    const panjang = muatan.cerita[topik.id];
    return {
      mesin: buatMesin({
        tokoh, topik, bahasa: muatan.bahasa, pelajar: muatan.pelajar, data: muatan.data, tabel: session.pinyinTable,
        dibatasi: session.modes.restricted, cerita: panjang, babak,
        kocok: <T,>(d: readonly T[]) => session.shuffle(d), acak: session.random,
      }),
      cerita: panjang ? new JalanCerita(panjang, babak) : null,
    };
  });
  const [fase, setFase] = useState<Fase>('berdering');
  const [giliran, setGiliran] = useState<Giliran | null>(null);
  const [jawaban, setJawaban] = useState('');
  const [galat, setGalat] = useState<KunciPesan | null>(null);
  const [merekam, setMerekam] = useState(false);
  const [sementara, setSementara] = useState('');
  /** Mikrofon sudah benar-benar mendengar (sebelumnya pelajar diminta menunggu). */
  const [siap, setSiap] = useState(false);
  const [mikDitolak, setMikDitolak] = useState(false);
  /** Selesai bicara sudah diketuk, hasil dengarnya belum datang. */
  const [memeriksa, setMemeriksa] = useState(false);
  /** Nomor giliran yang membuat tokoh senang; 0 berarti tidak. */
  const [senang, setSenang] = useState(0);
  /** Balasan yang masih dipikirkan tokoh. */
  const tertunda = useRef<Giliran | null>(null);
  const [jumlah, setJumlah] = useState(0);
  /** Bahan misi: sudah menyapa, berapa jawaban yang pas, dan naskahnya sampai tamat. */
  const [capaian, setCapaian] = useState({ sapa: false, pas: 0, tuntas: false });
  const tunda = useTunda();
  /** Nomor giliran: pemberitahuan suara yang datang terlambat diabaikan. */
  const ke = useRef(0);
  const sesi = useRef<SesiDengar | null>(null);
  /** Kapan mikrofon terakhir dinyalakan. */
  const mulaiRekam = useRef(0);

  // XP masuk begitu jawaban terakhir babak atau panggilan diterima (tidak menunggu kalimat penutup, supaya tidak hilang
  // bila ditinggal lewat Back), atau saat panggilan diakhiri sendiri. Yang ditambahkan hanya selisih dari yang sudah masuk.
  const xpMasuk = useRef(0);
  /** Topik ini sudah dicatat selesai dalam telepon ini. */
  const tercatat = useRef(false);
  const masukkanXP = (banyak: number): void => {
    const xp = xpPanggilan(banyak);
    if (xp <= xpMasuk.current) return;
    session.progress.addXP(xp - xpMasuk.current);
    xpMasuk.current = xp;
  };
  useEffect(() => { if (fase === 'selesai') masukkanXP(jumlah); }, [fase]);

  /** Mematikan mikrofon dan membuang hasilnya. */
  const batalkanMik = (): void => {
    sesi.current?.cancel();
    sesi.current = null;
    setMerekam(false);
    setMemeriksa(false);
  };

  // Aplikasi disembunyikan saat merekam: mikrofon dan suara dimatikan.
  useEffect(() => {
    const cek = (): void => {
      if (document.visibilityState !== 'hidden' || !sesi.current) return;
      batalkanMik();
      session.speech.stop();
    };
    document.addEventListener('visibilitychange', cek);
    return () => document.removeEventListener('visibilitychange', cek);
  }, []);

  // Babak dan topik dicatat selesai begitu jawaban terakhirnya diterima, sama seperti XP. Aman dipanggil lagi saat
  // tokoh selesai bicara: `selesai` hanya memberi nomor babak sekali.
  const catatSelesai = (g: Giliran): void => {
    const babakSelesai = cerita?.selesai(g);
    if (babakSelesai) session.progress.finishStoryChapter(topik.id, babakSelesai);
    if (g.tamat && !tercatat.current) {
      tercatat.current = true;
      session.progress.finishCall(topik.id);
    }
  };

  /** Cara tokoh bicara: santai, dengan rekaman suaranya. */
  const gaya = { bahasa: bahasa.voiceLanguage, santai: true, suara: `${bahasa.voiceLanguage.slice(0, 2)}-${tokoh.suara}` };

  /** Dipanggil saat tokoh selesai bicara. */
  const rampung = (g: Giliran): void => {
    catatSelesai(g);
    setFase(g.tamat ? 'selesai' : cerita?.menunggu ? 'jeda' : 'giliranmu');
  };

  /** Membaca satu giliran tokoh, lalu memberikan giliran ke pelajar. */
  const ucapkan = (g: Giliran): void => {
    setGiliran(g);
    setFase('bicara');
    const nomor = ++ke.current;
    const usai = (): void => {
      if (ke.current !== nomor) return;
      ke.current++;
      rampung(g);
    };
    if (session.listeningOff || !session.speech.supported) {
      tunda(JEDA_TANPA_SUARA, usai);
      return;
    }
    session.speech.speak(teksSuara(g.hz), { ...gaya, selesai: usai });
    tunda(perkiraanBaca(teksSuara(g.hz), inggris), usai);
  };

  useEffect(() => {
    tunda(LAMA_DERING, () => ucapkan(mesin.mulai()));
    // Pergi dari halaman: suara dan mikrofon berhenti.
    return () => {
      ke.current++;
      sesi.current?.cancel();
      sesi.current = null;
      session.speech.stop();
    };
    // Panggilan dimulai sekali saat layar dipasang.
  }, []);

  /** Mengirim jawaban pelajar (diketik, dipilih, atau terdengar). */
  const kirim = (teks: string): void => {
    if (fase !== 'giliranmu') return;
    if (jawabanKosong(teks)) {
      setGalat('panggilan.kosong');
      return;
    }
    batalkanMik();
    const bersih = session.modes.restricted ? teks.trim().slice(0, MAKS_JAWABAN) : teks.trim();
    setGalat(null);
    setJawaban(bersih);
    setJumlah((n) => n + 1);
    session.progress.recordStudy();
    const g = mesin.balas(bersih);
    if (g.tamat || g.akhirBabak) {
      masukkanXP(jumlah + 1);
      catatSelesai(g);
    }
    const diterima = giliran !== null && jawabanDiterima(mesin.jenis, giliran, g, bersih, muatan.data.mintaUlang);
    setCapaian((c) => ({ sapa: c.sapa || SAPAAN.test(bersih), pas: c.pas + (diterima ? 1 : 0), tuntas: c.tuntas || g.tamat || g.akhirBabak }));
    // Tokoh menimbang jawabannya sebentar, baru membalas.
    const nomor = ++ke.current;
    session.speech.stop();
    tertunda.current = g;
    setSenang(0);
    setFase('berpikir');
    tunda(LAMA_PIKIR, () => {
      if (ke.current !== nomor) return;
      tertunda.current = null;
      ucapkan(g);
      if (!diterima) return;
      setSenang(nomor);
      tunda(LAMA_SENANG, () => setSenang((n) => (n === nomor ? 0 : n)));
    });
  };

  /** `kirim` terbaru: ketukan yang memotong tokoh terjadi sebelum layar tahu gilirannya sudah pindah. */
  const kirimKini = useRef(kirim);
  kirimKini.current = kirim;

  /** Giliran pelajar, atau tokoh masih bicara dan boleh dipotong (bukan kalimat penutup babak atau panggilan). */
  const bisaBicara = fase === 'giliranmu' || (fase === 'bicara' && giliran !== null && !giliran.tamat && !giliran.akhirBabak);

  /** Satu tombol mikrofon: mulai mendengarkan, atau selesai bicara. */
  const ketukMik = (): void => {
    if (sesi.current) {
      if (Date.now() - mulaiRekam.current >= JEDA_KETUK_GANDA) {
        setMemeriksa(true);
        sesi.current.stop();
      }
      return;
    }
    if (!bisaBicara || session.speakingOff) return;
    // Pemberitahuan suara selesai bisa tidak pernah datang: ketukan sendiri yang mengakhiri giliran tokoh.
    if (fase === 'bicara') {
      ke.current++;
      rampung(giliran!);
    }
    setGalat(null);
    setSementara('');
    setSiap(false);
    setMerekam(true);
    const s = session.recognizer.listen(
      bahasa.speechLocale,
      (t) => { if (sesi.current === s) setSementara(t); },
      () => { if (sesi.current === s) setSiap(true); },
    );
    sesi.current = s;
    mulaiRekam.current = Date.now();
    void s.hasil.then((h) => {
      if (sesi.current !== s) return;
      sesi.current = null;
      setMerekam(false);
      setMemeriksa(false);
      if (h.status === 'ok') {
        const target = (giliran?.saran ?? []).map((x) => x.hz);
        if (jepang) {
          // Jepang: transkripsi yang paling mirip dengan kalimat sasaran (tulisan atau kana) yang dikirim.
          kirimKini.current(nilaiJepang(h.heard, target.flatMap(sasaranJepang)).terbaik);
        } else {
          const penilai = new SpeechGrader(session.pinyinTable);
          const utama = h.heard[0] ?? '';
          // Ngobrol bebas tidak boleh "dibetulkan" jauh dari yang diucapkan.
          kirimKini.current(mesin.jenis === 'obrolan' ? penilai.pick(utama, h.heard, target) : penilai.best(h.heard, target) ?? utama);
        }
      } else if (h.status === 'tidakAda') setGalat('panggilan.tidakAda');
      else if (h.status === 'ditolak') {
        setMikDitolak(true);
        setGalat('panggilan.mikDitolak');
      } else if (h.status === 'galat') setGalat('panggilan.mikGalat');
    });
  };

  /** Mendengar lagi satu kalimat tokoh, biasa atau pelan-pelan. */
  const dengar = (hz: string, pelan = false): void => session.speech.speak(teksSuara(hz), { ...gaya, pelan });

  /** Mendengar lagi kalimat tokoh yang sedang tampil. */
  const ulang = (pelan = false): void => {
    batalkanMik();
    if (giliran) dengar(giliran.hz, pelan);
  };

  /** Lanjut ke babak berikutnya. */
  const lanjut = (): void => {
    if (!(mesin instanceof NaskahPercakapan) || !cerita?.lanjut()) return;
    const g = mesin.babakBerikutnya();
    if (!g) return;
    setJawaban('');
    ucapkan(g);
  };

  /** Berhenti di antara babak. */
  const berhenti = (): void => {
    if (cerita?.berhenti()) setFase('selesai');
  };

  /** Menutup telepon. `false` bila belum ada apa-apa untuk diringkas (langsung kembali ke daftar). */
  const akhiri = (): boolean => {
    ke.current++;
    batalkanMik();
    session.speech.stop();
    if (fase === 'berdering' || jumlah === 0) return false;
    // Balasan yang belum sempat dibacakan tetap dipakai ringkasan (kalimat penutup dan rangkumannya).
    if (tertunda.current) setGiliran(tertunda.current);
    if (jumlah >= JAWABAN_SELESAI && !tercatat.current) session.progress.finishCall(topik.id);
    setFase('selesai');
    return true;
  };

  const ekspresi: EkspresiTokoh = fase === 'berpikir' || memeriksa ? 'berpikir' : senang ? 'senang' : 'biasa';

  return {
    misi: { sapa: capaian.sapa, pas: capaian.pas >= PAS_UNTUK_MISI, tuntas: capaian.tuntas },
    ekspresi, memeriksa, fase, giliran, jawaban, galat, merekam, sementara, siap, jumlah, cerita, jenis: mesin.jenis,
    mikAda: !session.speakingOff && !mikDitolak,
    bisaBicara,
    kirim, ketukMik, batalkanMik, ulang, dengar, lanjut, berhenti, akhiri,
  };
}

/** Semua yang dikembalikan `useTelepon`. */
export type Telepon = ReturnType<typeof useTelepon>;
