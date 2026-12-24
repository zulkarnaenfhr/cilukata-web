// Tirukan: pelajar merekam suaranya sendiri lalu membandingkannya dengan contoh. Rekaman hanya ada di memori halaman,
// tidak disimpan dan tidak dikirim ke mana pun.
import { Ikon } from '@base/components/atoms';
import { pesan } from '@base/helper/message/id.message';
import { useEffect, useRef, useState } from 'react';

export function Tirukan({ contoh }: { contoh: () => void }) {
  const [keadaan, setKeadaan] = useState<'diam' | 'merekam' | 'gagal'>('diam');
  const [alamat, setAlamat] = useState<string | null>(null);
  const perekam = useRef<MediaRecorder | null>(null);
  const hidup = useRef(true);
  useEffect(() => { hidup.current = true; return () => { hidup.current = false; if (perekam.current?.state === 'recording') perekam.current.stop(); }; }, []);
  useEffect(() => () => { if (alamat) URL.revokeObjectURL(alamat); }, [alamat]);

  if (typeof MediaRecorder !== 'function' || !navigator.mediaDevices?.getUserMedia) return null;

  const rekam = async (): Promise<void> => {
    if (perekam.current?.state === 'recording') { perekam.current.stop(); return; }
    try {
      const aliran = await navigator.mediaDevices.getUserMedia({ audio: true });
      const matikan = (): void => aliran.getTracks().forEach((t) => t.stop());
      if (!hidup.current) { matikan(); return; }
      const r = new MediaRecorder(aliran);
      const potongan: Blob[] = [];
      r.ondataavailable = (e) => potongan.push(e.data);
      r.onstop = () => {
        matikan();
        if (!hidup.current) return;
        setAlamat(URL.createObjectURL(new Blob(potongan, { type: r.mimeType })));
        setKeadaan('diam');
      };
      perekam.current = r;
      r.start();
      setKeadaan('merekam');
    } catch {
      setKeadaan('gagal');
    }
  };

  return (
    <span className="tirukan">
      <button type="button" className="tirukan__tombol" aria-pressed={keadaan === 'merekam'} onClick={() => { void rekam(); }}>
        <Ikon nama="mik" ukuran={18} />{pesan(keadaan === 'merekam' ? 'tirukan.selesai' : 'tirukan.rekam')}
      </button>
      {alamat ? (
        <>
          <button type="button" className="tirukan__tombol" onClick={contoh}>{pesan('tirukan.contoh')}</button>
          <button type="button" className="tirukan__tombol" onClick={() => { void new Audio(alamat).play(); }}>{pesan('tirukan.suaraku')}</button>
        </>
      ) : null}
      {keadaan === 'gagal' ? <span role="alert" className="teks-kedua">{pesan('tirukan.gagal')}</span> : null}
    </span>
  );
}
