// Titik masuk aplikasi. Untuk sekarang hanya menampilkan judul; layar dibuat di tugas T10 dan seterusnya.

/** Teks sapaan awal, dipisah supaya bisa dites tanpa membuka halaman. */
export function sapaan(): string {
  return 'Cilukata';
}

/** Memasang tampilan awal ke elemen `#app` bila elemen itu ada. */
export function mulai(akar: HTMLElement | null = document.getElementById('app')): void {
  if (!akar) return;
  akar.textContent = sapaan();
}

mulai();
