// Gambar satu stiker hadiah (SVG kecil buatan sendiri). Hanya hiasan: namanya ditulis di dekatnya.
import type { JenisStiker } from '@service/stiker.service';
import './stiker.component.css';

/** Isi SVG tiap stiker (kanvas 40 x 40). Hanya angka dan warna tetap, bukan dari materi. */
const GAMBAR: Record<JenisStiker, string> = {
  bambu: '<path d="M20 3C31 12 33 25 30 36H10C7 25 9 12 20 3Z" fill="#7BC47F"/><path d="M20 9L13 36M20 9L27 36" stroke="#3E8E4A" stroke-width="2" fill="none"/>',
  lampion: '<rect x="14" y="3" width="12" height="4" rx="2" fill="#C98A00"/><ellipse cx="20" cy="19" rx="15" ry="13" fill="#E5484D"/><path d="M20 6V32M11 9Q5 19 11 29M29 9Q35 19 29 29" stroke="#FFB81C" stroke-width="1.6" fill="none"/><path d="M20 32v7" stroke="#C98A00" stroke-width="3"/>',
  pangsit: '<path d="M3 30C3 15 13 8 20 8S37 15 37 30C29 36 11 36 3 30Z" fill="#FFE3B0" stroke="#C98A00" stroke-width="2"/><path d="M12 15l3 7M20 10v10M28 15l-3 7" stroke="#C98A00" stroke-width="2"/>',
  layang: '<path d="M20 2L35 17L20 32L5 17Z" fill="#6B3FE0"/><path d="M20 2V32M5 17H35" stroke="#fff" stroke-width="1.5"/><path d="M20 32q7 4 0 7" stroke="#FF8A1F" stroke-width="2" fill="none"/>',
  ikan: '<path d="M4 20Q18 3 32 20Q18 37 4 20Z" fill="#FF8A1F"/><path d="M30 20l8-10v20Z" fill="#FF8A1F"/><circle cx="12" cy="18" r="2.5" fill="#2A1E5C"/>',
  bintang: '<path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#FFB81C" stroke="#C98A00" stroke-width="1.5"/>',
  bumi: '<circle cx="20" cy="20" r="16" fill="#2563C9"/><path d="M8 14q8 5 4 13M22 5q-3 9 8 10 5 4-1 14" stroke="#7BC47F" stroke-width="5" fill="none"/>',
  teh: '<path d="M8 15h22v9a11 11 0 0 1-22 0Z" fill="#0B7A6E"/><path d="M30 18h3a4 4 0 0 1 0 9h-4" fill="none" stroke="#0B7A6E" stroke-width="3"/><path d="M14 3q-4 4 0 8M23 3q-4 4 0 8" stroke="#8C82AB" stroke-width="2" fill="none"/>',
  bulan: '<path d="M27 4A17 17 0 1 0 36 30 14 14 0 0 1 27 4Z" fill="#FFB81C"/><circle cx="12" cy="23" r="2" fill="#2A1E5C"/><path d="M14 29q3 3 6 1" stroke="#2A1E5C" stroke-width="2" fill="none"/>',
  buku: '<path d="M4 8q9-4 16 2 7-6 16-2v24q-9-4-16 2-7-6-16-2Z" fill="#B82C7C"/><path d="M20 10v24" stroke="#fff" stroke-width="2"/><path d="M8 15h8M8 21h8M24 15h8M24 21h8" stroke="#fff" stroke-width="1.5"/>',
  roket: '<path d="M20 2c9 8 9 20 4 28h-8c-5-8-5-20 4-28Z" fill="#E9E4F2" stroke="#2A1E5C" stroke-width="1.5"/><circle cx="20" cy="15" r="4" fill="#2563C9"/><path d="M14 22l-7 10 9-2ZM26 22l7 10-9-2Z" fill="#E5484D"/><path d="M17 31l3 8 3-8Z" fill="#FFB81C"/>',
  bunga: '<g fill="#FF9EB5"><circle cx="20" cy="9" r="8"/><circle cx="31" cy="18" r="8"/><circle cx="27" cy="31" r="8"/><circle cx="13" cy="31" r="8"/><circle cx="9" cy="18" r="8"/></g><circle cx="20" cy="21" r="7" fill="#FFB81C"/>',
};

/** Stiker berukuran `ukuran` px. */
export function Stiker({ jenis, ukuran = 40 }: { jenis: JenisStiker; ukuran?: number }) {
  return <svg className="stiker" viewBox="0 0 40 40" width={ukuran} height={ukuran} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: GAMBAR[jenis] }} />;
}
