# Naskah video anak (versi 3, bahasa Inggris)

Berkas ini dibuat dari `tools/video/naskah-anak.mjs` dan `tools/video/narasi-anak.json`
(`node --experimental-websocket tools/video/buat-anak.mjs --naskah`). Ubah di sana, bukan di sini.

Format: tegak 1080x1920, 30 fps, H.264 + AAC. Zona aman: tanpa isi penting di 320 px bawah, 140 px kanan,
dan 180 px atas. Layar aplikasi adalah rekaman asli dengan bahasa tampilan Inggris; arti kata dan catatan pelajaran
di aplikasi masih berbahasa Indonesia. Teks layar video bukan subtitle lengkap narasi.
Musik dan efek dibuat sendiri dengan kode; musik mengecil saat ada narasi.

## Suara narasi

Barisnya ada di `tools/video/narasi-anak.json` (id adegan, teks, suara perempuan atau laki; "laki" adalah suara
Momo, dan `ucapan` adalah ejaan fonetik bila cara bacanya berbeda dari teks). Suara dibuat dengan Kokoro yang sudah
terpasang di komputer ini (`af_heart` dan `am_michael`, folder `../Cilukata-Suara-Mesin` atau `SUARA_MESIN`):

```
node tools/video/buat-suara.mjs
node --experimental-websocket tools/video/buat-anak.mjs
```

Lama adegan mengikuti panjang suara. Tanpa berkas suara, dipakai lama di tabel.

## Video 1: promosi (1:44)

| Mulai | Lama | Adegan | Suara | Narasi (English) | Teks layar |
|---|---|---|---|---|---|
| 0:00 | 5.5 s | `promo-01-psst`<br>Hidden words | perempuan | Psst! Some words are hiding. Can you find them? | Psst... / Words are / hiding! |
| 0:05 | 6.5 s | `promo-02-momo`<br>Meet Momo | laki | Peek-a-boo! I am Momo. Let's go on a word adventure! | Peek-a-boo! / I'm Momo! |
| 0:12 | 7 s | `promo-03-teka-ikan`<br>Riddle: fish | perempuan | Look, a hidden word! What is it? Take a guess! | What is this / word? / Take a guess! |
| 0:19 | 5 s | `promo-04-ikan`<br>Answer: fish | perempuan | It's a fish! In Mandarin, we say yu. | It's a / FISH!<br>yú = fish |
| 0:24 | 5.5 s | `promo-05-teka-kucing`<br>Riddle: cat | laki | Here comes another one. This one is Japanese! | One more! / What is it? |
| 0:29 | 5 s | `promo-06-kucing`<br>Answer: cat | laki | Neko! It means cat. Meow! | Neko! / MEOW!<br>neko = cat |
| 0:34 | 9 s | `promo-07-pulau`<br>Three languages | perempuan | Pick Mandarin, English, or Japanese. Japanese goes from Hiragana to N1. N2 and N1 are beta. | 3 languages! / Pick your island Real app screens<br>Japanese: Hiragana to N1 \| N2, N1 = beta |
| 0:43 | 9 s | `promo-07b-tampilan`<br>App language | perempuan | The buttons can speak Indonesian or English. Word meanings are still in Indonesian for now. | Buttons in / English too!<br>label "Indonesian"; label "English"; Word meanings: still Indonesian |
| 0:52 | 8 s | `promo-08-main`<br>Play a lesson | perempuan | Read, listen, and tap your answer. Every right answer gets you closer! | Listen. Tap! / Every answer counts<br>label "Your answer"; label "Check!"; "Which one is it?"; "Yay, you got it!" |
| 1:00 | 8 s | `promo-09-tulis`<br>Write it | laki | Draw the letter with your finger. Wrong order? Just try again! | Draw it with / your finger!<br>"Oops! Wrong order."; "Try again!"; "Great job!" |
| 1:08 | 9 s | `promo-10-ngobrol`<br>Chat with Momo | perempuan | Chat with Momo! Type your answer in Japanese. Momo is a scripted buddy, not a real person. | Chat with / Momo!<br>label "Type your answer"; Scripted buddy, not a real person |
| 1:17 | 5 s | `promo-11-kamus`<br>Dictionary | perempuan | Curious? Look it up in the dictionary. | Look up words<br>label "Search"; "Curious?" |
| 1:22 | 7.5 s | `promo-12-orangtua`<br>For grown-ups | perempuan | Grown-ups, there is a Kid mode. In Kid mode, Video Call never uses the microphone. | Hey, grown-ups!<br>Kid mode; No microphone in Video Call; Scripted call buddy, not a real person |
| 1:30 | 6 s | `promo-13-perangkat`<br>Devices | perempuan | Play on a phone, tablet, or laptop. Just open your web browser. | Phone, tablet, / laptop! / Just open the browser |
| 1:36 | 8.5 s | `promo-14-ajakan`<br>Come play | laki | Come find hidden words with me! Visit cilukata dash web, dot vercel, dot app. | Come play! / Find hidden words |

## Video 2: tutorial (nine missions) (4:03)

