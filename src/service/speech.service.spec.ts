// Tes suara dan efek (T14, K5): pemilihan suara, aturan ketukan pengguna dan `voiceschanged`, efek wav,
// peringatan tanpa suara, dan penggantian soal dengar lewat `adapted`.
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buatSesiBrowser } from './browser-session.service';
import { pakaiBahasaTampilan } from '@base/helper/message/tampilan.message';
import { MemoryStorage } from '@base/security/storage.service';
import { EFEK, SoundFX, type PemutarBerkas } from './sound-fx.service';
import { KECEPATAN, SpeechService, pilihSuara, type MesinSuara, type SuaraBrowser, type UcapanBrowser } from './speech.service';
import { teksPeringatanSuara } from '@base/helper/message/peringatan-suara.message';
import { bukaAlamat, ketuk, klik, opsi, petunjukSekarang, tombolBerteks, tutupSemua } from '@base/helper/testing/main-soal.testing';
import { materiNyata } from '@base/helper/testing/materi.testing';
import { tunggu } from '@base/helper/testing/sesi.testing';

afterEach(async () => { vi.useRealTimers(); await tutupSemua(); });

/** Suara contoh. */
const S = (name: string, lang: string, ekstra: Partial<SuaraBrowser> = {}): SuaraBrowser => ({ name, lang, ...ekstra });

/** Mesin suara palsu: daftar suara bisa diganti, ucapan dicatat, kejadian `voiceschanged` bisa dipicu. */
class MesinPalsu implements MesinSuara {
  suara: SuaraBrowser[];
  diucapkan: UcapanBrowser[] = [];
  dibatalkan = 0;
  speaking = false;
  pending = false;
  pendengar: Array<() => void> = [];
  melempar = false;
  constructor(suara: SuaraBrowser[] = []) { this.suara = suara; }
  getVoices(): SuaraBrowser[] { return this.suara; }
  speak(u: UcapanBrowser): void { if (this.melempar) throw new Error('mesin rusak'); this.diucapkan.push(u); }
  cancel(): void { this.dibatalkan += 1; }
  addEventListener(_j: 'voiceschanged', fn: () => void): void { this.pendengar.push(fn); }
  /** Daftar suara berubah (seperti Chrome yang memuat suara belakangan). */
  muat(suara: SuaraBrowser[]): void { this.suara = suara; this.pendengar.forEach((f) => f()); }
}

/** Ucapan palsu. */
const ucapan = (teks: string): UcapanBrowser => ({ text: teks, lang: '', rate: 1, pitch: 1, volume: 1, voice: null });

const SEMUA = [S('Ting-Ting', 'zh-CN', { localService: true }), S('Samantha', 'en-US', { localService: true }), S('Sin-ji', 'zh-HK')];

/** Layanan dengan mesin palsu. */
function buat(mesin: MesinPalsu | null, tambahan: Partial<ConstructorParameters<typeof SpeechService>[0]> = {}) {
  return new SpeechService({ mesin, buatUcapan: ucapan, bahasaBawaan: () => 'zh-CN', batasMs: 100, ...tambahan });
}

describe('pilihSuara', () => {
  it('mendahulukan kode bahasa yang persis, lalu daerah lain; kode Android "zh_CN" dikenali', () => {
    expect(pilihSuara([S('a', 'zh-TW'), S('b', 'zh-CN')], 'zh-CN')?.name).toBe('b');
    expect(pilihSuara([S('a', 'zh_CN')], 'zh-CN')?.name).toBe('a');
    expect(pilihSuara([S('a', 'en-GB'), S('b', 'en-US')], 'en-US')?.name).toBe('b');
    expect(pilihSuara([S('a', 'en-AU')], 'en-US')?.name).toBe('a');
    expect(pilihSuara([S('a', 'zh-TW')], 'zh-CN')?.name).toBe('a');
  });

  it('suara Kanton (zh-HK, yue) tidak dipakai untuk Mandarin; tanpa suara cocok hasilnya null', () => {
    expect(pilihSuara([S('Sin-ji', 'zh-HK'), S('Yue', 'yue-HK')], 'zh-CN')).toBeNull();
    expect(pilihSuara([S('Google 粤語', 'zh-CN')], 'zh-CN')).toBeNull();
    expect(pilihSuara([S('Samantha', 'en-US')], 'zh-CN')).toBeNull();
    expect(pilihSuara([], 'en-US')).toBeNull();
  });

  it('suara bawaan perangkat didahulukan dalam peringkat yang sama', () => {
    expect(pilihSuara([S('online', 'zh-CN'), S('lokal', 'zh-CN', { localService: true })], 'zh-CN')?.name).toBe('lokal');
  });
});

