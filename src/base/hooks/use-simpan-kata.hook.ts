// Tombol "simpan ke kartu hafalan" untuk contoh materi: hanya untuk kata (bukan kalimat) yang punya arti.
import type { Example } from '@base/entity/course.model';
import { idKata, kataDariContoh } from '@base/helper/util/kata.util';
import type { Session } from '@service/session.service';
import { useLangganan } from './use-langganan.hook';

/** Mengembalikan fungsi yang memberi keadaan tombol simpan sebuah contoh (undefined bila tidak bisa disimpan). */
export function useSimpanKata(session: Session): (contoh: Example) => { tersimpan: boolean; onUbah: () => void } | undefined {
  useLangganan(session.library);
  return (contoh) => {
    const kata = kataDariContoh(contoh, session.language === 'english');
    if (!kata) return undefined;
    return {
      tersimpan: session.library.tersimpan(idKata(kata.word, kata.py)),
      onUbah: () => session.library.toggleSave({ ...kata, asal: 'materi' }),
    };
  };
}