| Mulai | Lama | Adegan | Suara | Narasi (English) | Teks layar |
|---|---|---|---|---|---|
| 0:00 | 8.5 s | `tut-00-halo`<br>Hello | laki | Hi, I am Momo! Today we learn how to play. Win a star for every mission! | Hi, I'm Momo! / Let's learn / to play! |
| 0:08 | 7.5 s | `tut-01-peta`<br>Mission map | perempuan | Here is our mission map. Nine missions, nine stars. Ready? Let's go! | Mission map! / 9 missions, 9 stars |
| 0:16 | 12 s | `tut-02-buka`<br>Mission 1: open the website | perempuan | Mission one. Open your web browser. Go to cilukata dash web, dot vercel, dot app. | Open the / website<br>Type it in your web browser; Star 1! |
| 0:28 | 12 s | `tut-02b-tampilan`<br>App language | perempuan | See the two buttons on top? Pick Indonesian or English. We play in English! Word meanings stay in Indonesian for now. | Pick your / buttons!<br>label "Indonesian"; label "English"; Word meanings: still Indonesian |
| 0:40 | 14 s | `tut-03-siapa`<br>Mission 2: who is playing | perempuan | Mission two. Who is playing? Tap Kid. Now Kid mode is on! | Who is playing? / Tap "Kid"<br>label "Kid"; "Are you a kid?"; "Kid mode is on!"; Star 2! |
| 0:54 | 17.2 s | `tut-04-bahasa`<br>Mission 3: pick a language and play | perempuan | Mission three. Pick a language to learn. Then tap the big Play button! | Pick a language Then press / PLAY!<br>label "English"; label "Japanese"; label "Mandarin"; label "PLAY"; "Which one today?"; "Press the big button!"; Star 3! |
| 1:11 | 8 s | `tut-05-teka-apel`<br>Riddle: apple | laki | Quick riddle! What is this word? Think hard! | Quick riddle! / What is this? |
| 1:19 | 5.5 s | `tut-06-apel`<br>Answer: apple | laki | An apple! In Mandarin, it is ping guo. Yummy! | An APPLE! / Yummy!<br>píngguǒ = apple |
| 1:24 | 6 s | `tut-07-peta-tiga`<br>Map: three stars | perempuan | Three stars already! You are doing great. Keep going! | 3 stars! / Keep going! |
| 1:30 | 18.4 s | `tut-08-pelajaran`<br>Mission 4: play a lesson | perempuan | Mission four. Play a lesson. Tap your answer. Tap Check. Then tap Next to go on. | Play a lesson / Tap, then Check Then Next!<br>label "Your answer"; label "Check"; label "Next"; "Look closely!"; "Take your time."; "Hooray! Points!"; Star 4! |
| 1:49 | 17 s | `tut-09-ulang`<br>Mission 5: try again | perempuan | Mission five. Oops, a wrong answer? That is okay! It goes to your mistake book. Practice it again. | Oops? It's okay! / Practice it again<br>label "Oops!"; label "Check"; label "Practice"; label "Your answer"; "Mistakes are okay."; "You can do it!"; Star 5! |
| 2:06 | 17 s | `tut-10-kamus`<br>Mission 6: dictionary | perempuan | Mission six. Open Words, the dictionary. Type the pinyin. Then tap the word to learn more. | Words = Dictionary / "pengyou" = friend See how to write it<br>label "Words"; label "Type pinyin"; label "Tap the word"; "Curious about a word?"; Star 6! |
| 2:23 | 8 s | `tut-11-teka-anjing`<br>Riddle: dog | laki | Riddle time! This friend says woof woof. Can you guess? | Riddle time! / It says / "woof woof" |
| 2:31 | 5 s | `tut-12-anjing`<br>Answer: dog | laki | Inu! It means dog. Woof woof! | Inu! / WOOF!<br>inu = dog |
| 2:36 | 5.5 s | `tut-13-peta-enam`<br>Map: six stars | perempuan | Six stars! Only three more missions to go. | 6 stars! / 3 more to go |
| 2:41 | 22.5 s | `tut-14-tulis`<br>Mission 7: writing | perempuan | Mission seven. First, watch how to draw it. Next, trace it with your finger. Then write it from memory! | Write it! / 1. Watch 2. Trace 3. From memory Hanzi too!<br>label "Trace"; label "From memory"; "Watch the lines."; "Follow with a finger!"; "No peeking!"; "Big brain!"; Star 7! |
| 3:04 | 21 s | `tut-15-video`<br>Mission 8: Video Call | perempuan | Mission eight. Open Video Call and pick a friend. Stuck? Tap Help. Type your answer, and send it! | Video Call / Stuck? Tap Help Type, then send!<br>label "Video Call"; label "Pick a friend"; label "Help"; label "Type here"; label "Send"; "Ring, ring! Say hi!"; "Romaji is fine too!" |
| 3:25 | 9 s | `tut-16-naskah`<br>Mission 8: good to know | perempuan | Your call friend is scripted, not a real person. In Kid mode you type. No microphone. | Good to know!<br>Scripted buddy, not a real person; Kid mode: you type; No microphone; Star 8! |
| 3:34 | 18 s | `tut-17-pasang`<br>Mission 9: home screen | perempuan | Mission nine. Ask a grown-up to help. Save a backup in Profile. Then in Safari, tap Share, and Add to Home Screen. | Ask a grown-up! / Save a backup first iPhone: use Safari<br>label "Save backup"; label "How to install"; Profile: save a backup; Safari: tap Share; Add to Home Screen; Star 9! |
| 3:52 | 11 s | `tut-18-selesai`<br>All done | laki | Nine stars! You did it! Come back and find more hidden words. Peek-a-boo! | 9 stars! / You did it! Come play again! |
