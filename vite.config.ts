import { defineConfig } from 'vitest/config';

// Pengaturan Vite (bangun dan server dev) dan vitest (tes) dalam satu berkas.
export default defineConfig({
  // Alamat dasar relatif supaya hasil bangun bisa ditaruh di folder mana pun.
  base: './',
  build: { outDir: 'dist', sourcemap: true },
  test: {
    // jsdom menyediakan localStorage dan DOM untuk tes layar dan penyimpanan.
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
  },
});
