// Kartu bersudut terlipat (ciri khas Cilukata). Bisa berupa `div`, `article`, `section`, atau `button`.
import { createElement, type HTMLAttributes, type ReactNode } from 'react';
import './kartu.component.css';

/** Pilihan kartu; atribut lain (aria, data-, onClick) diteruskan ke elemennya. */
export interface PropsKartu extends HTMLAttributes<HTMLElement> {
  /** Elemen yang dipakai; `button` otomatis bertipe button. */
  tag?: 'div' | 'article' | 'section' | 'button';
  /** Kelas tambahan. */
  kelas?: string;
  /** Kartu yang sedang disorot ("Sekarang"). */
  sekarang?: boolean;
  children?: ReactNode;
  [data: `data-${string}`]: string | undefined;
}

/** Kartu bersudut terlipat. */
export function Kartu({ tag = 'div', kelas, sekarang, children, ...atribut }: PropsKartu) {
  const className = `kartu${sekarang ? ' kartu--sekarang' : ''}${kelas ? ` ${kelas}` : ''}`;
  return createElement(tag, { ...atribut, className, ...(tag === 'button' ? { type: 'button' } : {}) }, children);
}
