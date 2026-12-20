import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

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

// Pengaturan Vite (bangun dan server dev) dan vitest (tes) dalam satu berkas.
export default defineConfig(({ mode }) => {
  // `@env/environment` menunjuk ke `environment.<mode>.ts` bila ada (mis. --mode prod), kalau tidak ke `environment.ts`.
  const berkasLingkungan = fs.existsSync(path.join(akar, `src/environments/environment.${mode}.ts`)) ? `environment.${mode}.ts` : 'environment.ts';
  return {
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
      // Tes ditaruh di sebelah berkas yang dites (`x.service.spec.ts`); `tests/` hanya untuk tes isi materi.
      include: ['src/**/*.spec.{ts,tsx}', 'tests/**/*.spec.{ts,tsx}'],
    },
  };
});
