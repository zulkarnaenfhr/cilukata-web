// Program kecil yang dikompilasi bersama berkas Swift ASLI repo iOS (lihat `tools/ekstrak-panggilan.mjs`).
// Tugasnya dua:
//   1. menulis isi Video Call yang masih berada di kode Swift (tokoh, adegan, obrolan bebas, cerita Inggris)
//      menjadi JSON, supaya tidak ada satu kalimat pun yang diketik ulang dengan tangan;
//   2. menjalankan mesin percakapan iOS yang asli dan mencatat keluarannya sebagai acuan tes versi web.
// Daftar kata kunci yang berada di dalam badan fungsi (tidak bisa dibaca dari luar) disisipkan oleh skrip Node
// sebagai `Aturan.swift`, yaitu potongan teks sumber asli.
//
// Pemakaian: ekstrak <folder keluaran>. Berkas cerita_vc.json, course.json, dan course_en.json harus ada di sebelah
// program hasil kompilasi (dibaca lewat Bundle.main seperti di aplikasi).
import Foundation

/// Stub: hanya nama bawaan yang dipakai `LearnerName.make`.
enum ProgressStore { static let defaultName = "Pelajar" }

// MARK: - Bantuan JSON

/// Pinyin seperti yang ditampilkan iOS, dengan nama pelajar asli ditulis sama seperti di materi.
func pinyin(_ hz: String) -> String {
    hz.pinyin.replacingOccurrences(of: "ān dí", with: "Āndí").replacingOccurrences(of: "Ān dí", with: "Āndí")
}

/// Satu kalimat: Hanzi (atau Inggris), pinyin (kosong untuk Inggris), dan arti Indonesia.
func kalimat(_ hz: String, _ id: String) -> [String: Any] {
    ["hz": hz, "py": hz.hasHanzi ? pinyin(hz) : "", "id": id]
}

/// Baris naskah percakapan.
func baris(_ l: DialogLine) -> [String: Any] {
    ["speaker": l.speaker, "hz": l.hz, "py": l.py, "id": l.id]
}

/// Menulis objek JSON yang stabil (kunci terurut).
func tulis(_ obj: Any, _ url: URL) {
    let data = try! JSONSerialization.data(withJSONObject: obj, options: [.sortedKeys, .withoutEscapingSlashes])
    try! data.write(to: url)
}

/// Membaca satu berkas JSON dari sebelah program.
func baca<T: Decodable>(_ nama: String, _ jenis: T.Type) -> T {
    let url = Bundle.main.url(forResource: nama, withExtension: "json")!
    return try! JSONDecoder().decode(jenis, from: Data(contentsOf: url))
}

// MARK: - Data

/// Tokoh tanpa instruksi AI.
func tokoh(_ c: CallCharacter) -> [String: Any] {
    ["id": c.id, "nama": c.name, "hz": c.hz, "peran": c.role, "warna": c.color, "kulit": c.skin, "rambut": c.hair,
     "baju": c.shirt, "rambutPanjang": c.longHair, "kacamata": c.glasses, "panda": c.isPanda,
     "nada": (Double(c.pitch) * 100).rounded() / 100]
}

/// Adegan tanpa instruksi AI (kalimat pembuka dan dua saran jawaban).
func adegan(_ s: CallScene) -> [String: Any] {
    var o = kalimat(s.hz, s.id)
    o["balasan"] = s.replies.map { kalimat($0.hz, $0.id ?? "") }
    return o
}

/// Data diri satu tokoh obrolan bebas.
func fakta(_ f: OfflineChatEngine.Facts) -> [String: Any] {
    let isi: [(String, OfflineChatEngine.Line)] = [
        ("name", f.name), ("age", f.age), ("from", f.from), ("work", f.work), ("hobby", f.hobby), ("food", f.food),
        ("family", f.family), ("pet", f.pet), ("hobbyMood", f.hobbyMood), ("weather", f.weather),
    ]
    return Dictionary(uniqueKeysWithValues: isi.map { ($0.0, kalimat($0.1.hz, $0.1.id) as Any) })
}

