import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { pwaPlugin } from './tools/pwa-plugin.mjs';

/** Folder proyek. */
const akar = process.cwd();

/** Alias impor: `@app/...` menunjuk ke `src/app/...`, dan seterusnya (harus sama dengan `paths` di tsconfig.json). */
const ALIAS: Record<string, string> = {
  '@app': 'src/app',
  '@base': 'src/base',
  '@service': 'src/service',
  '@resolver': 'src/resolver',
  '@main': 'src/main',
  '@assets': 'src/assets',
  '@tests': 'tests',
};

/** Nama mode Vite yang dipetakan ke nama berkas lingkungan ("local" tidak boleh jadi nama mode di Vite karena bentrok dengan `.env.local`). */
const BERKAS_LINGKUNGAN: Record<string, string> = { development: 'local' };

// Pengaturan Vite (bangun dan server dev) dan vitest (tes) dalam satu berkas.
export default defineConfig(({ mode }) => {
  // `@env/environment` menunjuk ke `environment.<nama>.ts` bila ada, kalau tidak ke `environment.ts`.
  // `npm run dev` (mode development) memakai `environment.local.ts`; `--mode dev` dan `--mode prod` memakai berkasnya sendiri.
  const nama = BERKAS_LINGKUNGAN[mode] ?? mode;
  const berkasLingkungan = fs.existsSync(path.join(akar, `src/environments/environment.${nama}.ts`)) ? `environment.${nama}.ts` : 'environment.ts';
  return {
    // Plugin React: mengubah JSX (berkas .tsx) saat bangun, server dev, dan tes. Plugin PWA menulis sw.js setelah bangun.
    plugins: [react(), pwaPlugin()],
    resolve: {
      alias: [
        { find: /^@env\/environment$/, replacement: path.join(akar, 'src/environments', berkasLingkungan) },
        ...Object.entries(ALIAS).map(([find, ke]) => ({ find: new RegExp(`^${find}/`), replacement: path.join(akar, ke) + '/' })),
      ],
    },
    // Alamat dasar relatif supaya hasil bangun bisa ditaruh di folder mana pun.
    base: './',
    build: { outDir: 'dist', sourcemap: true },
    test: {
      // jsdom menyediakan localStorage dan DOM untuk tes layar dan penyimpanan.
      environment: 'jsdom',
      // Fungsi global (afterEach dll.) dibutuhkan Testing Library untuk membersihkan layar dan mengatur lingkungan `act`.
      globals: true,
      setupFiles: ['src/base/helper/testing/bahasa.setup.ts'],
      // Tes ditaruh di sebelah berkas yang dites (`x.service.spec.ts`); `tests/` hanya untuk tes isi materi.
      include: ['src/**/*.spec.{ts,tsx}', 'tests/**/*.spec.{ts,tsx}'],
    },
  };
});
