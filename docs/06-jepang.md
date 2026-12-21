# Bahasa Jepang: Dasar, N5, N4, N3, N2, dan N1

Status: Dasar dan N5 (ja-b1 sampai ja-b38, 802 kata) N4 (ja-b39 sampai ja-b66, 738 kata dan bentuk baru), serta N3 (ja-b67 sampai ja-b118, 1.517 kata) sudah ditulis. N2 (ja-b119 sampai ja-b178, 1.779 kata) dan N1 (ja-b179 sampai ja-b218, 40 unit, sekitar 1.330 kata) sudah ditulis. Semua materi ditulis AI dan belum dicek penutur asli; aplikasi menandai N2 dan N1 sebagai **beta** (kepala bagian di peta dan "Tentang").

Sumber materi: `konten/jepang/*.txt` (diurut menurut nama berkas). `npm run bangun-jepang` membuat `public/data/course_ja.json` (Dasar dan N5) serta satu berkas per tingkat di atasnya (`course_ja_n4.json`, `course_ja_n3.json`, `course_ja_n2.json`); jangan diedit tangan. `npm run check` memeriksanya. Tingkat berkas mengikuti kolom tingkat di `@bagian`. Target N5 sekitar 800 kata (`@kata`), N4 sekitar 700 kata baru, N3 sekitar 1.500 kata baru, N2 sekitar 1.800 kata baru; 6 sampai 9 kata per pelajaran, 3 sampai 5 pelajaran per unit.

## Susunan (ja-b1 sampai ja-b38)
**Bagian 1 · Kana (ja-s1)**: kata contoh hanya memakai huruf yang sudah diajarkan; sekitar 12 kata per unit.
1. Hiragana あ-そ (sudah ada) · 2. Hiragana た-ほ (sudah ada) · 3. Hiragana ま-ん (sudah ada)
4. Dakuten が ざ だ ば dan ぱ: かぎ ごご でんわ かぜ ぶた ぺん · 5. Bunyi gabung きゃ..りょ, っ kecil, bunyi panjang: きって がっこう おかあさん おばあさん きょう しゃしん
6. Katakana ア-ソ: アイス ウイスキー サ行 · 7. Katakana タ-ホ: テスト ナイフ ホテル · 8. Katakana マ-ン: カメラ ラジオ ワイン メモ · 9. Katakana dakuten, gabungan, ー, ファ ティ: パン コーヒー テレビ パーティー ニュース

**Bagian 2 · Percakapan pertama (ja-s2, N5)**: tiap unit 20 sampai 25 kata, pola, satu dialog.
10. Salam: おはようございます こんにちは こんばんは さようなら おやすみ ありがとう すみません ごめんなさい いただきます ごちそうさま
11. Perkenalan: 私 名前 学生 先生 会社員 日本 インドネシア 国 人 はじめまして よろしく; pola `AはBです`, `Aは何ですか`, `の`
12. Angka 0-100: ゼロ 一 二 ... 十 二十 百; 歳, 番号, 電話
13. Harga dan belanja: 百 千 万 円 いくら これ それ あれ どれ 店 買う 高い 安い; `これをください`
14. Jam: 時 分 半 午前 午後 今 何時 朝 昼 夜; `から` `まで`
15. Hari dan tanggal: 月曜日-日曜日, 今日 明日 昨日 一月-十二月 一日-十日 二十日 誕生日
16. Keluarga: 父 母 兄 姉 弟 妹 お父さん お母さん 子ども 家族 一人 二人; `います`
17. Benda dan milik: 本 ペン かばん 傘 時計 机 いす 鍵 携帯; `この その あの` `誰の`

