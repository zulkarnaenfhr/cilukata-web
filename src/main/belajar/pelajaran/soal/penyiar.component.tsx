// Penyiar soal dengar: panda yang mulutnya bergerak dan gelombang suara yang menari selama kalimat berbunyi.
import { TokohPanggilan, type RupaTokoh } from '@base/components/atoms';
import { gayaVar } from '@base/helper/util/css.util';

const PANDA: RupaTokoh = { nama: 'Panda', kulit: '#FFFFFF', rambut: '#2F2F35', baju: '#075E55', rambutPanjang: false, kacamata: false, panda: true };

export function Penyiar({ bicara }: { bicara: boolean }) {
  return (
    <div className="penyiar" data-bicara={bicara ? 'ya' : 'tidak'} aria-hidden="true">
      <TokohPanggilan tokoh={PANDA} ukuran={92} hiasan bicara={bicara} />
      <span className="gelombang">{[0, 1, 2, 3, 4, 5, 6].map((n) => <i key={n} style={gayaVar({ '--n': String(n) })} />)}</span>
    </div>
  );
}
