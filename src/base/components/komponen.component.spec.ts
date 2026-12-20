// Tes komponen dasar (T10): pembantu DOM, markdown ringan, ikon, panda, tombol, batang kemajuan, tombol suara.
import { describe, expect, it } from 'vitest';
import { daftarIkon, ikon, ikonDariMateri } from './ikon.component';
import { el, isi } from '@base/helper/util/dom.util';
import { batangKemajuan, lencana, sembunyi, tombol, tombolSuara } from './komponen.component';
import { mdNodes, mdPolos } from './markdown.component';
import { panda } from './panda.component';
import { materiNyata, semuaSoal } from '@base/helper/testing/materi.testing';
import { SuaraPalsu } from '@base/helper/testing/sesi.testing';

/** Mengubah hasil markdown menjadi HTML untuk dibandingkan. */
function html(teks: string): string {
  const d = document.createElement('div');
  mdNodes(teks).forEach((n) => d.appendChild(n));
  return d.innerHTML;
}

describe('pembantu DOM', () => {
  it('el memasang atribut, melewati nilai kosong, dan memasukkan teks sebagai teks (bukan HTML)', () => {
    const e = el('p', { kelas: 'a b', 'data-x': 1, hilang: undefined, mati: false, ada: true }, '<b>x</b>', null, 5);
    expect(e.className).toBe('a b');
    expect(e.getAttribute('data-x')).toBe('1');
    expect(e.hasAttribute('hilang')).toBe(false);
    expect(e.hasAttribute('mati')).toBe(false);
    expect(e.hasAttribute('ada')).toBe(true);
    expect(e.querySelector('b')).toBeNull();
    expect(e.textContent).toBe('<b>x</b>5');
  });

  it('isi mengganti seluruh anak', () => {
    const e = el('div', {}, 'lama');
    isi(e, el('span', {}, 'baru'));
    expect(e.innerHTML).toBe('<span>baru</span>');
  });
});

describe('markdown ringan', () => {
  it('tebal, miring, coret, dan baris baru', () => {
    expect(html('a **tebal** b')).toBe('a <strong>tebal</strong> b');
    expect(html('*Wǒ hǎo*')).toBe('<em>Wǒ hǎo</em>');
    expect(html('~~我是好~~ salah')).toBe('<del>我是好</del> salah');
    expect(html('satu\nbaris')).toBe('satu<br>baris');
  });

  it('bersarang dan campuran, serta garis bawah isian tidak dianggap penekanan', () => {
    expect(html('**tebal *miring* lagi**')).toBe('<strong>tebal <em>miring</em> lagi</strong>');
    expect(html('这个苹果 ____ 贵')).toBe('这个苹果 ____ 贵');
    expect(html('2 * 3 = 6')).toBe('2 * 3 = 6');
  });

  it('tag HTML di materi tetap menjadi teks', () => {
    const d = document.createElement('div');
    mdNodes('<img src=x onerror=alert(1)> **b**').forEach((n) => d.appendChild(n));
    expect(d.querySelector('img')).toBeNull();
    expect(d.textContent).toBe('<img src=x onerror=alert(1)> b');
  });

  it('mdPolos membuang tanda; seluruh teks materi bisa diproses tanpa galat', () => {
    expect(mdPolos('**a** *b* ~~c~~')).toBe('a b c');
    for (const l of ['mandarin', 'english'] as const) {
      for (const e of semuaSoal(materiNyata(l)).slice(0, 3000)) {
        for (const t of [e.body, e.explanation, e.title, e.prompt]) if (t) expect(() => mdNodes(t)).not.toThrow();
      }
    }
  });
});

describe('ikon dan panda', () => {
  it('semua ikon pelajaran di materi punya ikon (yang tak dikenal memakai buku)', () => {
    const nama = new Set<string>();
    for (const l of ['mandarin', 'english'] as const) {
      for (const s of materiNyata(l).sections) for (const u of s.units) for (const p of u.lessons) nama.add(p.icon);
    }
    expect(nama.size).toBeGreaterThan(5);
    const ada = new Set(daftarIkon());
    for (const n of nama) expect(ada.has(ikonDariMateri(n)), n).toBe(true);
    expect(ikonDariMateri('tidak.dikenal')).toBe('buku');
  });

  it('ikon disembunyikan dari pembaca layar dan berisi svg', () => {
    const i = ikon('periksa', 18);
    expect(i.getAttribute('aria-hidden')).toBe('true');
    expect(i.querySelector('svg')?.getAttribute('width')).toBe('18');
    for (const n of daftarIkon()) expect(ikon(n).querySelector('svg path, svg rect, svg circle'), n).not.toBeNull();
  });

  it('panda punya empat suasana yang berbeda dan disembunyikan dari pembaca layar', () => {
    const hasil = (['biasa', 'berpikir', 'senang', 'kaget'] as const).map((s) => panda(80, s).innerHTML);
    expect(new Set(hasil).size).toBe(4);
    expect(panda(80).getAttribute('aria-hidden')).toBe('true');
    expect(panda(100).querySelector('svg')?.getAttribute('height')).toBe('115');
  });
});

describe('komponen', () => {
  it('tombol: gaya, label, ikon, dan klik; disabled tidak bisa diklik', () => {
    let n = 0;
    const b = tombol('Periksa', { gaya: 'kedua', label: 'Periksa jawaban', ikon: 'periksa', onKlik: () => { n += 1; } });
    expect(b.type).toBe('button');
    expect(b.className).toBe('btn btn--kedua');
    expect(b.getAttribute('aria-label')).toBe('Periksa jawaban');
    expect(b.querySelector('svg')).not.toBeNull();
    b.click();
    expect(n).toBe(1);
    expect(tombol('x', { disabled: true }).disabled).toBe(true);
  });

  it('lencana dan sembunyi', () => {
    expect(lencana('Selesai', 'benar', 'periksa').className).toContain('lencana--benar');
    expect(sembunyi('Benar').className).toBe('sr-saja');
  });

  it('batang kemajuan melapor nilai ke pembaca layar dan membatasi 0..100', () => {
    const b = batangKemajuan(0.5);
    expect(b.el.getAttribute('role')).toBe('progressbar');
    expect(b.el.getAttribute('aria-valuenow')).toBe('50');
    b.ubah(2);
    expect(b.el.getAttribute('aria-valuenow')).toBe('100');
    b.ubah(-1);
    expect(b.el.getAttribute('aria-valuetext')).toBe('0 persen');
  });

  it('tombol suara: ukuran minimal 44, nama jelas, dan memanggil speak saat diketuk', () => {
    const suara = new SuaraPalsu();
    const normal = tombolSuara(suara, '你好', { ukuran: 20 });
    const pelan = tombolSuara(suara, '你好', { pelan: true });
    expect(normal.style.width).toBe('44px');
    expect(normal.getAttribute('aria-label')).toBe('Putar audio');
    expect(pelan.getAttribute('aria-label')).toBe('Putar pelan');
    normal.click();
    pelan.click();
    expect(suara.catatan).toEqual(['speak:你好', 'pelan:你好']);
  });
});