describe('pilihSuara: mutu suara', () => {
  const lokal = { localService: true, default: true };
  it('suara lelucon bawaan Apple tidak pernah dipakai, walau ditandai bawaan dan urutan pertama', () => {
    const daftar = [S('Albert', 'en-US', lokal), S('Bad News', 'en-US', lokal), S('Zarvox', 'en-US', lokal), S('Samantha', 'en-US', { localService: true })];
    expect(pilihSuara(daftar, 'en-US')?.name).toBe('Samantha');
    expect(pilihSuara([S('Albert', 'en-US', lokal)], 'en-US')).toBeNull();
  });

  it('suara robot Eloquence (Eddy, Flo, dan lainnya) kalah dari suara biasa', () => {
    expect(pilihSuara([S('Eddy (Chinese (China mainland))', 'zh-CN', lokal), S('Tingting', 'zh-CN', { localService: true })], 'zh-CN')?.name).toBe('Tingting');
    expect(pilihSuara([S('Flo (Japanese (Japan))', 'ja-JP', lokal), S('Kyoko', 'ja-JP', { localService: true })], 'ja-JP')?.name).toBe('Kyoko');
  });

  it('suara robot tetap dipakai bila hanya itu yang ada, tetapi tidak mengalahkan daerah cadangan yang biasa', () => {
    const eddy = S('Eddy (Chinese (China mainland))', 'zh-CN', lokal);
    expect(pilihSuara([eddy], 'zh-CN')?.name).toBe(eddy.name);
    expect(pilihSuara([eddy, S('Meijia', 'zh-TW')], 'zh-CN')?.name).toBe('Meijia');
  });

  it('Chrome di komputer: suara Google (lebih jelas) mengalahkan suara ringkas perangkat, hanya saat ada internet', () => {
    const daftar = [S('Tingting', 'zh-CN', { localService: true, default: true }), S('Google 普通话（中国大陆）', 'zh-CN')];
    expect(pilihSuara(daftar, 'zh-CN')?.name).toContain('Google');
    expect(pilihSuara(daftar, 'zh-CN', false)?.name).toBe('Tingting');
    expect(pilihSuara([...daftar, S('Lilian (Premium)', 'zh-CN', { localService: true })], 'zh-CN')?.name).toBe('Lilian (Premium)');
  });

  it('nama suara Google Mandarin daratan memakai spasi tak putus: tetap dikenali, tidak kalah dari suara Taiwan', () => {
    const daftar = [S('Google\u00a0普通话（中国大陆）', 'zh-CN'), S('Google 國語（臺灣）', 'zh-TW'), S('Tingting', 'zh-CN', { localService: true })];
    expect(pilihSuara(daftar, 'zh-CN')?.lang).toBe('zh-CN');
    expect(pilihSuara(daftar, 'zh-CN')?.name).toContain('普通话');
  });

  it('suara mutu tinggi didahulukan (Premium, Enhanced, Natural), dikenali juga dari voiceURI', () => {
    const biasa = S('Tingting', 'zh-CN', lokal);
    expect(pilihSuara([biasa, S('Lilian (Premium)', 'zh-CN', { localService: true })], 'zh-CN')?.name).toBe('Lilian (Premium)');
    expect(pilihSuara([biasa, S('Microsoft Xiaoxiao Online (Natural) - Chinese', 'zh-CN')], 'zh-CN')?.name).toContain('Xiaoxiao');
    expect(pilihSuara([biasa, S('Yue', 'zh-CN', { localService: true, voiceURI: 'com.apple.voice.enhanced.zh-CN.Yue' })], 'zh-CN')?.name).toBe('Yue');
  });
});