**Bagian 3 · Sehari-hari (ja-s3, N5)**
18. Tempat: ここ そこ あそこ どこ 駅 銀行 病院 学校 トイレ 公園 郵便局
19. Posisi: 上 下 中 外 前 後ろ 右 左 隣 近く; `AはBの上にあります`
20. Makanan: ご飯 パン 肉 魚 野菜 卵 果物 朝ご飯 昼ご飯 晩ご飯 おいしい
21. Minuman dan restoran: 水 お茶 コーヒー 牛乳 ジュース 注文 会計; `をください` `をお願いします`
22. Kata kerja ます: 起きる 寝る 食べる 飲む 見る 聞く 読む 書く 話す 行く 来る 帰る; partikel `を`
23. Rutinitas dan waktu: 毎日 毎朝 週末 勉強 仕事 掃除 洗濯 散歩; `に` `で` `へ`
24. Bentuk lampau dan negatif: `ました ません ませんでした`, 先週 去年 もう まだ
25. Transportasi: 電車 バス 車 自転車 飛行機 歩く 乗る 降りる 切符; `で` `から...まで`
26. Kata sifat い: 大きい 小さい 新しい 古い 暑い 寒い いい 悪い 難しい 易しい 楽しい
27. Kata sifat な: 静か にぎやか 便利 有名 元気 親切 きれい 暇 好き 嫌い 上手 下手
28. Hobi dan suka: 音楽 映画 本 旅行 料理 写真 サッカー 歌 絵; `が好きです`
29. Cuaca dan musim: 天気 雨 雪 晴れ くもり 風 春 夏 秋 冬 気温
30. Rumah: 部屋 台所 風呂 窓 ドア ベッド 冷蔵庫 階 `あります/います`

**Bagian 4 · Lanjutan N5 (ja-s4, N5)**
31. Bentuk て dan `てください`: 待つ 開ける 閉める 座る 立つ 見せる 教える
32. `ています` dan pakaian: 着る はく かぶる 服 靴 帽子 シャツ; 住む 働く
33. Izin dan larangan: `てもいいです` `てはいけません`, 撮る 使う 入る 出る 走る (吸う sengaja tidak diajarkan)
34. Keinginan: `たい` `ほしい`, 夢 休み 旅行 海 山 お土産
35. Ajakan dan janji: `ませんか` `ましょう`, 約束 一緒に 都合 会う 遊ぶ
36. Tubuh dan sakit: 頭 目 耳 口 歯 手 足 お腹 熱 風邪 痛い 薬 医者
37. Jumlah: 枚 本 台 個 冊 匹 杯 回, いくつ 何人
38. Perbandingan dan alasan: `より` `ほうが` `一番`, `から` `でも`, penutup N5

## N4 (ja-b39 sampai ja-b66)
Urutannya dijaga: soal hanya memakai bentuk yang sudah diajarkan di unit itu atau sebelumnya. Sekitar 25 kata baru per unit (sebagian berupa bentuk tata bahasa), pola, latihan kalimat, dan satu dialog.

**Bagian 5 · Bentuk baru (ja-s5)**
39. Bentuk ない dan `ないでください` · 40. `なければなりません` `なくてもいいです` `までに` · 41. Bentuk kamus, `ことができます`, `趣味は〜ことです` · 42. Bentuk た, `たことがあります` · 43. `たり〜たりします` `たほうがいいです` `ないほうがいいです` · 44. Lampau kata sifat: `かった` `くなかった` `でした` · 45. Bentuk biasa dan `と思います`

**Bagian 6 · Menyambung kalimat (ja-s6)**
46. `と言いました`, `か知っています` · 47. Keterangan kata benda (`私が作ったケーキ`) · 48. `とき` · 49. `まえに` `あとで` `てから` · 50. `ながら`, `〜方` · 51. `ので` dan `て`/`くて`/`で` · 52. `のに`

**Bagian 7 · Kemampuan, perubahan, pengandaian (ja-s7)**
53. Bentuk potensial · 54. `なります` `ようになります` `ようにしています` · 55. `つもり` `予定` bentuk ajakan `よう` · 56. `たら` · 57. `ば` `と` `なら` · 58. `かもしれません` `でしょう` `はずです` · 59. `そうです` (tampak dan katanya) `すぎます` `やすい` `にくい`

**Bagian 8 · Hubungan, pasif, dan keigo (ja-s8)**
60. `あげます` `もらいます` `くれます` · 61. `てあげます` `てもらいます` `てくれます` · 62. Kata kerja transitif dan intransitif, `ています` `てあります` · 63. `てしまいます` `ておきます` `てみます` · 64. Pasif (`られます`) · 65. Kausatif (`させます`) · 66. Keigo dasar (hormat dan merendah)

