// Membaca isi berkas pilihan pelajar sebagai teks. Memakai `FileReader` (ada di semua browser, termasuk yang lama)
// dan melempar galat bila berkas tidak bisa dibaca.

/** Membaca `file` sebagai teks UTF-8. */
export function bacaBerkasTeks(file: Blob): Promise<string> {
  return new Promise((selesai, gagal) => {
    try {
      const pembaca = new FileReader();
      pembaca.onload = () => selesai(typeof pembaca.result === 'string' ? pembaca.result : '');
      pembaca.onerror = () => gagal(pembaca.error ?? new Error('Berkas tidak bisa dibaca'));
      pembaca.readAsText(file);
    } catch (galat) {
      gagal(galat);
    }
  });
}