describe('SpeechService: daftar suara dan voiceschanged', () => {
  it('daftar sudah ada: siap seketika; hasVoice sesuai isi', async () => {
    const s = buat(new MesinPalsu(SEMUA));
    await s.ready();
    expect(s.supported).toBe(true);
    expect(s.hasVoice('zh-CN')).toBe(true);
    expect(s.hasVoice('en-US')).toBe(true);
  });

  it('daftar kosong saat mulai: sebelum siap dianggap ada (jangan menuduh dulu); voiceschanged menyiapkan dan menetapkan', async () => {
    const mesin = new MesinPalsu([]);
    const s = buat(mesin, { batasMs: 10_000 });
    expect(s.hasVoice('zh-CN')).toBe(true);
    let siap = false;
    void s.ready().then(() => { siap = true; });
    await tunggu(1);
    expect(siap).toBe(false);
    mesin.muat([S('Samantha', 'en-US')]);
    await s.ready();
    expect(siap).toBe(true);
    expect(s.hasVoice('zh-CN')).toBe(false);
    expect(s.hasVoice('en-US')).toBe(true);
    mesin.muat([...SEMUA]);
    expect(s.hasVoice('zh-CN')).toBe(true); // suara Mandarin dipasang kemudian
  });

  it('batas waktu: ready() tetap selesai walau voiceschanged tidak pernah datang', async () => {
    vi.useFakeTimers();
    const s = buat(new MesinPalsu([]), { batasMs: 1500 });
    let siap = false;
    void s.ready().then(() => { siap = true; });
    await vi.advanceTimersByTimeAsync(1400);
    expect(siap).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(siap).toBe(true);
  });

  it('daftar yang sama sekali kosong sesudah menunggu dianggap "tidak diketahui" (ada); tanpa mesin tidak ada suara', async () => {
    vi.useFakeTimers();
    const s = buat(new MesinPalsu([]), { batasMs: 50 });
    await vi.advanceTimersByTimeAsync(100);
    expect(s.hasVoice('zh-CN')).toBe(true);
    const tanpa = buat(null);
    expect(tanpa.supported).toBe(false);
    await tanpa.ready();
    expect(tanpa.hasVoice('zh-CN')).toBe(false);
    tanpa.speak('你好');
    tanpa.speakAuto('你好');
    tanpa.speakSequence(['你好']);
    tanpa.stop();
    tanpa.unlock();
  });

  it('daftar berisi suara tetapi tanpa Mandarin: hasVoice("zh-CN") salah (kasus peringatan)', () => {
    const s = buat(new MesinPalsu([S('Samantha', 'en-US'), S('Sin-ji', 'zh-HK')]));
    expect(s.hasVoice('zh-CN')).toBe(false);
  });
});

