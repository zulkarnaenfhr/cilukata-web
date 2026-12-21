// Mengunduh teks sebagai berkas lewat browser (tanpa server): isi dibungkus Blob lalu diklik lewat tautan `download`.

/** Bagian jendela yang dipakai (tes memberi tiruan; jsdom tidak punya `URL.createObjectURL`). */
export interface JendelaUnduh {
  document: Pick<Document, 'createElement' | 'body'>;
  URL: Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'>;
}

/**
 * Mengunduh `isi` sebagai berkas bernama `nama`.
 * @returns true bila perintah unduh dikirim ke browser; false bila browser tidak mendukungnya
 */
export function unduhBerkas(nama: string, isi: string, jenis = 'application/json', win: JendelaUnduh = window): boolean {
  try {
    const alamat = win.URL.createObjectURL(new Blob([isi], { type: jenis }));
    const tautan = win.document.createElement('a');
    tautan.href = alamat;
    tautan.download = nama;
    tautan.style.display = 'none';
    win.document.body.appendChild(tautan);
    tautan.click();
    tautan.remove();
    // Alamat sementara dilepas sesudah browser sempat memulai unduhan.
    setTimeout(() => win.URL.revokeObjectURL(alamat), 1000);
    return true;
  } catch {
    return false;
  }
}
