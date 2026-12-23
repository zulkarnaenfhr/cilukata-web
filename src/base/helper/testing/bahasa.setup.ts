// Dijalankan sebelum tiap berkas tes: tes layar dan teks ditulis terhadap bahasa Indonesia. Bawaan aplikasi (Inggris)
// diperiksa sendiri di bahasa.spec.ts dan app/bahasa.spec.tsx.
import { vi } from 'vitest';
import { pakaiBahasaTampilan } from '@base/helper/message/tampilan.message';

pakaiBahasaTampilan('id');

// Daftar rekaman suara berubah setiap kali merekam; tes memakai daftar kosong supaya hasilnya tetap.
vi.mock('@base/constants/rekaman.json', () => ({ default: [] }));