/// Nama kolom data diri yang dipakai satu pertanyaan.
func namaMilik(_ k: KeyPath<OfflineChatEngine.Facts, OfflineChatEngine.Line>) -> String {
    let semua: [(String, KeyPath<OfflineChatEngine.Facts, OfflineChatEngine.Line>)] = [
        ("name", \.name), ("age", \.age), ("from", \.from), ("work", \.work), ("hobby", \.hobby), ("food", \.food),
        ("family", \.family), ("pet", \.pet), ("hobbyMood", \.hobbyMood), ("weather", \.weather),
    ]
    return semua.first { $0.1 == k }!.0
}

/// Kalimat penggerak naskah, diambil dengan menjalankan mesin skenario yang asli.
@MainActor func skenario(_ bahasa: AppLanguage) async -> [String: Any] {
    AppLanguage.current = bahasa
    let inggris = bahasa.isEnglish
    let lines = [DialogLine(speaker: LearnerName.current.speaker, hz: inggris ? "Blue house." : "蓝色的房子。", py: "", id: "x")]
    let topic = CallTopic(id: "uji", title: "uji", subtitle: "uji", color: "#000000", unitID: nil, vocab: [], dialogs: [lines + lines + lines])
    let engine = ScriptedConversationEngine(character: CallCharacter.all[0], topic: topic)
    let mulai = try! await engine.start()
    let meleset = try! await engine.reply(to: inggris ? "purple" : "紫")
    for _ in 0..<2 { _ = try! await engine.reply(to: lines[0].hz) }
    let habis = try! await engine.reply(to: lines[0].hz)
    let pamit: CallTurn = habis.isFinal ? habis : try! await engine.reply(to: lines[0].hz)
    return [
        "giliran": ["hz": mulai.hanzi, "py": mulai.pinyin, "id": mulai.indonesia],
        "ulangi": ["hz": meleset.hanzi, "py": meleset.pinyin, "id": meleset.indonesia],
        "pamit": ["hz": pamit.hanzi, "py": pamit.pinyin, "id": pamit.indonesia],
        "bebas": (inggris ? ScriptedConversationEngine.englishFreeChat() : ScriptedConversationEngine.freeChat()).map(baris),
    ]
}

/// Semua data obrolan bebas tanpa AI.
@MainActor func obrolan() async -> [String: Any] {
    AppLanguage.current = .mandarin
    let engine = OfflineChatEngine(character: CallCharacter.all[0])
    let awal = try! await engine.start()
    let tanya0 = OfflineChatEngine.questions[0].ask
    let salamHz = String(awal.hanzi.dropLast(tanya0.hz.count))
    let salamID = String(awal.indonesia.dropLast(tanya0.id.count + 1))
    // Pertanyaan yang tidak dikenal: dijawab "tidak tahu", lalu pertanyaan yang sama diulang.
    let bingung = try! await engine.reply(to: "天上有几朵云？")
    let tidakTahuHz = String(bingung.hanzi.dropLast(tanya0.hz.count))
    let tidakTahuID = String(bingung.indonesia.dropLast(tanya0.id.count + 1))
    let ulang = try! await engine.reply(to: "再说一次")
    let ulangHz = String(ulang.hanzi.dropLast(bingung.hanzi.count))
    let ulangID = String(ulang.indonesia.dropLast(bingung.indonesia.count))
    let pamit = try! await engine.reply(to: "再见")
    var semuaFakta: [String: Any] = [:]
    for c in CallCharacter.all { semuaFakta[c.id] = fakta(OfflineChatEngine.facts(for: c)) }
    return [
        "salam": kalimat(salamHz, salamID),
        "pamit": kalimat(pamit.hanzi, pamit.indonesia),
        "tidakTahu": kalimat(tidakTahuHz, tidakTahuID),
        "awalanUlang": kalimat(ulangHz, ulangID.trimmingCharacters(in: .whitespaces)),
        "pertanyaan": OfflineChatEngine.questions.map { q in
            ["kunci": q.key, "tanya": kalimat(q.ask.hz, q.ask.id), "balasan": q.replies.map { kalimat($0.0, $0.1) },
             "reaksi": kalimat(q.react.hz, q.react.id), "milik": namaMilik(q.own)] as [String: Any]
        },
        "fakta": semuaFakta,
        "aturanReaksi": aturanReaksi().map { ["kata": $0.0, "baris": kalimat($0.1.hz, $0.1.id)] as [String: Any] },
        "aturanJawaban": aturanJawaban(),
    ]
}

