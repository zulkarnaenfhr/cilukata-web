// Tes nama tingkat pelajar: batas sama dengan iOS untuk tiap bahasa.
import { describe, expect, it } from 'vitest';
import { pesan } from '../message/id.message';
import { kunciTingkat } from './tingkat.util';

describe('kunciTingkat', () => {
  it('Mandarin: batas 13, 120, 260', () => {
    const nama = (n: number): string => pesan(kunciTingkat('mandarin', n));
    expect([0, 12].map(nama)).toEqual(['Pemula 入门', 'Pemula 入门']);
    expect([13, 119].map(nama)).toEqual(['Dasar 初级', 'Dasar 初级']);
    expect([120, 259].map(nama)).toEqual(['Menengah 中级', 'Menengah 中级']);
    expect([260, 634].map(nama)).toEqual(['Mahir 高级', 'Mahir 高级']);
  });

  it('Inggris: batas 11, 100, 220', () => {
    const nama = (n: number): string => pesan(kunciTingkat('english', n));
    expect([0, 10].map(nama)).toEqual(['Pemula · Beginner', 'Pemula · Beginner']);
    expect([11, 99].map(nama)).toEqual(['Dasar · Elementary', 'Dasar · Elementary']);
    expect([100, 219].map(nama)).toEqual(['Menengah · Intermediate', 'Menengah · Intermediate']);
    expect([220, 423].map(nama)).toEqual(['Mahir · Upper-Intermediate', 'Mahir · Upper-Intermediate']);
  });
});
