// Kartu pilihan teman bicara: gambar, nama, Hanzi, dan keterangan singkat. Yang terpilih ditandai `aria-pressed`.
import { label } from '@base/helper/message/label.message';
import { TokohPanggilan, type RupaTokoh } from '@base/components/atoms';
import './kartu-tokoh.component.css';

/** Pilihan kartu tokoh. */
export interface PropsKartuTokoh {
  tokoh: RupaTokoh & { hz: string; peran: string };
  terpilih: boolean;
  onPilih: () => void;
}

/** Kartu tokoh. */
export function KartuTokoh({ tokoh, terpilih, onPilih }: PropsKartuTokoh) {
  return (
    <button type="button" className="kartu-tokoh" aria-pressed={terpilih} onClick={onPilih}>
      <span className="kartu-tokoh__gambar"><TokohPanggilan tokoh={tokoh} ukuran={96} hiasan /></span>
      <span className="kartu-tokoh__nama">{label(tokoh.nama)}</span>
      {tokoh.hz !== tokoh.nama ? <span className="kartu-tokoh__hz hanzi" lang="zh-CN">{tokoh.hz}</span> : null}
      <span className="kartu-tokoh__peran">{label(tokoh.peran)}</span>
    </button>
  );
}
