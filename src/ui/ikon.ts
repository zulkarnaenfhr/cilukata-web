// Ikon garis sederhana (SVG) sebagai pengganti SF Symbols di iOS. Semua bentuknya tetap di berkas ini
// (bukan dari materi), jadi aman dimasukkan sebagai HTML. Warna mengikuti `currentColor`.

/** Isi SVG tiap ikon, digambar di kotak 24x24. */
const BENTUK: Record<string, string> = {
  periksa: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  silang: '<path d="M6 6l12 12M18 6L6 18"/>',
  main: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  kunci: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  kunciTerbuka: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
  lompat: '<path d="M5 6l7 6-7 6zM12 6l7 6-7 6z" fill="currentColor"/>',
  buku: '<path d="M5 5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2z"/><path d="M5 20a2 2 0 0 0 2 2h12v-4"/>',
  percakapan: '<path d="M4 5h16v11H11l-4 4v-4H4z"/>',
  puzzle: '<path d="M5 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 0 0 4v4H5z"/>',
  piala: '<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8"/>',
  bendera: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
  toga: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
  papan: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h6"/>',
  awas: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  gelombang: '<path d="M4 12h0M8 8v8M12 4v16M16 8v8M20 12h0"/>',
  musik: '<path d="M9 18V5l10-2v13"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
  speaker: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  speakerMati: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  kura: '<path d="M5 15a7 7 0 0 1 14 0z"/><path d="M19 13h2l1-1M7 15v3M16 15v3M3 15h2"/>',
  mik: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  mikMati: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/>',
  petir: '<path d="M13 2L4 14h6l-1 8 9-12h-6z" fill="currentColor"/>',
  daftar: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  lampu: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  mata: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  mataMati: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
  lokasi: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  berlian: '<path d="M12 2l9 10-9 10L3 12z" fill="currentColor"/>',
  sasaran: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  kembali: '<path d="M15 5l-7 7 7 7"/>',
  ulang: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>',
};

/** Nama ikon pelajaran dari materi (nama SF Symbol) ke ikon di berkas ini. Yang tidak dikenal memakai `buku`. */
const IKON_MATERI: Record<string, string> = {
  'book.fill': 'buku',
  'trophy.fill': 'piala',
  'bubble.left.and.bubble.right.fill': 'percakapan',
  'quote.bubble.fill': 'percakapan',
  'puzzlepiece.extension.fill': 'puzzle',
  'pencil.and.list.clipboard': 'papan',
  'flag.checkered': 'bendera',
  'graduationcap.fill': 'toga',
  'exclamationmark.triangle.fill': 'awas',
  waveform: 'gelombang',
  'music.note': 'musik',
  'mouth.fill': 'speaker',
};

/** Nama ikon yang tersedia (dipakai tes). */
export function daftarIkon(): string[] {
  return Object.keys(BENTUK);
}

/** Ikon yang dipakai untuk pelajaran dengan nama ikon materi tertentu. */
export function ikonDariMateri(nama: string): string {
  return IKON_MATERI[nama] ?? 'buku';
}

/**
 * Membuat ikon sebagai elemen `<span>` berisi SVG. Ikon hanya hiasan: disembunyikan dari pembaca layar,
 * jadi tombol atau teks di sekitarnya yang harus punya nama.
 */
export function ikon(nama: string, ukuran = 20): HTMLElement {
  const span = document.createElement('span');
  span.className = 'ikon';
  span.setAttribute('aria-hidden', 'true');
  const isi = BENTUK[nama] ?? BENTUK.buku!;
  span.innerHTML =
    `<svg viewBox="0 0 24 24" width="${ukuran}" height="${ukuran}" fill="none" stroke="currentColor" stroke-width="2.2" ` +
    `stroke-linecap="round" stroke-linejoin="round" focusable="false">${isi}</svg>`;
  return span;
}