describe('SpeechService: membaca', () => {
  it('memakai suara terpilih, bahasa dari Hanzi, kecepatan normal dan pelan', () => {
    const mesin = new MesinPalsu(SEMUA);
    const s = buat(mesin, { bahasaBawaan: () => 'en-US' });
    s.speak('你好');
    s.speak('Hello', { pelan: true });
    const [a, b] = mesin.diucapkan;
    expect(a).toMatchObject({ text: '你好', lang: 'zh-CN', rate: KECEPATAN.normal, volume: 1 });
    expect(a!.voice?.name).toBe('Ting-Ting');
    expect(b).toMatchObject({ text: 'Hello', lang: 'en-US', rate: KECEPATAN.pelan });
    expect(b!.voice?.name).toBe('Samantha');
    expect(KECEPATAN.pelan).toBeLessThan(KECEPATAN.normal);
  });

  it('bahasa bisa ditentukan pemanggil; teks kosong tidak dibacakan; bacaan lama dibatalkan dulu bila masih jalan', () => {
    const mesin = new MesinPalsu(SEMUA);
    const s = buat(mesin);
    s.speak('Hello', { bahasa: 'en-US' });
    expect(mesin.diucapkan[0]!.lang).toBe('en-US');
    s.speak('   ');
    expect(mesin.diucapkan).toHaveLength(1);
    expect(mesin.dibatalkan).toBe(0);
    mesin.speaking = true;
    s.speak('你好');
    expect(mesin.dibatalkan).toBe(1);
    mesin.speaking = false;
    mesin.pending = true;
    s.speak('再见');
    expect(mesin.dibatalkan).toBe(2);
  });

  it('Video Call (santai): lebih lambat dari normal dan nada suara asli; selesai atau terputus sama-sama memanggil', () => {
    const mesin = new MesinPalsu(SEMUA);
    const s = buat(mesin);
    let selesai = 0;
    s.speak('你好', { santai: true, selesai: () => { selesai++; } });
    const u = mesin.diucapkan.at(-1)!;
    expect(u).toMatchObject({ rate: KECEPATAN.telepon, pitch: 1 });
    expect(KECEPATAN).toEqual({ normal: 0.75, telepon: 0.6, pelan: 0.5 });
    u.onend!();
    u.onerror!();
    expect(selesai).toBe(2);
  });

  it('Video Call: tiap kalimat dibaca sendiri (ada jeda), selesai baru dikabarkan sesudah kalimat terakhir', () => {
    const mesin = new MesinPalsu(SEMUA);
    const s = buat(mesin);
    let selesai = 0;
    s.speak('你好！今天过得怎么样？', { santai: true, selesai: () => { selesai++; } });
    s.speak('Hi there! It costs 3.5 dollars.', { bahasa: 'en-US', santai: true });
    expect(mesin.diucapkan.map((u) => u.text)).toEqual(['你好！', '今天过得怎么样？', 'Hi there!', 'It costs 3.5 dollars.']);
    expect(mesin.diucapkan[0]!.onend).toBeFalsy();
    mesin.diucapkan[1]!.onend!();
    expect(selesai).toBe(1);
    s.speak('你好！再见！');
    expect(mesin.diucapkan).toHaveLength(5);
  });

  it('speakAuto hanya membaca bila diizinkan (mis. soal dengar tidak dimatikan)', () => {
    const mesin = new MesinPalsu(SEMUA);
    let boleh = false;
    const s = buat(mesin, { autoAktif: () => boleh });
    s.speakAuto('你好');
    expect(mesin.diucapkan).toHaveLength(0);
    boleh = true;
    s.speakAuto('你好');
    expect(mesin.diucapkan).toHaveLength(1);
  });

  it('speakSequence membacakan semua baris berurutan, melewati yang kosong', () => {
    const mesin = new MesinPalsu(SEMUA);
    buat(mesin).speakSequence(['你好', ' ', '再见']);
    expect(mesin.diucapkan.map((u) => u.text)).toEqual(['你好', '再见']);
  });

  it('stop membatalkan; galat mesin tidak pernah keluar', () => {
    const mesin = new MesinPalsu(SEMUA);
    const s = buat(mesin);
    s.stop();
    expect(mesin.dibatalkan).toBe(1);
    mesin.melempar = true;
    expect(() => { s.speak('你好'); s.speakSequence(['你好']); s.unlock(); }).not.toThrow();
  });
});

