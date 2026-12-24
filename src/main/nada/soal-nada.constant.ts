// Suku kata latihan nada: satu aksara dengan satu bacaan yang lazim, dibunyikan suara perangkat (nadanya dari kamus suara,
// lebih bisa dipercaya daripada rekaman buatan untuk satu suku kata).
export interface SoalNada {
  hz: string;
  py: string;
  nada: 1 | 2 | 3 | 4;
}

export const SOAL_NADA: readonly SoalNada[] = [
  { hz: '妈', py: 'mā', nada: 1 }, { hz: '八', py: 'bā', nada: 1 }, { hz: '书', py: 'shū', nada: 1 }, { hz: '天', py: 'tiān', nada: 1 }, { hz: '喝', py: 'hē', nada: 1 }, { hz: '高', py: 'gāo', nada: 1 }, { hz: '猫', py: 'māo', nada: 1 }, { hz: '开', py: 'kāi', nada: 1 }, { hz: '听', py: 'tīng', nada: 1 }, { hz: '三', py: 'sān', nada: 1 }, { hz: '飞', py: 'fēi', nada: 1 },
  { hz: '麻', py: 'má', nada: 2 }, { hz: '人', py: 'rén', nada: 2 }, { hz: '来', py: 'lái', nada: 2 }, { hz: '茶', py: 'chá', nada: 2 }, { hz: '鱼', py: 'yú', nada: 2 }, { hz: '门', py: 'mén', nada: 2 }, { hz: '钱', py: 'qián', nada: 2 }, { hz: '河', py: 'hé', nada: 2 }, { hz: '白', py: 'bái', nada: 2 }, { hz: '国', py: 'guó', nada: 2 }, { hz: '十', py: 'shí', nada: 2 },
  { hz: '马', py: 'mǎ', nada: 3 }, { hz: '我', py: 'wǒ', nada: 3 }, { hz: '你', py: 'nǐ', nada: 3 }, { hz: '水', py: 'shuǐ', nada: 3 }, { hz: '狗', py: 'gǒu', nada: 3 }, { hz: '手', py: 'shǒu', nada: 3 }, { hz: '买', py: 'mǎi', nada: 3 }, { hz: '小', py: 'xiǎo', nada: 3 }, { hz: '北', py: 'běi', nada: 3 }, { hz: '雨', py: 'yǔ', nada: 3 }, { hz: '五', py: 'wǔ', nada: 3 },
  { hz: '骂', py: 'mà', nada: 4 }, { hz: '爸', py: 'bà', nada: 4 }, { hz: '大', py: 'dà', nada: 4 }, { hz: '去', py: 'qù', nada: 4 }, { hz: '热', py: 'rè', nada: 4 }, { hz: '四', py: 'sì', nada: 4 }, { hz: '饭', py: 'fàn', nada: 4 }, { hz: '路', py: 'lù', nada: 4 }, { hz: '菜', py: 'cài', nada: 4 }, { hz: '电', py: 'diàn', nada: 4 }, { hz: '二', py: 'èr', nada: 4 },
];
