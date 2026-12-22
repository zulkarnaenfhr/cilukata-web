// Isi yang boleh mengisi slot data diri di Video Call: nama, asal/tempat tinggal, kebangsaan, dan hobi.
// Tanpa daftar ini, slot bebas meloloskan kalimat lain sama sekali ("我叫什么名字", "I am a student").
// Kata-kata di sini dicocokkan dengan hasil urai penilai (huruf kecil, tanpa partikel dan kata sandang).

const kumpulan = (teks: string): ReadonlySet<string> => new Set(teks.split(','));

// --- Mandarin ---

/** Negara dan kota yang boleh disebut sebagai asal atau tempat tinggal. */
export const TEMPAT_ZH = kumpulan(
  '中国,中國,印尼,印度尼西亚,美国,英国,日本,韩国,法国,德国,俄国,俄罗斯,印度,泰国,越南,新加坡,马来西亚,菲律宾,澳大利亚,加拿大,'
  + '意大利,西班牙,荷兰,巴西,埃及,土耳其,沙特阿拉伯,东帝汶,文莱,缅甸,柬埔寨,老挝,墨西哥,阿根廷,新西兰,瑞士,瑞典,挪威,'
  + '雅加达,泗水,万隆,棉兰,三宝垄,日惹,巴厘,巴厘岛,玛琅,梭罗,巨港,锡江,望加锡,坤甸,山口洋,茂物,德博,勿加泗,丹格朗,'
  + '北京,上海,广州,深圳,香港,台北,台湾,西安,成都,南京,杭州,厦门,东京,首尔,伦敦,纽约,巴黎',
);

/** Aksara yang menandakan isian itu bukan nama: kata tanya, kata ganti, dan kata kerja pokok. */
export const BUKAN_NAMA_ZH = /[什么麼谁哪几名字你我他她它是叫]/u;

/** Aksara yang menandakan isian itu bukan hobi (kalimat lain, pertanyaan, atau kata ganti). */
export const BUKAN_HOBI_ZH = /[什么麼谁哪几你我他她它是叫岁住想]/u;

// --- Inggris ---

/** Negara dan kota (boleh lebih dari satu kata). */
export const TEMPAT_EN = kumpulan(
  'indonesia,china,japan,korea,south korea,america,united states,usa,england,britain,united kingdom,uk,australia,new zealand,'
  + 'india,malaysia,singapore,thailand,vietnam,philippines,brunei,myanmar,cambodia,laos,timor leste,canada,mexico,brazil,argentina,'
  + 'france,germany,italy,spain,netherlands,switzerland,sweden,norway,russia,turkey,egypt,saudi arabia,'
  + 'jakarta,surabaya,bandung,medan,semarang,yogyakarta,jogja,bali,denpasar,malang,solo,palembang,makassar,pontianak,bogor,depok,'
  + 'bekasi,tangerang,balikpapan,manado,padang,pekanbaru,batam,lampung,aceh,papua,lombok,java,sumatra,borneo,kalimantan,sulawesi,'
  + 'beijing,shanghai,tokyo,seoul,london,paris,new york,sydney,melbourne,boston,bangkok,kuala lumpur,hong kong',
);

export const KEBANGSAAN_EN = kumpulan(
  'indonesian,american,british,english,australian,japanese,chinese,korean,indian,malaysian,singaporean,thai,vietnamese,filipino,'
  + 'canadian,mexican,brazilian,french,german,italian,spanish,dutch,russian,turkish,egyptian,saudi,arab',
);

/** Kata yang bukan nama orang ("I am tired", "I'm a student", "I'm from ..."). */
export const BUKAN_NAMA_EN = kumpulan(
  'not,no,yes,fine,good,great,okay,ok,well,happy,sad,tired,hungry,thirsty,busy,sick,ill,bored,excited,cold,hot,angry,scared,'
  + 'sleepy,full,free,sure,right,wrong,alright,interested,nervous,worried,sorry,glad,ready,here,there,home,back,late,new,old,'
  + 'young,single,married,student,pupil,teacher,doctor,nurse,driver,engineer,worker,boy,girl,friend,brother,sister,'
  + 'from,in,at,on,of,to,with,for,by,about,looking,going,doing,coming,trying,living,also,too,so,and,or,but,if,all,'
  + 'i,you,he,she,it,we,they,am,is,are,was,be,been,my,your,his,her,our,their,this,that,these,those,'
  + 'how,what,who,where,when,why,which,name',
);

/** Kata yang menandakan isian hobi ternyata kalimat lain. */
export const BUKAN_HOBI_EN = kumpulan('i,you,he,she,we,they,is,am,are,was,were,what,who,where,when,why,how');

// --- Jepang ---

/** Negara (katakana, atau beberapa negara berkanji beserta bacaannya). */
export const NEGARA_JA = '(?:[ァ-ヶー・]+|日本|中国|韓国|台湾|米国|英国|にほん|にっぽん|ちゅうごく|かんこく|たいわん)';

/** Nama orang: katakana atau huruf latin. */
export const NAMA_JA = '(?:[ァ-ヶー・]+|[A-Za-z]+)';

/** Negara berkatakana yang tidak boleh dianggap nama ("私はインドネシアです"). */
export const NEGARA_BUKAN_NAMA_JA = /^(インドネシア|アメリカ|イギリス|オーストラリア|インド|マレーシア|シンガポール|タイ|ベトナム|フィリピン|フランス|ドイツ|カナダ|ブラジル)/u;

/** Umur: angka, angka kanji, atau bacaannya. */
export const UMUR_JA = '(?:[0-9一二三四五六七八九十百]+|(?:じゅう|いち|に|さん|よん|し|ご|ろく|なな|しち|はち|はっ|きゅう|く|いっ)+)';

/** Tanda bahwa isian kesukaan ternyata kalimat lain atau pertanyaan. */
export const BUKAN_SUKA_JA = /わたし|あなた|です|ます|何|なに|誰|だれ|を/u;