describe('SpeechService: aturan ketukan pengguna (iOS Safari)', () => {
  it('unlock membunyikan ucapan senyap tepat sekali', () => {
    const mesin = new MesinPalsu(SEMUA);
    const s = buat(mesin);
    s.unlock();
    s.unlock();
    expect(mesin.diucapkan).toHaveLength(1);
    expect(mesin.diucapkan[0]).toMatchObject({ text: ' ', volume: 0 });
  });

  it('sesi browser: ketukan pertama (di mana saja) membuka kunci sekali, lalu pendengar dilepas', () => {
    const mesin = new MesinPalsu(SEMUA);
    const { pasangPembukaSuara } = buatSesiBrowser({ storage: new MemoryStorage(), mesin, buatUcapan: ucapan, win: window, buatPemutar: () => pemutarPalsu().p });
    pasangPembukaSuara();
    expect(mesin.diucapkan).toHaveLength(0);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(mesin.diucapkan).toHaveLength(1);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(mesin.diucapkan).toHaveLength(1);
  });
});

/** Pemutar berkas palsu yang mencatat pemakaiannya. */
function pemutarPalsu(menolak = false) {
  const catatan = { diputar: 0, awal: [] as number[] };
  const p: PemutarBerkas = {
    currentTime: 5, volume: 1,
    play() { catatan.diputar += 1; catatan.awal.push(p.currentTime); return menolak ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve(); },
  };
  return { p, catatan };
}

describe('SoundFX', () => {
  it('memuat empat efek dengan alamat dan volume yang benar; berkasnya ada dan wav', () => {
    const url: string[] = [];
    const pemutar = new Map<string, PemutarBerkas>();
    const fx = new SoundFX({ dasar: './sounds/', buat: (u) => { url.push(u); const { p } = pemutarPalsu(); pemutar.set(u, p); return p; } });
    expect(fx.tersedia.sort()).toEqual(['complete', 'correct', 'match', 'wrong']);
    expect(url.sort()).toEqual(['./sounds/complete.wav', './sounds/correct.wav', './sounds/match.wav', './sounds/wrong.wav']);
    expect(pemutar.get('./sounds/complete.wav')!.volume).toBe(0.8);
    expect(pemutar.get('./sounds/correct.wav')!.volume).toBe(0.7);
    for (const e of Object.values(EFEK)) {
      const isi = fs.readFileSync(path.join(process.cwd(), 'public/sounds', e.berkas));
      expect(isi.subarray(0, 4).toString()).toBe('RIFF');
    }
  });

  it('play mengulang dari awal; mati bila tidak aktif; penolakan putar otomatis dan galat tidak keluar', async () => {
    const { p, catatan } = pemutarPalsu(true);
    let aktif = true;
    const fx = new SoundFX({ buat: () => p, aktif: () => aktif });
    fx.play('correct');
    expect(catatan.diputar).toBe(1);
    expect(catatan.awal).toEqual([0]); // selalu diputar dari awal, walau pemutar sedang di tengah
    expect(p.currentTime).toBe(0);
    await tunggu(1); // penolakan sudah ditangkap (tidak ada galat tak tertangani)
    aktif = false;
    fx.play('wrong');
    expect(catatan.diputar).toBe(1);
    const rusak = new SoundFX({ buat: () => { throw new Error('tak ada Audio'); } });
    expect(rusak.tersedia).toEqual([]);
    expect(() => rusak.play('correct')).not.toThrow();
  });
});

