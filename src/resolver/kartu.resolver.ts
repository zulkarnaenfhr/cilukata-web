// Kartu hafalan yang boleh tampil di mode aktif. Mode Dewasa: semuanya. Mode Anak (sama dengan iOS): kata dari
// kamus harus ada di kamus anak dan artinya diambil dari sana; kata dari materi harus ada di materi yang sudah
// disaring. Yang tersembunyi tetap tersimpan dan muncul lagi di Mode Dewasa.
import type { AppLanguage } from '@base/entity/app-language.model';
import { allLessons } from '@base/entity/course.model';
import { artiSingkat } from '@base/entity/kamus.model';
import { idKata, kataDariContoh } from '@base/helper/util/kata.util';
import { adaHanzi, adaKana } from '@base/helper/util/teks.util';
import type { Kartu } from '@service/library-store.service';
import type { Session } from '@service/session.service';

/** Kata di semua contoh materi satu bahasa (sudah disaring), dengan artinya. */
async function kataMateri(session: Session, bahasa: AppLanguage): Promise<Map<string, string>> {
  const course = await session.materi(bahasa);
  const hasil = new Map<string, string>();
  const guides = course.sections.flatMap((s) => s.units.flatMap((u) => u.guide ?? []));
  for (const x of [...allLessons(course).flatMap((l) => l.exercises), ...guides].flatMap((e) => e.examples ?? [])) {
    const kata = kataDariContoh(x, bahasa);
    if (kata && !hasil.has(idKata(kata.word, kata.py))) hasil.set(idKata(kata.word, kata.py), kata.meaning);
  }
  return hasil;
}

/** Semua kartu yang tampil, yang terbaru disimpan di depan. */
export async function resolveKartu(session: Session): Promise<Kartu[]> {
  const semua = session.library.semuaKartu();
  if (!session.modes.restricted) return semua;
  const materi = new Map<AppLanguage, Promise<Map<string, string>>>();
  const hasil = await Promise.all(semua.map(async (k): Promise<Kartu | null> => {
    let arti: string | undefined;
    if (k.asal === 'materi') {
      // Kata Jepang selalu punya kana, di tulisannya atau di bacaannya (kata berkanji).
      const bahasa: AppLanguage = adaKana(k.word) || adaKana(k.py) ? 'japanese' : adaHanzi(k.word) ? 'mandarin' : 'english';
      if (!materi.has(bahasa)) materi.set(bahasa, kataMateri(session, bahasa));
      arti = (await materi.get(bahasa)!).get(idKata(k.word, k.py));
    } else {
      const entri = (await session.kamus.readings(k.word)).find((e) => e.py === k.py);
      arti = entri ? artiSingkat(entri) : undefined;
    }
    return arti === undefined ? null : { ...k, meaning: arti };
  }));
  return hasil.filter((k): k is Kartu => k !== null);
}
