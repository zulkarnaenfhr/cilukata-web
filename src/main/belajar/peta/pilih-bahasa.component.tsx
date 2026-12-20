// Pilihan bahasa belajar di atas daftar peta (khusus halaman Peta, jadi tinggal di folder halamannya).
import { ALL_LANGUAGES, languageInfo, type AppLanguage } from '@base/entity/app-language.model';
import { pesan } from '@base/helper/message/id.message';

/** Dua tombol bahasa; `aria-pressed` menandai bahasa yang sedang dipelajari. */
export function PilihBahasa({ bahasa, onPilih }: { bahasa: AppLanguage; onPilih: (b: AppLanguage) => void }) {
  return (
    <div className="sapaan" style={{ justifyContent: 'space-between' }}>
      <span className="teks-kedua">{pesan('peta.belajar')}</span>
      <div className="bahasa" role="group" aria-label={pesan('peta.bahasa')}>
        {ALL_LANGUAGES.map((b) => (
          <button key={b} type="button" aria-pressed={bahasa === b} onClick={() => onPilih(b)}>{languageInfo(b).name}</button>
        ))}
      </div>
    </div>
  );
}