Tidak diajarkan: bentuk perintah kasar (`命令形`, `な` larangan), karena kurang cocok untuk anak.

## N3 (ja-b67 sampai ja-b118)
52 unit, sekitar 1.500 kata baru. Tiap unit: dua kartu panduan, tiga pelajaran kata (sekitar 29 kata), pola kalimat, dan satu dialog. Semua unit (bagian 9 sampai 16) sudah ditulis.

**Bagian 9 · Tujuan dan keputusan (ja-s9)**
67. `ために` (tujuan) · 68. `ように` (agar) · 69. `ことになりました` `ことになっています` · 70. `ことがあります` (kadang-kadang) `ことはありません` · 71. `ようとします` · 72. `ところです` `たばかりです` · 73. `まま` `っぱなし`

**Bagian 10 · Waktu dan proses (ja-s10)**
74. `あいだ` `あいだに` · 75. `うちに` · 76. `はじめます` `だします` `つづけます` `おわります` · 77. `きります` `かけ` · 78. `たびに` · 79. `ついでに`

**Bagian 11 · Dugaan dan kesan (ja-s11)**
80. `ようです` · 81. `らしいです` · 82. `みたいです` · 83. `がします` `気がします` · 84. `はずがありません` `わけがありません` · 85. `わけです` `わけではありません` · 86. `がります` `たがります`

**Bagian 12 · Sebab, ukuran, dan perbandingan (ja-s12)**
87. `おかげで` `せいで` · 88. `ため` (sebab) · 89. `ほど` `くらい` (sampai-sampai) · 90. `ば〜ほど` · 91. `ほど〜ない` `くらい〜はない` · 92. `に比べて`

**Bagian 13 · Gabungan partikel (ja-s13)**
93. `について` `に関して` · 94. `によって` · 95. `によると` · 96. `に対して` · 97. `にとって` · 98. `として` · 99. `とともに` `につれて`

**Bagian 14 · Menekankan dan membatasi (ja-s14)**
100. `だけでなく` · 101. `しか〜ありません` · 102. `こそ` · 103. `さえ` · 104. `など` `なんか` · 105. `てばかりいます`

**Bagian 15 · Syarat, harapan, dan permintaan (ja-s15)**
106. `ても` `としても` · 107. `ば〜のに` · 108. `といいです` · 109. `てほしいです` · 110. `させてもらえませんか` · 111. `べきです` · 112. `ように言います` `ように頼みます`

**Bagian 16 · Menuju mahir (ja-s16)**
113. `とおりに` · 114. `かわりに` · 115. `一方で` · 116. `向き` `向け` · 117. `ようがありません` · 118. Penutup N3: bahasa hormat lanjutan

## N2 (ja-b119 sampai ja-b178, beta)
60 unit, sekitar 1.800 kata baru. Susunan unit sama seperti N3 (dua kartu panduan, tiga pelajaran kata, pola kalimat, satu soal isian, satu dialog). Semua unit (bagian 17 sampai 26) sudah ditulis. N2 lebih banyak memakai ragam tulis dan resmi, jadi panduan menyebutkannya.

**Bagian 17 · Waktu dan kesempatan (ja-s17)**
119. `際に` (perjalanan) · 120. `にあたって` (acara) · 121. `次第` (urusan kantor) · 122. `たとたん` (kejadian mendadak) · 123. `最中に` (olahraga) · 124. `上で` (formulir dan keputusan)

**Bagian 18 · Alasan dan akibat (ja-s18)**
125. `以上は` (janji dan organisasi) · 126. `からには` (lomba) · 127. `あまり` (perasaan) · 128. `ことから` (asal nama) · 129. `ばかりに` (kekeliruan) · 130. `だけに` `だけあって` (keahlian)

**Bagian 19 · Menambah dan meluaskan (ja-s19)**
131. `上に` (sifat) · 132. `ばかりか` (kota) · 133. `はもちろん` (makanan) · 134. `をはじめ` (hewan) · 135. `にわたって` (cuaca) · 136. `を通じて` (seni dan budaya)

**Bagian 20 · Dasar dan patokan (ja-s20)**
137. `に基づいて` (data dan sains) · 138. `をもとに` (karya dan cerita) · 139. `に沿って` (rute dan rencana) · 140. `に応じて` (toko dan layanan) · 141. `次第で` (belajar) · 142. `を中心に` (daerah)

