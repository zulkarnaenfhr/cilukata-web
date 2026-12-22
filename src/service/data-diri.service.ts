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

/** Umur dalam romaji (sudah tanpa spasi): angka, atau bacaannya ("juusan", "jus" pada "jussai"). */
export const UMUR_ROMAJI_JA = '(?:[0-9]+|(?:jyu|ju|juu|ichi|ni|san|yon|shi|go|roku|nana|shichi|hachi|kyuu|kyu|ku|is|has|hat|jus|jis)+)';

/** Umur: angka, angka kanji, atau bacaannya. */
export const UMUR_JA = '(?:[0-9一二三四五六七八九十百]+|(?:じゅう|いち|に|さん|よん|し|ご|ろく|なな|しち|はち|はっ|きゅう|く|いっ)+)';

/** Tanda bahwa isian kesukaan ternyata kalimat lain atau pertanyaan. */
export const BUKAN_SUKA_JA = /わたし|あなた|です|ます|何|なに|誰|だれ|を/u;

/**
 * Kata bahasa Jepang dalam romaji yang bukan nama orang ("gakusee desu", "sou desu"): kosakata materi N5 ditambah
 * beberapa kata umum. Bunyi panjang sudah dirapatkan (ou menjadi o, ee dan ei menjadi e).
 */