describe('sesi browser: izin suara dan efek mengikuti pengaturan', () => {
  it('tanpa suara Mandarin: listeningOff menyala dan pembacaan otomatis serta efek berhenti; suara Inggris tetap ada', () => {
    const mesin = new MesinPalsu([S('Samantha', 'en-US')]);
    const efek = pemutarPalsu();
    const { session } = buatSesiBrowser({ storage: new MemoryStorage(), mesin, buatUcapan: ucapan, buatPemutar: () => efek.p });
    expect(session.voiceMissing).toBe(true);
    expect(session.listeningOff).toBe(true);
    session.speech.speakAuto('你好');
    session.sound.play('correct');
    expect(mesin.diucapkan).toHaveLength(0);
    expect(efek.catatan.diputar).toBe(0);
    session.speech.speak('你好'); // ketukan tombol suara tetap dicoba
    expect(mesin.diucapkan).toHaveLength(1);
    session.setLanguage('english');
    expect(session.voiceMissing).toBe(false);
    expect(session.voiceLanguage).toBe('en-US');
  });

  it('dengan suara lengkap: bacaan otomatis dan efek bunyi; efek bisa dimatikan lewat pengaturan', () => {
    const mesin = new MesinPalsu(SEMUA);
    const efek = pemutarPalsu();
    const { session } = buatSesiBrowser({ storage: new MemoryStorage(), mesin, buatUcapan: ucapan, buatPemutar: () => efek.p });
    session.speech.speakAuto('你好');
    session.sound.play('correct');
    expect(mesin.diucapkan).toHaveLength(1);
    expect(efek.catatan.diputar).toBe(1);
    session.soundEffectsOn = false;
    session.sound.play('wrong');
    expect(efek.catatan.diputar).toBe(1);
    session.soundEffectsOn = true;
    session.userListeningOff = true; // "tidak bisa mendengar" mematikan efek dan bacaan otomatis
    session.sound.play('wrong');
    session.speech.speakAuto('再见');
    expect(efek.catatan.diputar).toBe(1);
    expect(mesin.diucapkan).toHaveLength(1);
  });
});

