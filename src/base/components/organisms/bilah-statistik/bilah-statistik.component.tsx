// Baris statistik di atas peta: target harian (cincin), hari beruntun, dan XP. Padanan `StatsBar` di iOS.
import { Cincin, Ikon } from '@base/components/atoms';
import { ChipStatistik } from '@base/components/molecules';
import { languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import { pesan } from '@base/helper/message/id.message';
import { angka } from '@base/helper/util/teks.util';
import './bilah-statistik.component.css';

/** Angka yang ditampilkan. */
export interface PropsBilahStatistik {
  language: AppLanguage;
  todayXP: number;
  dailyGoal: number;
  /** Hari beruntun yang ditampilkan. */
  streak: number;
  xp: number;
}

/** Bilah statistik. */
export function BilahStatistik({ language, todayXP, dailyGoal, streak, xp }: PropsBilahStatistik) {
  const bahasa = pesan(`statistik.bahasa.${language}`);
  return (
    <header className="statistik">
      <ChipStatistik label={pesan('statistik.target', { bahasa, xp: todayXP, target: dailyGoal })}>
        <Cincin nilai={Math.min(1, todayXP / Math.max(1, dailyGoal))} huruf={languageInfo(language).simbol} />
        {`${angka(todayXP)}/${dailyGoal}`}
      </ChipStatistik>
      <ChipStatistik label={pesan('statistik.beruntun', { n: streak })} redup={streak <= 0}>
        <Ikon nama="periksa" ukuran={18} />{angka(streak)}
      </ChipStatistik>
      <ChipStatistik label={pesan('statistik.xp', { xp })} xp>
        <Ikon nama="berlian" ukuran={17} />{angka(xp)}
      </ChipStatistik>
    </header>
  );
}
