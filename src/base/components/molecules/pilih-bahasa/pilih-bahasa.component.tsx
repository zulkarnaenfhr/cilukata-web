// Pilihan bahasa belajar di atas gambar halaman Belajar dan Video Call.
import { Ikon } from '@base/components/atoms';
import { ALL_LANGUAGES, languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import { pesan } from '@base/helper/message/id.message';
import './pilih-bahasa.component.css';

export function PilihBahasa({ bahasa, onPilih }: { bahasa: AppLanguage; onPilih: (b: AppLanguage) => void }) {
  return (
    <span className="pil pil--pilih">
      <select aria-label={pesan('peta.bahasa')} value={bahasa} onChange={(e) => onPilih(e.target.value as AppLanguage)}>
        {ALL_LANGUAGES.map((b) => <option key={b} value={b}>{languageInfo(b).name}</option>)}
      </select>
      <Ikon nama="kembali" ukuran={14} />
    </span>
  );
}