export const BUKAN_NAMA_ROMAJI_JA = kumpulan(
  'i,abunai,ai,aida,aimasho,aimasu,aisu,akai,akemasu,akete,aki,akusesu,amai,amari,ame,amerika,anata,ane,ani,anime,'
  + 'ano,ao,aoi,apato,araimasu,are,arigato,arigatogozaimasu,arimasen,arimasu,aruite,arukimasu,asa,asagohan,ashi,'
  + 'ashita,asobimasho,asobimasu,asoko,atama,atarashi,atatakai,atsui,atsumemasu,ba,badominton,bali,banana,bandung,'
  + 'bango,bangohan,basu,be,beddo,benkyo,benkyoshimashita,benkyoshimasu,benri,betsuni,bi,bijutsukan,bo,boru,boshi,'
  + 'bu,butaniku,byoin,byoki,cha,chan,chi,chichi,chigaimasu,chikaku,chikatetsu,chisai,chizu,cho,chokoreto,chotto,'
  + 'chu,chugakuse,chumon,da,daidokoro,daigakuse,daijobu,daisuki,dakara,dame,dansu,dare,dareno,dayo,de,dekakemasu,'
  + 'demasu,demo,denki,densha,denwa,denwabango,deshita,desho,desu,dewa,di,do,doa,dobutsuen,dochira,'
  + 'doitashimashite,doko,dokusho,domo,donna,dono,donokurai,dore,doshimashita,doshite,doyobi,dozo,ega,ego,eki,eko,'
  + 'en,enpitsu,eto,fa,fairu,fe,fi,fo,foku,fu,fuben,fude,fukimasu,fuku,fune,furimasen,furimasu,furui,futari,'
  + 'futatsu,futon,futsuka,fuyu,ga,gakki,gakko,gakuse,ge,gemu,genkan,genki,getsuyobi,gi,ginko,gita,go,'
  + 'gochisosamadeshita,gofun,gogatsu,gogo,gohan,gohyakuen,goji,goju,gomen,gomennasai,gozaimasu,gozen,gu,gurai,'
  + 'gyuniku,gyunyu,ha,hachi,hachigatsu,hachiji,haha,hai,hairimasu,haisha,haitemasu,haitte,hajimemashite,'
  + 'hajimemasu,hakimasu,hako,hana,hanashimasu,hanashite,hankachi,happyaku,hare,haru,hashi,hashirimasu,hashitte,'
  + 'hassai,hataraitemasu,hatarakimasu,hatsuka,hayai,he,hebi,heta,heya,hi,hidari,hihi,hikimasu,hikoki,hikui,hima,'
  + 'hiroi,hirokunai,hiru,hirugohan,hito,hitori,hitotsu,ho,hochikisu,hokenshitsu,hon,hon\'ya,hondana,hone,honto,'
  + 'hoshi,hotate,hoteru,hyaku,ichi,ichiba,ichiban,ichidai,ichido,ichigatsu,ichiji,ichijikan,ichimai,ichiman,ie,'
  + 'ika,ike,ikemasen,ikimasen,ikimasho,ikimasu,ikitai,ikkai,ikko,ikura,ikutsu,ima,imasen,imasu,imi,imoto,'
  + 'indoneshia,indoneshiago,indoneshiajin,inu,ippai,ippiki,ippon,irasshaimase,isha,isogashi,isogimasu,issatsu,'
  + 'issho,isu,itachi,itadakimasu,itai,itaria,itsu,itsuka,itsumo,itsutsu,itte,ittekimasu,itterasshai,ja,jakarta,'
  + 'jakaruta,jamu,janai,ji,jikan,jisho,jitensha,jo,jozu,ju,jugo,jugyo,jugyochu,juichi,juku,junigatsu,junisai,'
  + 'juppun,jusu,jyanai,ka,kaba,kaban,kabe,kaburimasu,kabuttemasu,kaerimasu,kafe,kagami,kagi,kaidan,kaimono,'
  + 'kaisha,kaishain,kaitai,kaite,kakao,kakarimasu,kakemasu,kaketemasu,kakimasu,kakkoi,kamera,kami,kangoshi,kanji,'
  + 'kanki,kao,kara,karada,karai,kare,karimasu,karui,kasa,kashimasu,kashu,kata,kau,kawa,kawai,kayobi,kaze,kazoku,'
  + 'ke,kedo,keki,keshigomu,ketai,ki,kikimasu,kimasu,kimuchi,kin\'yobi,kingyo,kino,kinoko,kion,kippu,kirai,kire,'
  + 'kisetsu,kite,kitemasu,kitsune,kitte,kiui,ko,koban,kocha,kodomo,koen,kohi,koi,koko,kokoa,kokose,kome,konbanwa,'
  + 'konbini,kondo,konnichiwa,kono,konshu,koppu,kore,kori,kosuto,kotae,kotoba,kotoshi,ku,kuchi,kudamono,kudasai,'
  + 'kuji,kuko,kuma,kumori,kun,kuni,kurabu,kurasu,kurisumasu,kuroi,kuruma,kusuri,kutsu,kutsushita,kya,kyandi,'
  + 'kyanpu,kyo,kyodai,kyonen,kyoshitsu,kyoto,kyu,ma,machi,machimasu,mada,made,mado,mae,maiasa,maiban,maiku,'
  + 'mainichi,majime,manga,massugu,mata,matte,me,medan,megane,memo,menyu,meron,mi,michi,midori,migi,mijikai,mikan,'
  + 'mikka,mimasen,mimasu,mimi,miruku,mise,misemasu,misete,misoshiru,mitai,mittsu,mizu,mo,mochiron,mokuyobi,momo,'
  + 'mono,moshi,motto,mu,mukai,muri,mushi,mushiatsui,muzukashi,muzukashikunai,na,nabe,nagai,nai,naifu,naka,namae,'
  + 'nan,nan\'yobi,nana,nanasai,nanban,nandesu,nangai,nangatsu,nani,nanji,nankai,nannichi,nannin,nanpun,nansai,'
  + 'naritai,nasu,natsu,natsuyasumi,ne,neko,nekutai,nemasu,nemui,netsu,ni,nichiyobi,nidai,nigiyaka,nihon,nihongo,'
  + 'nihonjin,niji,niju,nijuppun,nikai,nikki,niku,nimai,nisatsu,niwa,no,nodo,nomimasu,nomimono,nomitai,nonde,'
  + 'norimasu,noto,nu,nugimasu,nuide,nuno,nya,nyo,nyu,nyusu,oashisu,obasan,obento,oboemashita,oboemasu,ocha,'
  + 'odaiji,odorimasu,ofuro,ohayo,ohayogozaimasu,oi,oishi,ojisan,okaerinasai,okaike,okane,okasan,okashi,oki,'
  + 'okimasu,omedeto,omedetogozaimasu,omiyage,omocha,omoi,omoshiroi,omoshirokunai,onaji,onaka,onamae,'
  + 'onegaishimasu,onesan,ongaku,onisan,onomimono,onsen,orimasu,osaka,osara,oshiemasu,oshiete,osoi,oto,otosan,'
  + 'ototo,oyasuminasai,oyogimasu,oyu,pa,pairotto,pan,pati,pe,pen,pi,piano,po,pu,puru,ra,rainen,raion,raishu,'
  + 'rajio,ramen,re,rekishi,remon,resutoran,rezoko,ri,ringo,riyu,ro,roka,roku,rokuji,roppyaku,roshia,ru,rya,ryo,'
  + 'ryoko,ryori,ryorinin,ryoshin,ryu,sa,sai,saifu,sakana,sakka,sakki,sakura,sama,same,samui,san,sanbai,sanbiki,'
  + 'sanbon,sanbyaku,sanbyakuen,sangai,sanji,sanjihan,sanju,sanjudo,sanko,sannin,sanpo,sanposhimasu,sanzen,'
  + 'sawarimasu,sawatte,sayonara,se,sefuku,sekai,seki,sekken,semai,sen,sengetsu,sense,senshu,sentaku,'
  + 'sentakushimasu,seto,sha,shashin,shatsu,shi,shichiji,shigatsu,shigoto,shika,shiken,shimashita,shimasu,'
  + 'shimemasu,shimete,shinbun,shinsetsu,shio,shippo,shiranai,shiroi,shita,shitai,shitsumon,shizuka,sho,shogakuse,'
  + 'shokudo,shotai,shu,shukudai,shumatsu,shumi,so,sobo,sodesu,sofa,sofu,sofuto,sojishimasu,soko,sono,sora,sore,'
  + 'soreni,soshite,soto,su,sugoi,suie,suika,suiyobi,sukato,suki,sukoshi,sukunai,sumimasen,sumimasu,sundemasu,'
  + 'supa,supotsu,surabaya,sushi,suwarimasu,suwatte,suzushi,ta,tabemasen,tabemashita,tabemasho,tabemasu,tabemono,'
  + 'tabetai,tabun,tachimasu,tadaima,tai,taisetsu,taiya,takai,tako,takusan,takushi,tamago,tanjobi,tanoshi,'
  + 'tanoshimi,tanpopo,tanuki,taoru,tatte,te,teburu,tegami,tekisuto,ten\'in,tene,tenisu,tenki,tera,terebi,tesuto,'
  + 'ti,tisshu,to,toire,toka,toke,tokidoki,toku,tokyo,tomato,tomodachi,tonari,tori,torimasu,toriniku,toshokan,'
  + 'totemo,totte,tsu,tsugi,tsugo,tsuitachi,tsukaimasu,tsukareta,tsukatte,tsuki,tsukimasu,tsukue,tsukurimasu,'
  + 'tsumetai,tsuna,udon,ue,uki,umi,undoshimasu,usagi,ushi,ushiro,uta,utaimasu,wa,wakaranai,wakarimashita,wani,'
  + 'warui,wasuremashita,wasuremasu,watashi,watashino,wo,ya,yakusoku,yakyu,yama,yasai,yasashi,yashi,yasui,yasumi,'
  + 'yasumimasho,yasumimasu,yatta,yo,yoji,yojihan,yomimasu,yon,yonde,yondemasu,yonin,yori,yoroshiku,'
  + 'yoroshikuonegaishimasu,yoru,yote,yottsu,yu,yubi,yubinkyoku,yugata,yuki,yukkuri,yume,yumi,za,zannen,zasshi,ze,'
  + 'zehi,zenbu,zero,zo,zu,zubon',
);