**Bagian 21 · Meski dan berlawanan (ja-s21)**
143. `ものの` (perangkat) · 144. `にもかかわらず` (relawan) · 145. `つつも` (kebiasaan) · 146. `ながらも` (hunian) · 147. `といっても` (masak) · 148. `からといって` (kesehatan)

**Bagian 22 · Tidak bisa tidak (ja-s22)**
149. `ざるを得ない` · 150. `ずにはいられない` · 151. `わけにはいかない` · 152. `しかない` `ほかない` · 153. `ないことはない` · 154. `ないことには`

**Bagian 23 · Kemungkinan (ja-s23)**
155. `おそれがある` · 156. `かねない` · 157. `かねます` · 158. `得る` `得ない` · 159. `っこない` · 160. `がたい`

**Bagian 24 · Keadaan dan kesan (ja-s24)**
161. `気味` · 162. `がち` · 163. `っぽい` · 164. `だらけ` · 165. `げ` · 166. `かのようだ`

**Bagian 25 · Pendapat dan penegasan (ja-s25)**
167. `に違いない` · 168. `に決まっている` · 169. `にすぎない` · 170. `ものだ` · 171. `ことだ` · 172. `というものだ`

**Bagian 26 · Menjelang N1 (ja-s26)**
173. `を問わず` · 174. `にかかわらず` · 175. `はともかく` · 176. `どころか` · 177. `に先立って` · 178. Penutup N2: `末に`

## N1 (ja-b179 sampai ja-b218, beta)
40 unit, sekitar 1.200 kata baru (30 kata per unit, bentuk unit sama seperti N2). Bagian 27 sampai 34, lima unit per bagian. N1 hampir seluruhnya ragam tulis dan resmi. Pengecoh soal isian hanya memakai pola yang sudah diajarkan dan tidak boleh cocok secara tata bahasa.

**Bagian 27 · Seketika dan berurutan (ja-s27)**: 179 `が早いか` · 180 `や否や` · 181 `なり` · 182 `そばから` · 183 `てからというもの`
**Bagian 28 · Mulai, batas, dan rentang (ja-s28)**: 184 `を皮切りに` · 185 `を限りに` · 186 `をもって` · 187 `に至るまで` · 188 `を控えて`
**Bagian 29 · Tujuan dan cara (ja-s29)**: 189 `べく` · 190 `んがために` · 191 `ながらに` · 192 `をものともせず` · 193 `を余儀なくされる`
**Bagian 30 · Alasan dan keadaan khusus (ja-s30)**: 194 `とあって` · 195 `ゆえに` · 196 `ばこそ` · 197 `ともなると` · 198 `ならでは`
**Bagian 31 · Keadaan penuh (ja-s31)**: 199 `まみれ` · 200 `ずくめ` · 201 `めく` · 202 `きらいがある` · 203 `ともなく`
**Bagian 32 · Penegasan perasaan (ja-s32)**: 204 `極まりない` · 205 `の至り` · 206 `といったらない` · 207 `を禁じ得ない` · 208 `てやまない`
**Bagian 33 · Meski dan tanpa peduli (ja-s33)**: 209 `とはいえ` · 210 `といえども` · 211 `いかんによらず` · 212 `であれ` · 213 `ないまでも`
**Bagian 34 · Menuju mahir (ja-s34)**: 214 `なくして` · 215 `にたえない` · 216 `に足る` · 217 `ずにはおかない` · 218 penutup N1: `てこそ`