describe('peringatan dan penggantian soal dengar di layar', () => {
  /** Sesi uji browser dengan materi nyata (tanpa jaringan) dan mesin suara palsu. */
  async function sesiDenganMesin(mesin: MesinPalsu | null) {
    const { session } = buatSesiBrowser({ storage: new MemoryStorage(), mesin, buatUcapan: ucapan, buatPemutar: () => pemutarPalsu().p });
    (session as unknown as { fetcher: unknown }).fetcher = (url: string) => Promise.resolve(materiNyata(url.includes('course_en') ? 'english' : 'mandarin'));
    session.modes.chooseKids(); // lewati layar pilih mode
    session.tampilan.pilih('id'); // teks yang diperiksa berbahasa Indonesia
    return session;
  }

  it('teks peringatan menyebut bahasa dan penyebabnya', () => {
    pakaiBahasaTampilan('id');
    expect(teksPeringatanSuara('mandarin')).toContain('belum punya suara bahasa Mandarin');
    expect(teksPeringatanSuara('english')).toContain('bahasa Inggris');
    expect(teksPeringatanSuara('mandarin', false)).toContain('Browser ini belum bisa mengeluarkan suara');
  });

  it('peta menampilkan peringatan setelah daftar suara diketahui tidak punya Mandarin, dan menyembunyikannya saat suara dipasang', async () => {
    const mesin = new MesinPalsu([]);
    const session = await sesiDenganMesin(mesin);
    const { akar } = await bukaAlamat(session, '/peta');
    expect(akar.querySelector('.peringatan')).toBeNull(); // daftar belum siap: jangan menuduh
    mesin.muat([S('Samantha', 'en-US')]);
    await tunggu(2);
    expect(akar.querySelector('.peringatan')?.textContent).toContain('belum punya suara bahasa Mandarin');
  });

  it('browser tanpa mesin suara: peringatan khusus di peta dan di pelajaran', async () => {
    const session = await sesiDenganMesin(null);
    const { akar } = await bukaAlamat(session, '/peta');
    await tunggu(2);
    expect(akar.querySelector('.peringatan')?.textContent).toContain('Browser ini belum bisa mengeluarkan suara');
  });

  it('pelajaran tanpa suara Mandarin: soal dengar menjadi soal baca "Apa arti kalimat ini?", toast hanya sekali per kunjungan', async () => {
    const mesin = new MesinPalsu([S('Samantha', 'en-US')]);
    const session = await sesiDenganMesin(mesin);
    session.modes.chooseAdult();
    (session as unknown as { fetcher: unknown }).fetcher = () => Promise.resolve({
      title: 'U', sections: [{ id: 's', title: 'S', subtitle: '', units: [{ id: 'u', title: 'U', subtitle: '', color: '#000', lessons: [
        { id: 'x-1', title: 'X', subtitle: '', icon: 'book.fill', exercises: [
          { type: 'listen', key: 'zh:1', prompt: 'Dengarkan, lalu pilih artinya', audio: '你好', options: ['Halo', 'Dadah'] },
          { type: 'listen', key: 'zh:2', prompt: 'Dengarkan', audio: 'bà', options: ['bà', 'pà'] },
          { type: 'choice', key: 'zh:3', prompt: 'Arti?', options: ['A', 'B'] },
        ] },
        { id: 'x-2', title: 'Y', subtitle: '', icon: 'book.fill', exercises: [{ type: 'choice', key: 'zh:4', prompt: 'Arti?', options: ['A', 'B'] }] },
      ] }] }],
    });
    session.progress.setFreeMode(true);
    const { akar } = await bukaAlamat(session, '/pelajaran/x-1');
    expect(akar.querySelector('.toast')?.textContent).toContain('belum punya suara bahasa Mandarin');
    // soal dengar pertama diganti soal baca; soal dengar kedua (opsi pinyin) tak bisa diganti dan dilewati
    expect(petunjukSekarang(akar)).toBe('Apa arti kalimat ini?');
    expect(akar.querySelector('.dengar')).toBeNull();
    expect(akar.querySelector('.kartu-soal__isi')?.textContent).toBe('你好');
    expect(tombolBerteks(akar, 'Lagi tidak bisa dengar')).toBeNull();
    ketuk(opsi(akar, 'Halo'));
    klik(akar, 'Periksa');
    klik(akar, 'Lanjut');
    expect(petunjukSekarang(akar)).toBe('Arti?');
    const b = await bukaAlamat(session, '/pelajaran/x-2');
    expect(b.akar.querySelector('.toast')).toBeNull();
  });

  it('soal dengar dan efek benar/salah/selesai berbunyi lewat pemutar nyata selama pelajaran', async () => {
    const mesin = new MesinPalsu(SEMUA);
    const diputar: string[] = [];
    const { session } = buatSesiBrowser({
      storage: new MemoryStorage(), mesin, buatUcapan: ucapan,
      buatPemutar: (url) => ({ currentTime: 0, volume: 1, play() { diputar.push(url.split('/').pop()!); } }),
    });
    (session as unknown as { fetcher: unknown }).fetcher = () => Promise.resolve({
      title: 'U', sections: [{ id: 's', title: 'S', subtitle: '', units: [{ id: 'u', title: 'U', subtitle: '', color: '#000', lessons: [
        { id: 'x-1', title: 'X', subtitle: '', icon: 'book.fill', exercises: [{ type: 'choice', key: 'zh:1', prompt: 'Arti?', options: ['A', 'B'] }] },
      ] }] }],
    });
    session.modes.chooseAdult();
    session.tampilan.pilih('id'); // nama tombol yang diketuk berbahasa Indonesia
    const { akar } = await bukaAlamat(session, '/pelajaran/x-1');
    ketuk(opsi(akar, 'B'));
    klik(akar, 'Periksa');
    klik(akar, 'Lanjut');
    ketuk(opsi(akar, 'A'));
    klik(akar, 'Periksa');
    klik(akar, 'Lanjut');
    expect(diputar).toEqual(['wrong.wav', 'correct.wav', 'complete.wav']);
  });
});