/// Topik bercerita (bahasa Inggris tingkat lanjut).
@MainActor func ceritaInggris() -> [[String: Any]] {
    /// Pasangan (Inggris, Indonesia).
    func p(_ t: (String, String)) -> [String: Any] { ["hz": t.0, "py": "", "id": t.1] }
    return StoryTopic.all.map { t in
        ["id": t.id, "judul": t.title, "kemampuan": t.skill, "pembuka": p(t.opening), "penutup": p(t.closing),
         "langkah": t.steps.map { s in
             ["tanya": p((s.ask, s.askID)), "petunjuk": s.guide, "contoh": p(s.model), "lain": p(s.alt),
              "tanggapan": p(s.react), "lampau": s.past] as [String: Any]
         }]
    }
}

/// Dua kalimat tokoh di latihan bercerita yang berada di dalam mesinnya: diambil dengan menjalankan mesin asli.
@MainActor func ucapanBercerita() async -> [String: Any] {
    AppLanguage.current = .english
    let story = StoryTopic.all[0]
    let engine = StoryConversationEngine(story: story)
    _ = try! await engine.start()
    let kurang = try! await engine.reply(to: "ok")
    let ulang = try! await engine.reply(to: "repeat")
    AppLanguage.current = .mandarin
    return [
        "mintaLagi": ["hz": String(kurang.hanzi.dropLast(story.steps[0].ask.count + 1)), "py": "",
                      "id": String(kurang.indonesia.dropLast(story.steps[0].askID.count + 1))],
        "awalanUlang": ["hz": String(ulang.hanzi.dropLast(kurang.hanzi.count)).trimmingCharacters(in: .whitespaces), "py": "",
                        "id": String(ulang.indonesia.dropLast(kurang.indonesia.count)).trimmingCharacters(in: .whitespaces)],
    ]
}

/// Isi lengkap `panggilan.json`.
@MainActor func data() async -> [String: Any] {
    var nama: [String: Any] = [:]
    for (k, v) in ScriptedConversationEngine.names { nama[k] = ["py": v.py, "id": v.id] }
    return [
        "tokoh": ["mandarin": CallCharacter.all.map(tokoh), "english": CallCharacter.english.map(tokoh)],
        "nama": nama,
        "adegan": [
            "bebas": ["mandarin": adegan(CallScene.free), "english": adegan(CallScene.englishFree)],
            "mandarin": CallScene.all.mapValues(adegan),
            "english": CallScene.english.mapValues(adegan),
        ],
        "skenario": ["mandarin": await skenario(.mandarin), "english": await skenario(.english)],
        "obrolan": await obrolan(),
        "ceritaInggris": ceritaInggris(),
        "pelatih": ["lampauTakBeraturan": StoryCoach.irregular, "penghubung": StoryCoach.connectors,
                    "minKata": StoryCoach.minWords, "minKataUlang": StoryCoach.minRetellWords,
                    "sudahLampau": lampauLain(), "bukanLampau": bukanLampau(), "bolehDasar": bolehDasar()],
        "mintaUlang": mintaUlang(),
        "salahDengar": namaSalahDengar().map { ["hz": $0.hz, "py": $0.py, "id": $0.id] },
        "bercerita": await ucapanBercerita(),
    ]
}

// MARK: - Acuan

/// Satu giliran sebagai satu baris teks, sama persis dengan `garisGiliran` di tes web.
func garis(_ t: CallTurn) -> String {
    [t.hanzi, t.indonesia, t.suggestions.map(\.hz).joined(separator: "|"), t.isFinal ? "1" : "0", t.endsChapter ? "1" : "0"]
        .joined(separator: "\u{1f}")
}