## Format naskah
```
# komentar
@bagian ja-s2 | Bagian 2 · Percakapan pertama | はじめての会話 | keterangan | N5
@unit ja-b10 | あいさつ | Salam
@panduan Judul kartu panduan
teks bebas (boleh **tebal**) sampai baris @ berikutnya
@huruf Judul pelajaran          -> kana dipisah spasi, sebaiknya 5 huruf
あ い う え お
@kata Judul pelajaran           -> tulisan | arti | cara tulis lain (opsional, untuk penilai ucapan)
学生[がくせい] | pelajar
こんにちは | selamat siang | 今日は
@kalimat Judul pelajaran        -> kalimat | arti
私[わたし] は 学生[がくせい] です 。 | Saya pelajar.
@dialog Judul pelajaran | Judul percakapan
Yumi: はじめまして 。 | Salam kenal.
> catatan singkat (kartu materi di pelajaran mana pun)
? pertanyaan | teks Jepang (boleh kosong) | jawaban benar | salah | salah
```
Aturan:
- Susun kalimat hanya boleh punya satu urutan sah: paling banyak satu frasa yang bisa dipindah sebelum predikat.
- Setiap kanji diberi bacaan `漢字[かな]`. Kata dipisah spasi (menjadi ubin susun kalimat dan romaji); partikel `は へ を` ditulis terpisah supaya romajinya `wa e o`. Romaji dibuat otomatis, jangan diketik.
- `~` menyatukan beberapa kata menjadi satu ubin susun: `本[ほん]~は~机[つくえ]~の 上[うえ] に あります` menjadi 本は机の / 上 / に / あります. Pakai bila kalimat punya dua frasa yang bisa ditukar tempatnya (topik + tempat/waktu/objek): satukan semuanya sampai kata inti frasa terakhir, sisakan partikel dan predikatnya. Hindari juga pasangan `時 から 時 まで` yang bisa dibalik.
- Kata berakhir tanpa tanda baca; kalimat diakhiri `。` atau `？`.
- Nama tokoh utama ditulis `アンディ` (pembicara: `Andi`), otomatis diganti nama pelajar.
- Arti harus berbeda antar kata dalam satu unit (kalau tidak, pilihan jawaban jadi membingungkan).
- Soal dibuat otomatis: huruf = pilih, dengar, pasangkan, ketik romaji; kata = arti, dengar, pasangkan, ketik bacaan, ucapkan; kalimat = susun, arti, dengar, ucapkan; dialog = percakapan lalu soal.
- Setelah menulis: `npm run bangun-jepang && npm run check`.

## Penilaian
- Soal ketik: menerima kana (hiragana/katakana) atau romaji (termasuk `si ti tu hu ou/ō`); bunyi panjang tetap dibedakan.
- Soal bicara (Mode Dewasa, ja-JP): dibandingkan per bunyi kana dengan tulisan, bacaan, dan cara tulis lain. Keterbatasan: bila pengenal menulis kanji yang tidak ada di daftar itu, ucapan bisa dinilai belum cocok.

## Kamus Jepang
Tab Kamus untuk bahasa Jepang: daftar kata yang bisa dicari lewat kana, romaji, kanji, atau arti (Indonesia atau Inggris), dengan ikon suara ja-JP yang membacakan bacaan kana. Dibangun `tools/bangun-kamus-ja.mjs` (`npm run bangun-kamus-ja -- <jalur jmdict-eng-3.6.2.json>`) menjadi `public/data/kamus_ja.json`; `npm run check` memeriksanya (`--periksa`). JMdict tidak disimpan di repo.

