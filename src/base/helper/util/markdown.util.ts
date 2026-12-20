// Pola markdown ringan untuk teks materi: **tebal**, *miring*, ~~coret~~. Dipakai komponen `Md` dan pembantu teks polos.

/** Pola inline, urutan penting: tebal dicari sebelum miring. */
export const POLA_MARKDOWN: ReadonlyArray<{ re: RegExp; tag: 'strong' | 'del' | 'em' }> = [
  { re: /\*\*([^\n]+?)\*\*/, tag: 'strong' },
  { re: /~~([^\n]+?)~~/, tag: 'del' },
  { re: /\*([^*\s](?:[^*\n]*[^*\s])?)\*/, tag: 'em' },
];

/** Teks polos tanpa tanda markdown (untuk label aksesibilitas dan tes). */
export function mdPolos(teks: string): string {
  return teks.replace(/\*\*([^\n]+?)\*\*/g, '$1').replace(/~~([^\n]+?)~~/g, '$1').replace(/\*([^*\s](?:[^*\n]*[^*\s])?)\*/g, '$1');
}