/// Memainkan sebuah mesin dengan selalu menjawab memakai saran pertama.
@MainActor func mainkan(_ e: ConversationEngine) async -> [String] {
    var t = try! await e.start(), out = [garis(t)]
    var n = 0
    while !t.isFinal, !t.endsChapter, n < 40, let s = t.suggestions.first {
        t = try! await e.reply(to: s.hz)
        out.append(garis(t))
        n += 1
    }
    return out
}

/// Seluruh keluaran mesin yang dibandingkan dengan versi web.
@MainActor func acuan() async -> [String: Any] {
    var out: [String: Any] = [:]
    let namaUji = [LearnerName.original, LearnerName.make(name: "Sinta", chinese: nil), LearnerName.make(name: "Budi", chinese: "小安")]

    // 1. Naskah cerita dengan beberapa nama dan tokoh.
    var cerita: [[String: Any]] = []
    for (i, me) in namaUji.enumerated() {
        LearnerName.current = me
        let c = CallCharacter.all[i + 1]
        for (topik, s) in CallStory.all.sorted(by: { $0.key < $1.key }) {
            for bab in [1, 5] {
                cerita.append(["topik": topik, "babak": bab, "tokoh": c.id, "nama": ["hz": me.hz, "py": me.py, "id": me.id],
                               "baris": s.lines(chapter: bab, character: c).map(baris)])
            }
        }
    }
    out["cerita"] = cerita
    LearnerName.current = .original

    // 2. Topik per bahasa dan mode, dan naskah skenario yang dimainkan sampai habis.
    var topik: [String: Any] = [:], main: [[String: Any]] = []
    for bahasa in AppLanguage.allCases {
        for dibatasi in [false, true] {
            AppLanguage.current = bahasa
            ContentPolicy.isRestricted = dibatasi
            let course = CourseLoader.load(language: bahasa, restricted: dibatasi)
            let daftar = CallTopic.from(course: course)
            let mode = "\(bahasa.rawValue)-\(dibatasi ? "anak" : "dewasa")"
            topik[mode] = daftar.map(\.id)
            let daftarTokoh = bahasa.isEnglish ? CallCharacter.english : CallCharacter.all
            var semua = daftar
            if !dibatasi, bahasa.isEnglish { semua.insert(CallTopic.free, at: 0) }
            for t in semua {
                for c in [daftarTokoh[0], daftarTokoh[1], daftarTokoh[2]] {
                    // Naskah acak hanya bila tak ada percakapan berisi pelajar; tidak ikut acuan.
                    let cocok = t.dialogs.isEmpty || t.dialogs.contains { d in d.count >= 3 && d.contains { $0.speaker == LearnerName.current.speaker } }
                    guard cocok else { continue }
                    main.append(["mode": mode, "topik": t.id, "tokoh": c.id,
                                 "giliran": await mainkan(ScriptedConversationEngine(character: c, topic: t))])
                }
            }
        }
    }
    ContentPolicy.isRestricted = false
    AppLanguage.current = .mandarin
    out["topik"] = topik
    out["skenario"] = main

    // 3. Penilaian jawaban naskah.
    let pasangan: [(String, String)] = [
        ("我今年三十岁", "我今年二十二岁。"), ("这是我爸爸", "对，这是我爸爸，这是我妈妈。"), ("我想买苹果", "我叫安迪。"),
        ("早上好我不是老师", "早上好！我不是老师。"), ("早上好", "早上好！我不是老师。"), ("我是学生", "没关系！我也是学生。"),
        ("我很好谢谢", "我很好，谢谢！你呢？"), ("再见", "我很好，谢谢！"), ("我要一碗面条", "我要一碗面条。"), ("我要茶", "我要一碗面条。"),
        ("我住在雅加达", "我住在印尼。"), ("", "你好！"), ("在见", "再见！"), ("I am from Indonesia", "I'm from Indonesia."),
        ("I'm from Jakarta", "I'm from Indonesia."), ("my name is Sinta", "My name is Andi."), ("yes a little", "Yes, a little."),
        ("I like dogs", "I like listening to music."), ("I have 2 sisters", "I have two sisters."), ("goodbye", "Yes, a little."),
    ]
    out["terima"] = pasangan.map { ["ucap": $0.0, "harap": $0.1, "lulus": ScriptedConversationEngine.accepts($0.0, expected: $0.1)] as [String: Any] }

    // 4. Aturan obrolan bebas dan teks.
    var kataUji = aturanReaksi().flatMap(\.0) + ["我很喜欢", "我今天很好！", "我不太喜欢看电影", "我有一个哥哥", "天气不错"]
    out["reaksi"] = kataUji.map { [$0, OfflineChatEngine.reaction(to: $0)?.hz ?? ""] }
    let lina = OfflineChatEngine.facts(for: CallCharacter.all[1])
    kataUji = ["你叫什么名字？", "你多大了？", "你是哪国人？", "你做什么工作？", "你喜欢吃什么？", "你家有几口人？", "你有猫吗？", "你喜欢什么？",
               "你好吗？", "今天几号？", "你喜欢狗吗？", "你住在哪儿？", "我很好"]
    out["jawaban"] = kataUji.map { [$0, OfflineChatEngine.answer(to: $0, facts: lina)?.hz ?? ""] }
    let teks = ["再说一次", "我听不懂", "Sorry?", "sorry", "I'm sorry I'm late", "Can you repeat that", "ulangi", "你呢", "你家有几口人", "我喜欢喝茶",
                "一共多少钱？", "Hello", "明白了", "不明白"]
    out["teks"] = teks.map { ["teks": $0, "ulang": CallReplyRules.asksToRepeat($0), "tanya": CallReplyRules.isQuestion($0),
                              "kosong": CallReplyRules.isEmptyAnswer($0)] as [String: Any] }

    // 5. Mode Anak: ketikan pinyin tanpa nada.
    let ketik: [(String, String, String)] = [
        ("zaoshang hao wo bu shi laoshi", "早上好！我不是老师。", "Zǎoshang hǎo! Wǒ bú shì lǎoshī."),
        ("Zaoshanghao", "早上好！我不是老师。", "Zǎoshang hǎo! Wǒ bú shì lǎoshī."),
        ("wo bu shi laoshi", "早上好！我不是老师。", "Zǎoshang hǎo! Wǒ bú shì lǎoshī."),
        ("wo shi", "我是学生。", "Wǒ shì xuésheng."), ("wo shi xuesheng", "我是学生。", "Wǒ shì xuésheng."),
        ("ni hao", "你好！", "Nǐ hǎo!"), ("selamat pagi", "早上好！", "Zǎoshang hǎo!"),
    ]
    out["ketik"] = ketik.map { ["ketik": $0.0, "hz": $0.1, "py": $0.2, "sama": TypedAnswer.isPinyin($0.0, of: $0.1, py: $0.2)] as [String: Any] }

    // 6. Cerita Inggris dengan jawaban tetap: koreksi dan rangkuman.
    AppLanguage.current = .english
    let jawaban = ["ok", "I went to Bali with my family last summer.", "yes", "then we go to the beach and suddenly it was raining so hard",
                   "First I woke up early, then we swim in the sea because it was hot.", "no", "no",
                   "I played with my brother after that we ate noodles and finally we slept in the hotel"]
    var inggris: [[String: Any]] = []
    for s in StoryTopic.all {
        let e = StoryConversationEngine(story: s)
        var t = try! await e.start()
        var giliran = [[garis(t), t.correction]]
        var i = 0
        while !t.isFinal, i < 30 {
            t = try! await e.reply(to: jawaban[i % jawaban.count])
            giliran.append([garis(t), t.correction])
            i += 1
        }
        inggris.append(["topik": s.id, "giliran": giliran, "rangkuman": t.recap])
    }
    out["bercerita"] = ["jawaban": jawaban, "sesi": inggris]
    AppLanguage.current = .mandarin
    return out
}

@main struct Ekstrak {
    @MainActor static func main() async {
        ContentPolicy.isRestricted = false
        let keluar = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        tulis(await data(), keluar.appendingPathComponent("data.json"))
        tulis(await acuan(), keluar.appendingPathComponent("acuan.json"))
    }
}
