// Halaman Profil: nama dan tingkat, bahasa yang dipelajari, statistik, target harian, pengaturan (mode Anak/Dewasa,
// nama di pelajaran, mode bebas, efek suara, pinyin, latihan suara), cadangan kemajuan, tentang, dan atur ulang.
// Padanan `ProfileView` di iOS, pengingat harian; tanpa PIN orang tua
// dan buku PDF.
import { Kartu, BatangKemajuan, PenandaMemuat, SaklarGeser, Tombol, PanggungDesa, TokohDesa } from '@base/components/atoms';
import { BarisPengaturan, GrupPilihan, KotakAngka, KotakTanya, PilihTampilan, TombolPasang } from '@base/components/molecules';
import { AlbumStiker, PemberitahuanAplikasi } from '@base/components/organisms';
import { TataLetakBertab, TataLetakSatuKolom } from '@base/components/templates';
import { ALL_LANGUAGES, languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import type { Course } from '@base/entity/course.model';
import { allLessons } from '@base/entity/course.model';
import { pesan } from '@base/helper/message/id.message';
import { angka } from '@base/helper/util/teks.util';
import { kunciTingkat } from '@base/helper/util/tingkat.util';
import { useHalaman, useLangganan, usePemuat, usePwa, useRouter, useSession, useTanya } from '@base/hooks';
import { resolveProfil } from '@resolver/profil.resolver';
import { tesTersedia } from '@service/placement.service';
import { albumStiker } from '@service/stiker.service';
import { useRef, useState } from 'react';
import { BagianAkun } from './bagian-akun.component';
import { BagianCadangan } from './bagian-cadangan.component';
import { BagianMingguan } from './bagian-mingguan.component';
import { BagianPengingat } from './bagian-pengingat.component';
import { BagianSuara } from './bagian-suara.component';
import { KartuNama } from './kartu-nama.component';
import { KepalaProfil } from './kepala-profil.component';
import './profil.page.css';

/** Halaman profil: memuat materi dulu (lewat resolver), dan tetap memakai materi lama selama materi baru dimuat. */
export function ProfilPage() {
  const session = useSession();
  useLangganan(session.progress);
  useLangganan(session.modes);
  const baru = usePemuat(() => resolveProfil(session), [session, session.language, session.modes.mode]);
  // Saat bahasa atau mode berganti, halaman tidak dikosongkan: materi terakhir tetap dipakai sampai yang baru siap.
  const terakhir = useRef<Course | null>(null);
  if (baru) terakhir.current = baru;
  const course = terakhir.current;
  if (!course) return <TataLetakBertab aktif="profil"><PenandaMemuat /></TataLetakBertab>;
  return <ProfilIsi course={course} />;
}

/** Isi profil setelah materi siap. */
function ProfilIsi({ course }: { course: Course }) {
  const session = useSession();
  const progress = session.progress;
  const akar = useHalaman<HTMLElement>(pesan('profil.judul'));
  const { tanya, dialog } = useTanya();
  const pwa = usePwa();
  const router = useRouter();
  const [kabarReset, setKabarReset] = useState('');
  const semua = allLessons(course);
  const selesai = semua.filter((l) => progress.isCompleted(l)).length;
  const bahasa = progress.language;
  const mode = session.modes.mode;
  const tabel = session.pinyinTable;

  /** Pindah mode; ke Mode Dewasa ditanya dulu karena soal bicara memakai mikrofon dan server browser. */
  const pilihMode = async (id: string): Promise<void> => {
    if (id === 'anak') { session.modes.chooseKids(); return; }
    if (mode === 'dewasa') return;
    const setuju = await tanya({ judul: pesan('profil.mode.ganti.judul'), pesan: pesan('profil.mode.ganti.isi'), ya: pesan('profil.mode.ganti.ya'), batal: pesan('umum.batal') });
    if (setuju) session.modes.chooseAdult();
  };

  /** Atur ulang kemajuan setelah konfirmasi. */
  const aturUlang = async (): Promise<void> => {
    const setuju = await tanya({ judul: pesan('profil.reset.judul'), pesan: pesan('profil.reset.isi'), ya: pesan('profil.reset.ya'), batal: pesan('umum.batal'), berbahaya: true });
    if (!setuju) return;
    session.resetBelajar();
    setKabarReset(pesan('profil.reset.selesai'));
  };

  const pilihanBahasa = ALL_LANGUAGES.map((b) => ({
    id: b, judul: languageInfo(b).name, hiasan: languageInfo(b).simbol, label: pesan('profil.bahasa.pilih', { bahasa: languageInfo(b).name }),
  }));
  const pilihanMode = [
    { id: 'anak', judul: pesan('profil.mode.anak'), keterangan: pesan('profil.mode.anak.ket') },
    { id: 'dewasa', judul: pesan('profil.mode.dewasa'), keterangan: pesan('profil.mode.dewasa.ket') },
  ];
  const ketMode = pesan(mode === 'dewasa' ? 'profil.mode.dewasa.isi' : 'profil.mode.anak.isi');

  return (
    <TataLetakBertab aktif="profil" bahasa={bahasa}>
      <TataLetakSatuKolom akarRef={akar} kelas="profil">
        <h1 className="sr-saja" tabIndex={-1}>{pesan('profil.judul')}</h1>
        <div className="profil__kolom">
          <PanggungDesa tempat="taman" kelas="panggung-desa--kepala"><TokohDesa nama="pipit" ukuran={96} /><TokohDesa nama="kura" ukuran={104} tunda={1} /></PanggungDesa>
          <PemberitahuanAplikasi {...pwa} petunjukPasang={false} />
          <KepalaProfil
            nama={progress.userName}
            tingkat={pesan('profil.pelajar', { bahasa: languageInfo(bahasa).name, tingkat: pesan(kunciTingkat(bahasa, progress.completedInLanguage)) })}
            onSimpan={(nama) => progress.setUserName(nama)}
          />

          {session.akun.aktif ? <BagianAkun akun={session.akun} samarkan={session.modes.restricted} tanya={tanya} /> : null}
          <TombolPasang cara={pwa.caraPasang} pasang={pwa.pasang} />

          <section className="profil__bagian" aria-labelledby="profil-tampilan">
            <h2 id="profil-tampilan" className="judul">{pesan('tampilan.judul')}</h2>
            <PilihTampilan bahasa={session.tampilan.bahasa} onPilih={(b) => session.tampilan.pilih(b)} />
            <p className="teks-kedua profil__catatan">{pesan('tampilan.ket')}</p>
          </section>

          <section className="profil__bagian" aria-labelledby="profil-bahasa">
            <h2 id="profil-bahasa" className="judul">{pesan('profil.bahasa.judul')}</h2>
            <GrupPilihan nama={pesan('profil.bahasa.judul')} pilihan={pilihanBahasa} terpilih={bahasa} onPilih={(b) => { if (b !== bahasa) session.setLanguage(b as AppLanguage); }} />
            <p className="teks-kedua profil__catatan">{pesan('profil.bahasa.ket')}</p>
          </section>

          <section className="profil__bagian" aria-labelledby="profil-statistik">
            <h2 id="profil-statistik" className="judul">{pesan('profil.statistik.judul')}</h2>
            <div className="profil__angka">
              <KotakAngka ikon="periksa" nilai={angka(progress.displayStreak)} label={pesan('profil.statistik.beruntun')} />
              <KotakAngka ikon="berlian" nilai={angka(progress.xp)} label={pesan('profil.statistik.xp')} />
              <KotakAngka ikon="toga" nilai={`${angka(selesai)}/${angka(semua.length)}`} label={pesan('profil.statistik.selesai')} />
            </div>
          </section>

          <BagianMingguan laporan={progress.laporanMingguan()} bahasaTampilan={session.tampilan.bahasa} />

          <AlbumStiker album={albumStiker(semua, (l) => progress.isCompleted(l))} />

          <section className="profil__bagian" aria-labelledby="profil-target">
            <h2 id="profil-target" className="judul">{pesan('profil.target.judul')}</h2>
            <Kartu kelas="profil__kartu">
              <p className="profil__judul-kecil">{pesan('profil.target.isi', { xp: angka(progress.todayXP), target: progress.dailyGoal })}</p>
              <BatangKemajuan nilai={Math.min(1, progress.todayXP / Math.max(1, progress.dailyGoal))} label={pesan('profil.target.judul')} />
            </Kartu>
          </section>

          {tesTersedia(course) ? <Tombol gaya="kedua" onKlik={() => router.go('/tes-penempatan')}>{pesan('tes.judul')}</Tombol> : null}

          <BagianCadangan session={session} tanya={tanya} onDipulihkan={() => setKabarReset('')} />
        </div>

        <div className="profil__kolom">
          <section className="profil__bagian" aria-labelledby="profil-pengaturan">
            <h2 id="profil-pengaturan" className="judul">{pesan('profil.pengaturan.judul')}</h2>
            <GrupPilihan nama={pesan('profil.mode.pilih')} pilihan={pilihanMode} terpilih={mode === 'dewasa' ? 'dewasa' : 'anak'} onPilih={(id) => { void pilihMode(id); }} />
            <p className="teks-kedua profil__catatan">{ketMode}</p>
            <p className="teks-kedua profil__catatan">{pesan('profil.mode.privasi')}</p>
            <KartuNama
              bahasa={bahasa} nama={progress.learnerName((hz) => tabel.teks(hz))} namaMandarin={progress.chineseName}
              pinyinDari={(hz) => tabel.teks(hz)} onSimpanMandarin={(hz) => progress.setChineseName(hz)}
            />
            <BarisPengaturan judul={pesan('profil.bebas.judul')} keterangan={pesan('profil.bebas.ket')}>
              <SaklarGeser aktif={progress.freeMode} label={pesan('profil.bebas.judul')} onUbah={(nyala) => progress.setFreeMode(nyala)} />
            </BarisPengaturan>
            <BarisPengaturan judul={pesan('profil.efek.judul')} keterangan={pesan('profil.efek.ket')}>
              <SaklarGeser aktif={session.soundEffectsOn} label={pesan('profil.efek.judul')} onUbah={(nyala) => { session.soundEffectsOn = nyala; if (nyala) session.sound.play('correct'); }} />
            </BarisPengaturan>
            <BarisPengaturan judul={pesan('profil.pinyin.judul', { label: languageInfo(bahasa).readingLabel })} keterangan={pesan(`profil.pinyin.ket.${bahasa}`)}>
              <SaklarGeser aktif={session.showPinyin} label={pesan('profil.pinyin.judul', { label: languageInfo(bahasa).readingLabel })} onUbah={(nyala) => { session.showPinyin = nyala; }} />
            </BarisPengaturan>
          </section>

          <BagianSuara session={session} />

          <BagianPengingat session={session} />

          <section className="profil__bagian" aria-labelledby="profil-tentang">
            <h2 id="profil-tentang" className="judul">{pesan('tentang.judul')}</h2>
            <p className="teks-kedua">{pesan(session.akun.aktif ? 'tentang.web.akun' : 'tentang.web')}</p>
            <p className="teks-kedua" aria-label={pesan('pwa.offline.judul')}>{pesan(pwa.status === 'siap-offline' ? 'pwa.offline.siap' : pwa.status === 'pembaruan' ? 'pwa.offline.pembaruan' : pwa.status === 'mendaftar' ? 'pwa.offline.mendaftar' : 'pwa.offline.tidakAktif')}</p>
            <p className="teks-kedua">{pesan(`tentang.${bahasa}`)}</p>
            {bahasa !== 'mandarin' ? null : <p className="teks-kedua">{pesan('tentang.atribusi')}</p>}
            {bahasa !== 'japanese' ? null : <p className="teks-kedua">{pesan('tentang.jepang.atribusi')}</p>}
            {/* Salinan teks lisensi wajib ikut disertakan bersama data Make Me a Hanzi. */}
            <p><a href="./licenses/ARPHICPL.TXT">{pesan('tentang.lisensi.arphic')}</a></p>
            <p><a href="./licenses/LGPL.txt">{pesan('tentang.lisensi.lgpl')}</a></p>
            {bahasa !== 'japanese' ? null : <p><a href="./licenses/LISENSI-KAMUS-JEPANG.txt">{pesan('tentang.lisensi.jepang')}</a></p>}
            {bahasa !== 'japanese' ? null : <p className="teks-kedua">{pesan('tentang.jepang.goresan')}</p>}
            {bahasa !== 'japanese' ? null : <p><a href="./licenses/LISENSI-KANJIVG.txt">{pesan('tentang.lisensi.kanjivg')}</a></p>}
          </section>

          <div className="profil__reset">
            <Tombol gaya="berbahaya" onKlik={() => { void aturUlang(); }}>{pesan('profil.reset')}</Tombol>
            <div role="status">{kabarReset ? <p className="profil__kabar">{kabarReset}</p> : null}</div>
          </div>
        </div>
        {dialog ? <KotakTanya {...dialog} /> : null}
      </TataLetakSatuKolom>
    </TataLetakBertab>
  );
}