- **Isi**: semua kata pelajaran Dasar sampai N1 (6.039 kata, dari contoh "Kata baru"; arti Indonesia dari pelajaran) plus entri JMdict yang bertanda umum (common), 19.329 kata dengan arti Inggris. Total 25.368 kata, sekitar 2,5 MB (batas 3 MB, dijaga pemeriksa).
- **Bacaan**: `kana` tanpa spasi (frasa seperti また あした menjadi またあした), `romaji` gaya Hepburn (dari kolom romaji pelajaran; untuk JMdict dari `kana.util.mjs`), `kanji` berisi kanji yang dipakai, sekali tiap aksara, sehingga satu kanji bisa dicari.
- **Arti**: kata pelajaran memakai arti Indonesia dari pelajaran, kata lain memakai arti Inggris dari JMdict (paling banyak tiga makna, 120 karakter). Makna yang ditandai kasar, vulgar, merendahkan, sensitif, atau slang tidak dimuat sebagai arti Inggris. Kata pelajaran yang juga ada di JMdict tidak diulang.
- **Urutan dan hasil**: kata pelajaran dulu menurut urutan materi, lalu JMdict menurut urutan asalnya. Pencarian: persis, lalu diawali, lalu memuat; paling banyak 50 hasil dengan jumlah total.
- **Unduhan**: `public/data/kamus_ja.json` diambil saat tab Kamus Jepang dibuka (`PemuatKamusJepang`, diingat sesi ini). Tidak ikut pra-simpan offline. Service worker menyimpannya di cache `kamus-cilukata` dengan jaringan dulu: salinan terakhir dipakai saat putus atau galat server.
- **Mode Anak**: kata disembunyikan bila (1) penanda JMdict menandainya kasar atau vulgar pada semua maknanya (`anak` = 0), (2) teksnya memuat pemicu daftar saring yang sudah ada (`teksTerlarang`, sama dengan saringan materi), atau (3) arti Inggrisnya memuat kata dewasa dari daftar khusus di `src/service/kamus-jepang.service.ts`. Daftar khusus itu ada karena daftar saring yang ada hanya berbahasa Indonesia dan Mandarin. Makna yang kasar dibuang dari arti; jadi kata biasa yang punya satu makna kasar tetap tampil tanpa makna itu.
- **Kanji detail belum dimuat**: arti dan bacaan kanji (KANJIDIC2) belum dipakai. Goresan kana dan kanji sudah dipakai oleh latihan menulis (lihat bagian Latihan menulis); sumbernya KanjiVG, di `public/licenses/LISENSI-KANJIVG.txt`.
- **Sumber dan lisensi**: JMdict (EDRDG, CC BY-SA 4.0) disebut di halaman Tentang (bahasa Jepang) dan di `public/licenses/LISENSI-KAMUS-JEPANG.txt`.
- **Perlu ditinjau**: arti Inggris dan daftar khusus Mode Anak belum dicek penutur asli atau orang tua. Kata seperti 性別 (sex, gender) sengaja disembunyikan di Mode Anak, sedangkan 胸 (chest, breast) tetap tampil; keputusan ini bisa diubah pemilik.

## Latihan menulis
Tab Menulis untuk bahasa Jepang: aksara per unit (kana dan kanji yang muncul di pelajaran, 216 unit dan 1.872 aksara: 152 kana dan 1.720 kanji), tiga tahap (lihat, jiplak, lalu dari ingatan), dan papan tulis yang menilai goresan. Memakai cara dan komponen yang sama dengan Hanzi (`docs/techdoc.md`, bagian Latihan menulis).

- **Data**: `public/data/goresan_ja.json` (sekitar 2 MB) dibangun `tools/bangun-goresan-ja.mjs` (`npm run bangun-goresan-ja -- <folder kanji KanjiVG>`) dari SVG KanjiVG (CC BY-SA 3.0). Berkas SVG-nya tidak disimpan di repo. Tiap goresan disimpan sebagai garis tengah berjarak 32 dalam kotak 1024 (y ke bawah), sama dengan data Hanzi; bentuk goresan dibuat dari garis tengah itu saat aplikasi berjalan. `npm run check` memeriksanya (`--periksa`): cakupan semua aksara pelajaran, bentuk, dan batas 3 MB.
- **Unduhan**: diambil saat latihan menulis Jepang dibuka (`PemuatGoresanJepang`, diingat sesi ini). Service worker menyimpannya di cache `kamus-cilukata` dengan jaringan dulu, seperti kamus Jepang.
- **Keterangan**: kana menampilkan bacaan romaji (`kana.util.mjs`); kanji tanpa bacaan. Aksara tanpa data goresan tidak bisa dilatih dan diberi keterangan.
- **Kemajuan**: catatan latihan per aksara dipakai bersama dengan Hanzi (aksara yang sama, tulisan yang sama).
- **Mode Anak**: tetap bisa menulis (tidak ada mikrofon di latihan menulis). Aksara yang memuat pemicu daftar saring tidak dipakai; kursus Mode Anak sudah disaring di tingkat pelajaran.
- **Keputusan**: stroke order dan bentuk dari KanjiVG, bukan dari Make Me a Hanzi; untuk kanji yang sama urutan goresannya bisa berbeda dari buku. Penutur asli perlu mengecek urutan goresan kana dan kanji yang sering dipakai.

## Ditunda
Video Call Jepang.
