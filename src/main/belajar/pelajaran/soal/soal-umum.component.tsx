// Bagian tampilan soal yang dipakai beberapa jenis: petunjuk soal.
import { label } from '@base/helper/message/label.message';
import { TeksMarkdown } from '@base/components/atoms';

/** Petunjuk soal (mendukung markdown). Judul tingkat 2; fokus pembaca layar mendarat di sini saat soal muncul. */
export function Petunjuk({ teks }: { teks: string }) {
  return <h2 className="soal__petunjuk" tabIndex={-1} data-fokus><TeksMarkdown teks={label(teks)} /></h2>;
}
