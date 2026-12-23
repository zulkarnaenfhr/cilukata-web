// Situs mewajibkan akun. Untuk merekam, dipasang sesi tiruan di profil Chrome sementara, dan server akun diblokir
// supaya perekaman tidak menyentuh akun atau data siapa pun.
const SESI = { v: 1, data: { sesi: { accessToken: 'uji', refreshToken: 'uji', userId: 'uji', expiresAt: 4102444800000, email: 'uji@contoh.id' }, perangkat: '00000000-0000-4000-8000-000000000000', pemilik: null, jejak: null } };

/** Dipanggil sesudah bukaChrome, sebelum halaman pertama dibuka. `masuk: false` menyisakan layar login. */
export async function sesiUji(chrome, { masuk = true } = {}) {
  await chrome.kirim('Network.enable');
  await chrome.kirim('Network.setBlockedURLs', { urls: ['*supabase.co*'] });
  if (masuk) await chrome.kirim('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('cilukata.akun.v1', ${JSON.stringify(JSON.stringify(SESI))}); } catch {}` });
}