describe('SpeechService: rekaman tokoh Video Call', () => {
  /** Pemutar palsu: mencatat berkas yang diputar. */
  const buatPemutar = () => {
    const p = { src: '', playbackRate: 1, onended: null as (() => void) | null, onerror: null as (() => void) | null, diputar: [] as string[], jeda: 0, gagal: false,
      play() { p.diputar.push(p.src); return p.gagal ? Promise.reject(new Error('offline')) : Promise.resolve(); }, pause() { p.jeda++; } };
    return p;
  };
  const cari = (_s: string, teks: string) => teks.split('|').map((kalimat) => ({ kalimat, alamat: kalimat.startsWith('tanpa') ? null : `suara/${kalimat}.m4a` }));
  const siap = () => {
    const mesin = new MesinPalsu(SEMUA);
    const p = buatPemutar();
    let selesai = 0;
    const s = buat(mesin, { cari, pemutar: p });
    const ucap = (teks: string, pelan = false) => s.speak(teks, { santai: true, pelan, suara: 'zh-w', selesai: () => { selesai++; } });
    return { mesin, p, s, ucap, selesai: () => selesai };
  };

  it('memutar rekaman berurutan tanpa suara perangkat; selesai sesudah yang terakhir', () => {
    const { mesin, p, ucap, selesai } = siap();
    ucap('a|b');
    expect(p.diputar).toEqual(['suara/a.m4a']);
    p.onended!();
    expect(p.diputar).toEqual(['suara/a.m4a', 'suara/b.m4a']);
    expect(selesai()).toBe(0);
    p.onended!();
    expect(selesai()).toBe(1);
    expect(mesin.diucapkan).toHaveLength(0);
  });

  it('kalimat tanpa rekaman (mis. menyebut nama sendiri) dibaca suara perangkat, lalu lanjut', () => {
    const { mesin, p, ucap, selesai } = siap();
    ucap('tanpa nama|b');
    expect(mesin.diucapkan.map((u) => u.text)).toEqual(['tanpa nama']);
    mesin.diucapkan[0]!.onend!();
    expect(p.diputar).toEqual(['suara/b.m4a']);
    p.onended!();
    expect(selesai()).toBe(1);
  });

  it('berkas gagal diputar (offline): suara perangkat mengambil alih sekali saja', async () => {
    const { mesin, p, ucap } = siap();
    p.gagal = true;
    ucap('a');
    p.onerror!();
    await Promise.resolve();
    await Promise.resolve();
    expect(mesin.diucapkan.map((u) => u.text)).toEqual(['a']);
  });

  it('pelajaran (tanpa tokoh) juga memakai rekaman, suara wanita menurut bahasanya; speakSequence berurutan', () => {
    const minta: string[] = [];
    const mesin = new MesinPalsu(SEMUA);
    const p = buatPemutar();
    const s = buat(mesin, { cari: (suara, teks) => { minta.push(suara); return cari(suara, teks); }, pemutar: p });
    s.speak('a');
    s.speak('b', { bahasa: 'ja-JP' });
    expect(minta).toEqual(['zh-w', 'ja-w']);
    p.diputar.length = 0;
    s.speakSequence(['c', 'd']);
    p.onended!();
    expect(p.diputar).toEqual(['suara/c.m4a', 'suara/d.m4a']);
    expect(mesin.diucapkan).toHaveLength(0);
  });

  it('pelan memperlambat rekaman; stop menghentikan rangkaian', () => {
    const { p, s, ucap, selesai } = siap();
    ucap('a|b', true);
    expect(p.playbackRate).toBe(0.75);
    const lanjutLama = p.onended!;
    s.stop();
    expect(p.jeda).toBeGreaterThan(0);
    lanjutLama();
    expect(p.diputar).toEqual(['suara/a.m4a']);
    expect(selesai()).toBe(0);
  });
});

describe('suara perangkat diminta', () => {
  it('rekaman diabaikan', () => {
    const diucapkan: string[] = [];
    const mesin = { speaking: false, pending: false, getVoices: () => [], addEventListener: () => {}, cancel: () => {}, speak: (u: { text?: string }) => { diucapkan.push(u.text!); } };
    const s = new SpeechService({
      mesin, buatUcapan: (text) => ({ text }) as never, pemutar: { play: () => Promise.resolve(), pause: () => {} } as never,
      cari: () => [{ kalimat: '妈', alamat: 'suara/x.m4a' }],
    });
    s.speak('妈', { perangkat: true });
    expect(diucapkan).toEqual(['妈']);
  });
});
