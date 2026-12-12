import type { ExamSkillKey } from "./examPracticeData";

export interface CuratedExamTierQuestion {
  id: string;
  skill: ExamSkillKey;
  skillLabelId: string;
  subLabelId: string;
  promptId: string;
  targetStimulus?: string;
  readingPassage?: string;
  romanization?: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanationId: string;
}

/**
 * Curated high-contrast level banks for major proficiency exams:
 * - intermediate: practical formal/polite grammar (~습니다, ~ので, phrasal verbs, 2-3 line reading)
 * - advanced: idioms, proverbs, academic/news register, 4-6 line analytical reading passages
 */
export const CURATED_INTERMEDIATE_EXAM_BANK: Record<
  string,
  CuratedExamTierQuestion[]
> = {
  ko: [
    {
      id: "ko-int-exam-1",
      skill: "structure",
      skillLabelId: "Tata Bahasa Praktis",
      subLabelId: "Bentuk Sopan & Alasan (~아서/어서)",
      promptId:
        "Pilih kalimat berakhiran formal (-습니다/ㅂ니다) yang paling tepat untuk menjelaskan alasan keterlambatan di kantor:",
      options: [
        "비가 많이 와서 지하철이 늦게 도착했습니다.",
        "비가 많이 오고 지하철이 안녕합니다.",
        "비가 많이 사과라서 지하철이 물입니다.",
        "비가 많이 와서 지하철이 주세요.",
      ],
      correctIndex: 0,
      explanationId:
        "Pola '-아서/어서' menyatakan sebab-akibat ('karena hujan deras') dan ditutup bentuk lampau formal '-했습니다' sesuai standar TOPIK I–II.",
    },
    {
      id: "ko-int-exam-2",
      skill: "vocab",
      skillLabelId: "Kosakata Kerja & Kuliah",
      subLabelId: "Kosakata Formal Sehari-hari",
      targetStimulus: "회의 일정을 다음 주로 연기하게 되었습니다.",
      romanization: "Hoeui iljeongeul daeum juro yeongihage doeeotseumnida.",
      promptId:
        "Apa arti kata '연기하다' (yeongihada) dalam konteks kalimat jadwal rapat tersebut?",
      options: [
        "Menunda / menjadwalkan ulang",
        "Membeli tiket perjalanan",
        "Menyelesaikan laporan tepat waktu",
        "Membuka pintu ruang rapat",
      ],
      correctIndex: 0,
      explanationId:
        "'회의 일정을 연기하다' berarti menunda jadwal rapat. Ini adalah kosakata kerja inti level Menengah (TOPIK I–II).",
    },
    {
      id: "ko-int-exam-3",
      skill: "structure",
      skillLabelId: "Tata Bahasa Praktis",
      subLabelId: "Partikel Penghubung (~는데)",
      targetStimulus: "주말에 같이 등산하려고 하는데 시간이 괜찮으세요?",
      romanization: "Jumare gachi deungsanharyeogo haneunde sigani gwaenchaneuseyo?",
      promptId:
        "Fungsi akhiran '-(으)려고 하는데' dalam kalimat percakapan di atas adalah...",
      options: [
        "Menyampaikan rencana terlebih dahulu sebelum bertanya atau mengajak",
        "Menyatakan kejadian yang sudah berlalu minggu lalu",
        "Melarang lawan bicara pergi ke luar rumah",
        "Menyebutkan harga barang di pasar tradisional",
      ],
      correctIndex: 0,
      explanationId:
        "Gabungan '-(으)려고 하다' (berencana) + '-는데' (membuka latar percakapan) dipakai halus saat mengajak rekan di level Menengah.",
    },
    {
      id: "ko-int-exam-4",
      skill: "comprehension",
      skillLabelId: "Bacaan Pendek",
      subLabelId: "Pemahaman Pengumuman (2–3 Baris)",
      readingPassage:
        "다음 주 수요일 오후 2시에 3층 회의실에서 신입 사원 교육이 있습니다.\n모든 팀원들은 10분 전까지 노트북과 필기도구를 준비해서 참석해 주시기 바랍니다.\n문의 사항이 있으면 인사팀으로 연락해 주세요.",
      romanization:
        "Daeum ju suyoil ohu dusie samcheung hoeuisireseo sinip sawon gyoyugi itseumnida...",
      promptId:
        "Berdasarkan pengumuman kantor di atas, apa yang harus dilakukan peserta sebelum pelatihan dimulai?",
      options: [
        "Hadir 10 menit lebih awal dengan membawa laptop dan alat tulis",
        "Menghubungi tim HR untuk membatalkan rapat hari Rabu",
        "Menunggu di lobi lantai 1 sampai pukul 3 sore",
        "Mengirimkan laporan tertulis sebelum hari Senin",
      ],
      correctIndex: 0,
      explanationId:
        "'10분 전까지 노트북과 필기도구를 준비해서 참석해 주시기 바랍니다' berarti hadir sebelum 10 menit dimulai dengan membawa laptop dan alat tulis.",
    },
    {
      id: "ko-int-exam-5",
      skill: "comprehension",
      skillLabelId: "Bacaan Pendek",
      subLabelId: "Dialog Kampus & Jadwal (2–3 Baris)",
      readingPassage:
        "민수: 수진 씨, 내일 도서관에서 같이 시험 공부할까요?\n수진: 미안해요, 내일은 아르바이트가 있어서 오후 6시 이후에나 시간이 돼요.\n민수: 그럼 7시에 학교 앞 카페에서 만나는 게 어때요?",
      promptId:
        "Mengapa Sujin tidak bisa belajar bersama di siang hari besok?",
      options: [
        "Karena ia memiliki jadwal kerja paruh waktu (아르바이트)",
        "Karena perpustakaan kampus sedang tutup renovasi",
        "Karena ia sudah selesai mengikuti seluruh ujian",
        "Karena kafe di depan kampus terlalu ramai",
      ],
      correctIndex: 0,
      explanationId:
        "Sujin menjelaskan '아르바이트가 있어서' (karena ada kerja paruh waktu), sehingga baru luang setelah pukul 6 sore.",
    },
    {
      id: "ko-int-exam-6",
      skill: "vocab",
      skillLabelId: "Kosakata Praktis",
      subLabelId: "Ekspresi Layanan & Transportasi",
      targetStimulus: "환승역에서 내려서 2호선으로 갈아타셔야 합니다.",
      romanization: "Hwanseungyeogeseo naeryeoseo ihoseoneuro garatasyeoya hamnida.",
      promptId:
        "Apa maksud kata '갈아타다' (garatada) dalam petunjuk arah kereta bawah tanah ini?",
      options: [
        "Berpindah / transit ke jalur kereta lain",
        "Membeli kartu transportasi baru di loket",
        "Duduk di kursi prioritas penumpang",
        "Berjalan kaki keluar melalui pintu nomor dua",
      ],
      correctIndex: 0,
      explanationId:
        "'갈아타다' (atau 환승하다) adalah kata wajib level Menengah yang berarti berpindah/transit kendaraan umum.",
    },
    {
      id: "ko-int-exam-7",
      skill: "structure",
      skillLabelId: "Tata Bahasa Praktis",
      subLabelId: "Bentuk Pengalaman (~아/어 보다)",
      targetStimulus: "이 음식은 처음 먹어 보는데 생각보다 매콤하고 맛있네요.",
      romanization: "I eumsigeun cheoeum meogeo boneunde saenggakboda maekomhago masinneyo.",
      promptId:
        "Kalimat di atas mengungkapkan perasaan pembicara bahwa makanan tersebut...",
      options: [
        "Baru pertama kali dicoba dan rasanya lebih pedas-enak dari perkiraan",
        "Sudah dimakan setiap hari sejak tahun lalu",
        "Terlalu mahal dan tidak cocok dengan seleranya",
        "Harus dimasak ulang sebelum bisa disajikan",
      ],
      correctIndex: 0,
      explanationId:
        "Kombinasi '처음 먹어 보다' (baru mencoba makan) dan '생각보다' (daripada yang dikira) sering muncul pada soal TOPIK I–II.",
    },
    {
      id: "ko-int-exam-8",
      skill: "comprehension",
      skillLabelId: "Pemahaman Konteks",
      subLabelId: "Respons Sopan Dunia Kerja",
      targetStimulus: "이번 프로젝트 자료를 오늘 오후까지 정리해 주실 수 있나요?",
      promptId:
        "Respons paling profesional dan sopan untuk menyanggupi permintaan rekan kerja tersebut adalah...",
      options: [
        "네, 알겠습니다. 오후 5시 전까지 정리해서 보내 드리겠습니다.",
        "안녕, 내일 아침에 물 좀 주세요.",
        "저는 어제 도서관에 갔어요.",
        "사과하고 우유가 아주 맛있습니다.",
      ],
      correctIndex: 0,
      explanationId:
        "'네, 알겠습니다. ... 보내 드리겠습니다' memakai bentuk sopan formal (-겠습니다) dan kata bantu hormat '-드리다'.",
    },
  ],
  ja: [
    {
      id: "ja-int-exam-1",
      skill: "structure",
      skillLabelId: "Tata Bahasa JLPT N4–N3",
      subLabelId: "Bentuk Alasan & Penghubung (~ので)",
      targetStimulus: "電車が遅延しているので、会議に十分ほど遅れそうです。",
      romanization: "Densha ga chien shite iru node, kaigi ni juppun hodo okuresou desu.",
      promptId:
        "Apa maksud kalimat percakapan kerja di atas?",
      options: [
        "Karena kereta terlambat, sepertinya saya akan telat rapat sekitar 10 menit.",
        "Karena rapat sudah selesai, saya pulang naik kereta lebih awal.",
        "Kereta hari ini sangat cepat sehingga semua peserta sudah berkumpul.",
        "Saya membatalkan rapat selama sepuluh hari ke depan.",
      ],
      correctIndex: 0,
      explanationId:
        "'遅延している' (sedang terlambat/delay) + 'ので' (karena) + '遅れそうです' (kelihatannya akan telat) adalah pola khas JLPT N4–N3.",
    },
    {
      id: "ja-int-exam-2",
      skill: "vocab",
      skillLabelId: "Kosakata Praktis N3",
      subLabelId: "Kehidupan Kerja & Akademik",
      targetStimulus: "来週のプレゼンのために、資料をわかりやすくまとめました。",
      romanization: "Raishuu no purezen no tame ni, shiryou o wakariyasuku matomemashita.",
      promptId:
        "Arti kata kerja 'まとめる' (matomeru) pada kalimat tersebut adalah...",
      options: [
        "Merangkum / menyusun materi secara rapi",
        "Menghapus seluruh dokumen dari komputer",
        "Menunda jadwal presentasi ke bulan depan",
        "Membeli proyektor baru untuk kantor",
      ],
      correctIndex: 0,
      explanationId:
        "'資料をまとめる' berarti merangkum dan menyusun bahan presentasi agar mudah dipahami.",
    },
    {
      id: "ja-int-exam-3",
      skill: "comprehension",
      skillLabelId: "Bacaan Pendek",
      subLabelId: "Pemberitahuan Stasiun (2–3 Baris)",
      readingPassage:
        "お客様にお知らせいたします。ただいま強風の影響で、東線の一部の電車に遅れが出ております。\nお急ぎのところ大変ご迷惑をおかけいたしますが、振り替え輸送もご利用いただけます。\n最新の運行状況は改札口前の案内板をご確認ください。",
      promptId:
        "Mengapa kereta jalur timur mengalami keterlambatan berdasarkan pengumuman tersebut?",
      options: [
        "Karena pengaruh angin kencang (強風)",
        "Karena ada perbaikan rel di pintu gerbang utama",
        "Karena jadwal operasional hari libur nasional",
        "Karena seluruh penumpang diminta pindah ke bus malam",
      ],
      correctIndex: 0,
      explanationId:
        "'強風の影響で' berarti 'akibat pengaruh angin kencang'. Penumpang juga diarahkan melihat papan informasi di depan gerbang tiket.",
    },
    {
      id: "ja-int-exam-4",
      skill: "structure",
      skillLabelId: "Tata Bahasa JLPT N3",
      subLabelId: "Pengalaman & Percobaan (~てみる / ~ことにする)",
      targetStimulus: "難しいと思っていましたが、実際にやってみたら意外と面白かったです。",
      romanization: "Muzukashii to omotte imashita ga, jissai ni yatte mitara igai to omoshirokatta desu.",
      promptId:
        "Apa nuansa kata '意外と' (igai to) dalam kalimat di atas?",
      options: [
        "Di luar dugaan / ternyata lebih menarik dari yang dibayangkan",
        "Sama sekali tidak berguna bagi pekerjaan",
        "Terlalu sulit untuk dicoba sekali lagi",
        "Sudah pernah dipelajari sejak kecil",
      ],
      correctIndex: 0,
      explanationId:
        "'〜てみたら意外と〜' menyatakan hasil di luar dugaan setelah mencoba melakukan sesuatu.",
    },
    {
      id: "ja-int-exam-5",
      skill: "comprehension",
      skillLabelId: "Bacaan Pendek",
      subLabelId: "Email Rekan Kerja (2–3 Baris)",
      readingPassage:
        "佐藤様、先ほどお送りいただいた見積書を確認いたしました。\n全体の金額は問題ありませんが、納期の箇所だけ来月5日に修正していただけますか。\nお手数ですが、本日夕方までにご返信をお待ちしております。",
      promptId:
        "Bagian mana dari dokumen penawaran yang diminta untuk direvisi oleh pengirim email?",
      options: [
        "Tanggal tenggat pengiriman (納期) diubah menjadi tanggal 5 bulan depan",
        "Total harga penawaran diturunkan setengahnya",
        "Nama perusahaan penerima dihapus dari halaman depan",
        "Pengiriman laporan diundur sampai tahun depan",
      ],
      correctIndex: 0,
      explanationId:
        "Pengirim menyetujui total biaya ('全体の金額は問題ありません'), namun meminta revisi hanya pada tanggal pengiriman ('納期の箇所だけ来月5日に修正').",
    },
    {
      id: "ja-int-exam-6",
      skill: "vocab",
      skillLabelId: "Kosakata Harian Lanjutan",
      subLabelId: "Perbandingan & Saran",
      targetStimulus: "予約なしでも入れますが、週末はかなり混み合います。",
      romanization: "Yoyaku nashi demo hairemasu ga, shuumatsu wa kanari komiaimasu.",
      promptId:
        "Apa maksud kata '混み合う' (komiau) pada kalimat di atas?",
      options: [
        "Sangat ramai / penuh sesak oleh pengunjung",
        "Tutup lebih awal setiap hari Jumat",
        "Menyediakan diskon khusus bagi pemesan awal",
        "Berada jauh dari pusat kota",
      ],
      correctIndex: 0,
      explanationId:
        "'混み合う' digunakan untuk menggambarkan tempat seperti restoran atau stasiun yang sedang ramai padat.",
    },
    {
      id: "ja-int-exam-7",
      skill: "structure",
      skillLabelId: "Tata Bahasa Sopan",
      subLabelId: "Permintaan Halus (~ていただけますか)",
      promptId:
        "Kalimat paling sopan untuk meminta rekan kerja memeriksa ulang data laporan adalah...",
      options: [
        "お忙しいところ恐縮ですが、このデータをご確認いただけますか。",
        "今すぐこれを見て、水を持ってきて。",
        "おはようございます、りんごを食べます。",
        "このデータは昨日テレビで見ました。",
      ],
      correctIndex: 0,
      explanationId:
        "Ungkapan 'お忙しいところ恐縮ですが' (maaf mengganggu di tengah kesibukan) + 'ご確認いただけますか' adalah standar sopan JLPT N3.",
    },
    {
      id: "ja-int-exam-8",
      skill: "comprehension",
      skillLabelId: "Pemahaman Dialog",
      subLabelId: "Konsultasi Jadwal",
      targetStimulus: "もし来週の火曜日がご都合悪ければ、水曜日に変更することも可能です。",
      romanization: "Moshi raishuu no kayoubi ga gotsugou warukereba, suiyoubi ni henkou suru koto mo kanou desu.",
      promptId:
        "Apa yang ditawarkan pembicara melalui kalimat tersebut?",
      options: [
        "Jadwal Selasa depan bisa dipindahkan ke Rabu jika lawan bicara berhalangan",
        "Pertemuan dibatalkan permanen tanpa jadwal pengganti",
        "Hari Rabu adalah batas akhir pendaftaran peserta baru",
        "Pertemuan wajib dilaksanakan dua kali dalam seminggu",
      ],
      correctIndex: 0,
      explanationId:
        "'ご都合が悪ければ' (jika jadwal kurang pas) + '変更することも可能です' (bisa juga diubah) merupakan ekspresi fleksibilitas jadwal yang sopan.",
    },
  ],
  en: [
    {
      id: "en-int-exam-1",
      skill: "structure",
      skillLabelId: "Grammar & Phrasal Verbs",
      subLabelId: "TOEFL Structure · Intermediate",
      promptId:
        "Choose the grammatically accurate sentence for a workplace update:",
      options: [
        "Had we received the client feedback earlier, we would have adjusted the timeline.",
        "If we would receive the client feedback yesterday, we adjust the timeline.",
        "Because receive client feedback, the timeline was adjusting itself.",
        "Although receiving feedback, but we did not make changes.",
      ],
      correctIndex: 0,
      explanationId:
        "Inverted third conditional ('Had we received..., we would have adjusted...') is a classic TOEFL Structure pattern.",
    },
    {
      id: "en-int-exam-2",
      skill: "vocab",
      skillLabelId: "Business & Campus Vocabulary",
      subLabelId: "Contextual Meaning",
      targetStimulus: "The committee decided to postpone the rollout until the technical glitches are resolved.",
      promptId:
        "In this sentence, 'postpone' is closest in meaning to...",
      options: [
        "Defer or reschedule to a later date",
        "Accelerate immediately ahead of schedule",
        "Eliminate permanently without replacement",
        "Outsource to an external contractor",
      ],
      correctIndex: 0,
      explanationId:
        "'Postpone' means to delay or reschedule an event to a later time ('defer').",
    },
    {
      id: "en-int-exam-3",
      skill: "comprehension",
      skillLabelId: "Short Passage Reading",
      subLabelId: "Campus Notice (2–3 Lines)",
      readingPassage:
        "Due to ongoing electrical maintenance in the Science Wing, all afternoon lab sessions on Thursday will relocate to Building C, Room 204.\nStudents should bring their lab notebooks, though safety goggles will be provided on site.\nNormal room assignments are expected to resume on Monday morning.",
      promptId:
        "What do students need to bring with them to the temporary Thursday lab location?",
      options: [
        "Their own lab notebooks, because goggles will already be provided",
        "Both personal safety goggles and portable lighting equipment",
        "A signed permission slip from the Building C facility manager",
        "Nothing, since Thursday afternoon labs have been canceled",
      ],
      correctIndex: 0,
      explanationId:
        "The passage explicitly states: 'Students should bring their lab notebooks, though safety goggles will be provided on site.'",
    },
    {
      id: "en-int-exam-4",
      skill: "structure",
      skillLabelId: "Conjunctions & Connectors",
      subLabelId: "Cause & Contrast",
      targetStimulus: "_____ the heavy rainfall, the outdoor exhibition drew a larger crowd than anticipated.",
      promptId:
        "Select the connector that correctly completes the contrast in the sentence:",
      options: [
        "Despite",
        "Although",
        "Because of",
        "Therefore",
      ],
      correctIndex: 0,
      explanationId:
        "'Despite' is followed by a noun phrase ('the heavy rainfall') to introduce contrast, whereas 'Although' requires a full clause.",
    },
    {
      id: "en-int-exam-5",
      skill: "comprehension",
      skillLabelId: "Short Passage Reading",
      subLabelId: "Workplace Email (2–3 Lines)",
      readingPassage:
        "Hi Maya, I reviewed the Q3 budget draft and noticed travel expenses rose by 18% compared to last quarter.\nBefore we send it to finance on Friday, could you break down which regional trips caused the increase?\nOnce that summary is added, we'll be ready to sign off.",
      promptId:
        "What must happen before the Q3 budget draft can be approved?",
      options: [
        "Maya needs to itemize which regional trips drove up travel spending",
        "Finance has to reduce total travel allowances by 18%",
        "The team must postpone the submission until next quarter",
        "Maya needs to book new regional flights for Friday",
      ],
      correctIndex: 0,
      explanationId:
        "The sender asks Maya to 'break down which regional trips caused the increase' prior to signing off on Friday.",
    },
    {
      id: "en-int-exam-6",
      skill: "vocab",
      skillLabelId: "Collocations & Phrasal Verbs",
      subLabelId: "Natural Intermediate Usage",
      targetStimulus: "It took a few weeks for the new interns to catch on to our workflow.",
      promptId:
        "What does the phrasal verb 'catch on to' mean here?",
      options: [
        "Understand and become comfortable with",
        "Complain publicly about",
        "Postpone until next month",
        "Replace with a different software tool",
      ],
      correctIndex: 0,
      explanationId:
        "'Catch on to' means to grasp or understand how something works after some practice.",
    },
    {
      id: "en-int-exam-7",
      skill: "structure",
      skillLabelId: "Grammar Precision",
      subLabelId: "Subject-Verb & Tense",
      targetStimulus: "Neither the project manager nor the lead engineers _____ satisfied with the initial prototype.",
      promptId:
        "Choose the correct verb form to complete the sentence:",
      options: [
        "were",
        "was",
        "is being",
        "has been",
      ],
      correctIndex: 0,
      explanationId:
        "With 'neither ... nor', the verb agrees with the closer subject ('the lead engineers' -> plural 'were').",
    },
    {
      id: "en-int-exam-8",
      skill: "comprehension",
      skillLabelId: "Pragmatic Dialogue",
      subLabelId: "Polite Disagreement",
      targetStimulus: "I see where you're coming from on cutting costs, yet rushing the QA phase could backfire later.",
      promptId:
        "What is the speaker's stance in this meeting?",
      options: [
        "They acknowledge the budget concern but warn against shortening quality testing",
        "They agree that quality testing should be skipped to save money",
        "They refuse to discuss costs until next year",
        "They confirm the product has already passed every QA test",
      ],
      correctIndex: 0,
      explanationId:
        "'I see where you're coming from' acknowledges the point politely, while 'could backfire' warns of negative consequences.",
    },
  ],
  zh: [
    {
      id: "zh-int-exam-1",
      skill: "structure",
      skillLabelId: "Tata Bahasa HSK 3–4",
      subLabelId: "Kalimat Penghubung (虽然…但是…)",
      targetStimulus: "虽然这份工作有点辛苦，但是能学到很多实用的经验。",
      romanization: "Suīrán zhè fèn gōngzuò yǒudiǎn xīnkǔ, dànshì néng xuédào hěn duō shíyòng de jīngyàn.",
      promptId:
        "Apa makna kalimat Mandarin di atas?",
      options: [
        "Meskipun pekerjaan ini agak melelahkan, namun bisa belajar banyak pengalaman praktis.",
        "Karena pekerjaan ini mudah, tidak ada pengalaman baru yang dipelajari.",
        "Saya sudah berhenti bekerja karena tugasnya terlalu berat.",
        "Setiap hari saya minum kopi di kantor baru.",
      ],
      correctIndex: 0,
      explanationId:
        "Struktur '虽然...但是...' (meskipun... tetapi...) dan kata '实用的经验' (pengalaman praktis) merupakan pola wajib HSK 3–4.",
    },
    {
      id: "zh-int-exam-2",
      skill: "vocab",
      skillLabelId: "Kosakata HSK 3–4",
      subLabelId: "Aktivitas & Rencana",
      targetStimulus: "由于天气原因，原定今天下午的户外活动取消了。",
      romanization: "Yóuyú tiānqì yuányīn, yuándìng jīntiān xiàwǔ de hùwài huódòng qǔxiāo le.",
      promptId:
        "Apa arti kata '取消' (qǔxiāo) dalam pengumuman tersebut?",
      options: [
        "Dibatalkan",
        "Diperpanjang",
        "Dipindahkan ke pagi hari",
        "Dirayakan bersama",
      ],
      correctIndex: 0,
      explanationId:
        "'取消' (qǔxiāo) berarti membatalkan, sedangkan '由于...原因' (disebabkan faktor...) adalah ungkapan khas HSK 4.",
    },
    {
      id: "zh-int-exam-3",
      skill: "comprehension",
      skillLabelId: "Bacaan Pendek",
      subLabelId: "Pesan Rekan Kerja (2–3 Baris)",
      readingPassage:
        "小王，明天上午九点的会议改到三楼的B会议室了，请记得把上个月的销售报告带上。\n如果路上堵车的话，提前在群里发个消息告诉大家一声。",
      romanization:
        "Xiǎo Wáng, míngtiān shàngwǔ jiǔ diǎn de huìyì gǎidào sān lóu de B huìyìshì le...",
      promptId:
        "Apa yang diminta untuk dibawa oleh Xiao Wang ke ruang rapat B besok pagi?",
      options: [
        "Laporan penjualan bulan lalu (上个月的销售报告)",
        "Daftar menu makan siang tim",
        "Kunci gedung lantai tiga",
        "Katalog produk tahun depan",
      ],
      correctIndex: 0,
      explanationId:
        "'请记得把上个月的销售报告带上' berarti harap ingat membawa laporan penjualan bulan lalu.",
    },
    {
      id: "zh-int-exam-4",
      skill: "structure",
      skillLabelId: "Tata Bahasa HSK 4",
      subLabelId: "Konstruksi '把' (bǎ)",
      targetStimulus: "离开办公室之前，请把电脑和空调都关掉。",
      romanization: "Líkāi bàngōngshì zhīqián, qǐng bǎ diànnǎo hé kōngtiáo dōu guāndiào.",
      promptId:
        "Apa instruksi kalimat tersebut?",
      options: [
        "Sebelum meninggalkan kantor, harap matikan komputer dan AC.",
        "Setelah sampai di kantor, nyalakan AC di seluruh ruangan.",
        "Jangan membawa komputer keluar dari ruang rapat.",
        "Pesan layanan perbaikan AC sebelum pulang.",
      ],
      correctIndex: 0,
      explanationId:
        "Pola '把 + objek + kata kerja + 掉' menekankan perlakuan tuntas terhadap objek (mematikan komputer dan AC).",
    },
    {
      id: "zh-int-exam-5",
      skill: "comprehension",
      skillLabelId: "Bacaan Pendek",
      subLabelId: "Kebiasaan Belajar (2–3 Baris)",
      readingPassage:
        "学习外语最重要的是每天坚持练习，哪怕每天只花十五分钟听录音或读短文。\n时间长了，你会发现自己的语感慢慢提高了。",
      promptId:
        "Menurut teks singkat di atas, hal terpenting dalam belajar bahasa asing adalah...",
      options: [
        "Berlatih konsisten setiap hari meski hanya 15 menit",
        "Menghafal kamus tebal sekaligus dalam satu malam",
        "Hanya belajar saat menjelang ujian resmi",
        "Menghindari membaca teks pendek agar tidak bingung",
      ],
      correctIndex: 0,
      explanationId:
        "'每天坚持练习' berarti berlatih secara konsisten setiap hari, sehingga '语感' (kepekaan bahasa) meningkat perlahan.",
    },
    {
      id: "zh-int-exam-6",
      skill: "vocab",
      skillLabelId: "Kosakata HSK 4",
      subLabelId: "Ketepatan Makna",
      targetStimulus: "我对这个城市的交通越来越熟悉了。",
      romanization: "Wǒ duì zhège chéngshì de jiāotōng yuèláiyuè shúxī le.",
      promptId:
        "Arti frasa '越来越熟悉' pada kalimat ini adalah...",
      options: [
        "Semakin lama semakin akrab / hafal",
        "Semakin sulit dipahami",
        "Sama sekali belum pernah mencoba",
        "Terlalu jauh untuk ditempuh",
      ],
      correctIndex: 0,
      explanationId:
        "Pola '越来越 + kata sifat' menyatakan perubahan bertahap ('semakin...') dan '熟悉' berarti akrab/terbiasa.",
    },
    {
      id: "zh-int-exam-7",
      skill: "structure",
      skillLabelId: "Struktur Praktis",
      subLabelId: "Urutan Kejadian",
      targetStimulus: "我一到机场就给你打电话。",
      romanization: "Wǒ yī dào jīchǎng jiù gěi nǐ dǎ diànhuà.",
      promptId:
        "Apa fungsi pola '一…就…' pada kalimat tersebut?",
      options: [
        "Menyatakan dua aksi berurutan seketika ('begitu tiba, langsung menelepon')",
        "Menyatakan penolakan secara tidak langsung",
        "Membandingkan harga dua tiket pesawat",
        "Menanyakan jalan menuju bandara internasional",
      ],
      correctIndex: 0,
      explanationId:
        "Pola '一 A 就 B' berarti 'begitu melakukan A, langsung terjadi B'.",
    },
    {
      id: "zh-int-exam-8",
      skill: "comprehension",
      skillLabelId: "Pemahaman Dialog",
      subLabelId: "Diskusi Pilihan Restoran",
      targetStimulus: "那家餐厅虽然味道不错，但是离地铁站太远了，我们换一家吧。",
      promptId:
        "Mengapa pembicara mengusulkan untuk mengganti restoran?",
      options: [
        "Meskipun rasanya enak, lokasinya terlalu jauh dari stasiun kereta bawah tanah",
        "Karena makanannya terlalu pedas dan harganya mahal",
        "Karena restoran tersebut tutup setiap akhir pekan",
        "Karena mereka sudah makan di tempat itu kemarin",
      ],
      correctIndex: 0,
      explanationId:
        "'离地铁站太远了' (terlalu jauh dari stasiun subway) menjadi alasan utama untuk mengganti pilihan ('换一家吧').",
    },
  ],
};

export const CURATED_ADVANCED_EXAM_BANK: Record<
  string,
  CuratedExamTierQuestion[]
> = {
  ko: [
    {
      id: "ko-adv-exam-1",
      skill: "structure",
      skillLabelId: "Tata Bahasa TOPIK II (5–6)",
      subLabelId: "Pola Analitis (~ㄴ/은 셈이다)",
      targetStimulus: "기본적인 준비가 모두 끝났으니 이제 절반은 성공한 셈입니다.",
      romanization: "Gibonjeogin junbiga modu kkeutnasseuni ije jeolbaneun seonggonghan semimnida.",
      promptId:
        "Apa nuansa tata bahasa '-ㄴ/은 셈이다' dalam kalimat tingkat lanjut di atas?",
      options: [
        "Bisa dianggap / hampir sama saja dengan (sudah setengah berhasil)",
        "Merupakan larangan mutlak dari pihak penyelenggara",
        "Menyatakan penyesalan karena tidak memulai lebih awal",
        "Menunjukkan kejadian fiktif yang tidak pernah terjadi",
      ],
      correctIndex: 0,
      explanationId:
        "Pola TOPIK II tingkat tinggi '-ㄴ/은 셈이다' dipakai untuk menyimpulkan bahwa suatu kondisi secara praktis sudah setara dengan hasil tertentu.",
    },
    {
      id: "ko-adv-exam-2",
      skill: "vocab",
      skillLabelId: "Idiom & Peribahasa Korea",
      subLabelId: "성어 / Ungkapan Idiomatik",
      targetStimulus: "자전거로 출퇴근을 하면 교통비도 아끼고 건강도 챙길 수 있어 일석이조입니다.",
      romanization: "Jajeongeoro chultoegeuneul hamyeon gyotongbido akkigo geongangdo chaenggil su isseo ilseogijoimnida.",
      promptId:
        "Makna ungkapan '일석이조' (ilseogijo) pada kalimat berita/opini tersebut adalah...",
      options: [
        "Sekali mendayung, dua tiga pulau terlampaui (satu tindakan memberi dua keuntungan)",
        "Menunda pekerjaan sampai mendekati tenggat waktu",
        "Menghadapi kesulitan ganda tanpa jalan keluar",
        "Mengulang kesalahan yang sama di tempat kerja",
      ],
      correctIndex: 0,
      explanationId:
        "'일석이조' (一石二鳥) berarti melempar satu batu mengenai dua burung — menghemat ongkos sekaligus menjaga kesehatan.",
    },
    {
      id: "ko-adv-exam-3",
      skill: "comprehension",
      skillLabelId: "Analisis Bacaan Panjang",
      subLabelId: "Artikel Opini & Tren Kerja (4–6 Baris)",
      readingPassage:
        "최근 많은 기업들이 업무 효율성을 높이기 위해 유연근무제를 도입하고 있다.\n초기에는 출퇴근 시간이 달라 팀 내 소통이 어려워질 것이라는 우려도 적지 않았다.\n그러나 실제 도입 이후 직원들의 직무 만족도가 상승하고 불필요한 회의가 줄어드는 긍정적인 변화가 나타났다.\n전문가들은 제도의 성공 여부가 단순한 시간 조정이 아니라 명확한 성과 평가 기준에 달려 있다고 분석한다.",
      promptId:
        "Berdasarkan teks analisis di atas, apa faktor kunci yang menentukan keberhasilan sistem kerja fleksibel menurut para ahli?",
      options: [
        "Standar evaluasi kinerja yang jelas, bukan sekadar pengaturan jam masuk-pulang",
        "Penambahan jumlah rapat harian agar koordinasi tetap terjaga",
        "Penghapusan seluruh komunikasi tertulis antar divisi",
        "Penurunan beban kerja secara menyeluruh tanpa target hasil",
      ],
      correctIndex: 0,
      explanationId:
        "Kalimat terakhir menegaskan: '단순한 시간 조정이 아니라 명확한 성과 평가 기준에 달려 있다' (bergantung pada kriteria evaluasi kinerja yang jelas).",
    },
    {
      id: "ko-adv-exam-4",
      skill: "comprehension",
      skillLabelId: "Analisis Bacaan Panjang",
      subLabelId: "Berita Ekonomi & Lingkungan (4–6 Baris)",
      readingPassage:
        "도심 내 플라스틱 폐기물 문제를 해결하기 위해 일부 지자체에서는 다회용기 대여 시범 사업을 확대하고 있다.\n소비자가 보증금을 내고 다회용기를 사용한 뒤 지정된 반납기에 넣으면 보증금을 돌려받는 방식이다.\n시행 초기에는 반납 절차가 번거롭다는 지적이 있었으나, 반납기 설치 장소가 늘어나면서 참여율이 꾸준히 오르고 있다.\n관계자들은 일회용품 사용을 근본적으로 줄이려면 시민들의 자발적 참여와 더불어 편리한 인프라 구축이 필수적이라고 강조한다.",
      promptId:
        "Apa tujuan utama penambahan lokasi mesin pengembalian wadah guna ulang (반납기) dalam bacaan berita tersebut?",
      options: [
        "Mengatasi keluhan kerumitan pengembalian sehingga tingkat partisipasi warga meningkat",
        "Menaikkan tarif denda bagi konsumen yang membuang sampah organik",
        "Menggantikan seluruh restoran kota dengan layanan pesan antar otomatis",
        "Menghapus sistem uang jaminan agar wadah boleh disimpan selamanya",
      ],
      correctIndex: 0,
      explanationId:
        "Paragraf menjelaskan bahwa awalnya pengembalian dianggap merepotkan ('번거롭다는 지적'), namun setelah mesin pengembalian diperbanyak, partisipasi terus naik.",
    },
    {
      id: "ko-adv-exam-5",
      skill: "structure",
      skillLabelId: "Tata Bahasa Sastra & Akademis",
      subLabelId: "Keniscayaan (~기 마련이다)",
      targetStimulus: "아무리 치밀하게 계획을 세워도 예상치 못한 변수는 생기기 마련입니다.",
      romanization: "Amuri chimilhage gyehoegeul sewodo yesangchi mothan byeonsuneun saenggigi maryeonimnida.",
      promptId:
        "Makna pola '-기 마련이다' dalam konteks argumen tersebut adalah...",
      options: [
        "Sudah sewajarnya / pasti cenderung terjadi (variabel tak terduga pasti muncul)",
        "Berpura-pura seolah rencana sudah berjalan sempurna",
        "Menolak semua perubahan sejak tahap perencanaan",
        "Baru saja disadari setelah proyek berakhir",
      ],
      correctIndex: 0,
      explanationId:
        "'-기 마련이다' adalah struktur TOPIK II level 5–6 untuk menyatakan kebenaran umum atau kecenderungan alami suatu hal.",
    },
    {
      id: "ko-adv-exam-6",
      skill: "vocab",
      skillLabelId: "Kosakata Akademis & Berita",
      subLabelId: "Nuansa Kata Kerja Lanjut",
      targetStimulus: "양측은 오랜 협상 끝에 상호 신뢰를 바탕으로 한 합의안을 도출했다.",
      romanization: "Yangcheugeun oraen hyeopsang kkeute sangho silloereul batang-euro han habuianeul dochulhaetda.",
      promptId:
        "Apa arti frasa '합의안을 도출하다' dalam laporan berita tersebut?",
      options: [
        "Merumuskan / menghasilkan rancangan kesepakatan bersama",
        "Membatalkan perundingan secara sepihak",
        "Menunda konferensi pers tanpa batas waktu",
        "Mengajukan keberatan hukum ke pengadilan",
      ],
      correctIndex: 0,
      explanationId:
        "'도출하다' (menarik kesimpulan / menghasilkan solusi atau kesepakatan) adalah verba formal-akademis khas berita Korea dan TOPIK II.",
    },
    {
      id: "ko-adv-exam-7",
      skill: "structure",
      skillLabelId: "Tata Bahasa Pengandaian",
      subLabelId: "Konjungsi Formal (~았더라면 / ~을 뿐더러)",
      targetStimulus: "이번 연구는 이론적 토대를 다졌을 뿐만 아니라 실질적인 정책 대안까지 제시했다는 점에서 의의가 크다.",
      promptId:
        "Kalimat di atas menilai bahwa penelitian tersebut memiliki nilai penting karena...",
      options: [
        "Tidak hanya memperkuat landasan teori, tetapi juga menawarkan alternatif kebijakan nyata",
        "Hanya membahas teori klasik tanpa relevansi praktik sama sekali",
        "Mengkritik seluruh kebijakan sebelumnya tanpa memberi solusi baru",
        "Mengulang survei lama dengan sampel yang lebih kecil",
      ],
      correctIndex: 0,
      explanationId:
        "Pola '-을 뿐만 아니라 ...까지' menekankan pencapaian ganda (teori sekaligus solusi kebijakan praktis).",
    },
    {
      id: "ko-adv-exam-8",
      skill: "comprehension",
      skillLabelId: "Evaluasi Register Formal",
      subLabelId: "Negosiasi & Kritik Halus",
      targetStimulus: "제안하신 방안의 취지에는 깊이 공감하나, 현 단계에서 즉각 적용하기에는 예산상의 제약이 따릅니다.",
      promptId:
        "Apa inti sikap pembicara dalam rapat eksekutif tersebut?",
      options: [
        "Mendukung maksud usulan, tetapi menilai penerapan segera masih terbentur kendala anggaran",
        "Menolak gagasan karena tidak memahami tujuan utamanya",
        "Menyetujui pencairan dana tambahan mulai besok pagi",
        "Meminta tim menghentikan seluruh proyek berjalan",
      ],
      correctIndex: 0,
      explanationId:
        "'취지에는 공감하나 ... 제약이 따릅니다' memadukan empati formal dan penolakan halus berbasis kendala anggaran.",
    },
  ],
  ja: [
    {
      id: "ja-adv-exam-1",
      skill: "structure",
      skillLabelId: "Tata Bahasa JLPT N2–N1",
      subLabelId: "Pola Analitis (~を踏まえて / ~にほかならない)",
      targetStimulus: "今回の調査結果を踏まえて、来期の事業方針を抜本的に見直す必要がある。",
      romanization: "Konkai no chousa kekka o fumaete, raiki no jigyou houshin o bapponteki ni minaosu hitsuyou ga aru.",
      promptId:
        "Apa arti frasa tingkat lanjut '〜を踏まえて' dan '抜本的に見直す' pada kalimat bisnis tersebut?",
      options: [
        "Berdasarkan hasil survei ini, kebijakan periode depan perlu ditinjau ulang secara mendasar",
        "Tanpa melihat data survei, kebijakan lama tetap diteruskan tanpa perubahan",
        "Hasil survei membuktikan tidak ada bagian yang perlu diperbaiki",
        "Jadwal rapat ditunda sampai survei tahunan berikutnya selesai",
      ],
      correctIndex: 0,
      explanationId:
        "'〜を踏まえて' (berpijak/mempertimbangkan) dan '抜本的' (mendasar/radikal) merupakan kosakata dan tata bahasa kunci JLPT N2–N1.",
    },
    {
      id: "ja-adv-exam-2",
      skill: "vocab",
      skillLabelId: "Idiom & Yojijukugo",
      subLabelId: "Ungkapan Idiomatik N1",
      targetStimulus: "地域住民と行政が協力することで、観光振興と環境保全の両立、まさに一石二鳥の効果が期待できる。",
      promptId:
        "Apa makna idiom '一石二鳥' (isseki nichou) dalam konteks kalimat tersebut?",
      options: [
        "Satu langkah menghasilkan dua manfaat sekaligus (pariwisata maju & lingkungan terjaga)",
        "Konflik kepentingan yang membuat kedua pihak merugi",
        "Keputusan tergesa-gesa yang mengorbankan kualitas jangka panjang",
        "Rencana cadangan apabila program utama gagal berjalan",
      ],
      correctIndex: 0,
      explanationId:
        "'一石二鳥' berarti melempar satu batu mendapat dua burung — satu kebijakan mencapai dua target positif sekaligus.",
    },
    {
      id: "ja-adv-exam-3",
      skill: "comprehension",
      skillLabelId: "Bacaan Panjang N2–N1",
      subLabelId: "Esai Sosial & Teknologi (4–6 Baris)",
      readingPassage:
        "デジタル化の進展に伴い、多くの手続きがオンラインで完結するようになったことは紛れもない事実である。\nその一方で、高齢層やデジタル機器の操作に不慣れな人々にとっては、従来の対面窓口が縮小されることで生活上の不便が増すという側面も見逃せない。\n利便性の追求が特定の世代を社会から孤立させる結果になっては本末転倒である。\n真に包摂的な社会を目指すのであれば、オンライン化を進めつつも、誰もが安心して相談できる代替手段を残すバランス感覚が求められる。",
      promptId:
        "Apa kritik sekaligus saran utama penulis dalam bacaan esai di atas?",
      options: [
        "Digitalisasi tidak boleh mengucilkan lansia; layanan alternatif yang mudah diakses tetap harus dipertahankan",
        "Seluruh layanan daring sebaiknya dihentikan agar kembali ke sistem kertas sepenuhnya",
        "Generasi muda seharusnya dilarang menggunakan layanan administrasi online",
        "Kenyamanan teknologi hanya penting bagi perusahaan besar di kota metropolitan",
      ],
      correctIndex: 0,
      explanationId:
        "Penulis memakai idiom '本末転倒' (terbalik antara tujuan dan cara) untuk menekankan pentingnya menjaga akses alternatif di tengah digitalisasi.",
    },
    {
      id: "ja-adv-exam-4",
      skill: "comprehension",
      skillLabelId: "Bacaan Panjang N1",
      subLabelId: "Artikel Ekonomi & Inovasi (4–6 Baris)",
      readingPassage:
        "近年、食品ロス削減に向けた企業の取り組みが新たな市場価値を生み出しつつある。\nかつては規格外として廃棄されていた農産物を加工し、高付加価値商品として再生する動きが広がっているのだ。\nこうした取り組みは単なる環境保護にとどまらず、生産者の安定収入やブランドイメージの向上にも直結している。\n課題は流通コストの最適化であるが、消費者意識の高まりが追い風となり、今後さらなる普及が見込まれている。",
      promptId:
        "Apa dampak positif pengolahan hasil tani non-standar (規格外農産物) menurut teks berita di atas?",
      options: [
        "Tidak hanya mengurangi sampah pangan, tetapi juga menstabilkan pendapatan petani dan citra merek",
        "Menurunkan kesadaran konsumen terhadap isu keberlanjutan lingkungan",
        "Membuat biaya distribusi hilang sepenuhnya tanpa kendala logistik",
        "Mengurangi jumlah produk bernilai tambah di pasar modern",
      ],
      correctIndex: 0,
      explanationId:
        "'単なる環境保護にとどまらず' (tidak berhenti pada pelestarian lingkungan) menghubungkan inovasi dengan pendapatan stabil petani dan citra merek.",
    },
    {
      id: "ja-adv-exam-5",
      skill: "structure",
      skillLabelId: "Tata Bahasa Klasik & Formal",
      subLabelId: "Pola Penegasan (~ざるを得ない)",
      targetStimulus: "原材料費の高騰が続く現状では、製品の価格改定に踏み切らざるを得ない。",
      romanization: "Genzairyouhi no koutou ga tsuzuku genjou de wa, seihin no kakaku kaitei ni fumikirazaru o enai.",
      promptId:
        "Apa arti pola JLPT N2–N1 '〜ざるを得ない' (fumikirazaru o enai)?",
      options: [
        "Mau tidak mau terpaksa harus mengambil langkah (penyesuaian harga)",
        "Dengan sengaja menolak perubahan harga demi promosi",
        "Berharap harga bahan baku turun tanpa perlu bertindak",
        "Sudah berhasil membatalkan kenaikan harga produk",
      ],
      correctIndex: 0,
      explanationId:
        "'V-ざるを得ない' berarti tidak punya pilihan selain melakukan tindakan tersebut meski berat.",
    },
    {
      id: "ja-adv-exam-6",
      skill: "vocab",
      skillLabelId: "Kosakata Akademis N1",
      subLabelId: "Kata Sifat & Abstrak",
      targetStimulus: "新しい都市開発計画に対しては、住民の間でも賛否両論が渦巻いている。",
      promptId:
        "Apa arti ungkapan '賛否両論' (sanpi ryouron) dalam kalimat berita tersebut?",
      options: [
        "Pendapat pro dan kontra yang sama-sama kuat di tengah masyarakat",
        "Persetujuan bulat tanpa satu pun kritik",
        "Keputusan resmi pemerintah pusat yang tidak bisa diganggu gugat",
        "Laporan keuangan proyek yang belum diaudit",
      ],
      correctIndex: 0,
      explanationId:
        "'賛否両論' adalah gabungan kanji 賛 (setuju) + 否 (menolak) + 両論 (dua kubu argumen), sangat sering muncul di bacaan N2–N1.",
    },
    {
      id: "ja-adv-exam-7",
      skill: "structure",
      skillLabelId: "Tata Bahasa N1",
      subLabelId: "Batas Eksklusif (~にほかならない)",
      targetStimulus: "チームがここまで成長できたのは、地道な努力を積み重ねてきた結果にほかならない。",
      promptId:
        "Fungsi penutup '〜にほかならない' adalah untuk...",
      options: [
        "Menegaskan bahwa hal tersebut semata-mata / tidak lain disebabkan oleh usaha tekun",
        "Menyangkal peran kerja keras dalam keberhasilan tim",
        "Menyebutkan faktor kebetulan yang sulit dijelaskan",
        "Mengusulkan pergantian anggota tim sebelum kompetisi",
      ],
      correctIndex: 0,
      explanationId:
        "'〜にほかならない' bermakna penegasan mutlak: 'tidak lain dan tidak bukan adalah...'.",
    },
    {
      id: "ja-adv-exam-8",
      skill: "comprehension",
      skillLabelId: "Pragmatik Eksekutif",
      subLabelId: "Keigo & Sanggahan Halus",
      targetStimulus: "ご提案の趣旨は十分に理解いたしましたが、採算性の観点から再検討をお願いしたい所存です。",
      promptId:
        "Apa maksud halus yang disampaikan pembicara pada rapat tersebut?",
      options: [
        "Memahami tujuan proposal, namun meminta peninjauan ulang dari sisi kelayakan finansial/profitabilitas",
        "Langsung menyetujui anggaran penuh tanpa evaluasi lanjutan",
        "Menyatakan bahwa proposal salah sasaran dan tidak relevan",
        "Mengundurkan diri dari tanggung jawab proyek bersama",
      ],
      correctIndex: 0,
      explanationId:
        "'採算性の観点から再検討' berarti meninjau ulang dari sudut pandang kelayakan ekonomi/profitabilitas secara sangat formal ('所存です').",
    },
  ],
  en: [
    {
      id: "en-adv-exam-1",
      skill: "structure",
      skillLabelId: "TOEFL / IELTS Advanced Grammar",
      subLabelId: "Negative Inversion & Subjunctive",
      promptId:
        "Select the sentence that demonstrates accurate advanced academic syntax:",
      options: [
        "Not only did the longitudinal study challenge prior assumptions, but it also reshaped clinical guidelines.",
        "Not only the longitudinal study challenged prior assumptions, it reshaped clinical guidelines too.",
        "Hardly the experiment had begun than the equipment malfunctioned.",
        "It is imperative that the committee reviews and submits their findings yesterday.",
      ],
      correctIndex: 0,
      explanationId:
        "When 'Not only' opens a sentence, subject-auxiliary inversion ('did the longitudinal study challenge') is mandatory in formal academic English.",
    },
    {
      id: "en-adv-exam-2",
      skill: "vocab",
      skillLabelId: "Academic & Idiomatic Lexis",
      subLabelId: "TOEFL / C1 Precision",
      targetStimulus: "While the CEO's remarks appeared conciliatory, analysts detected an underlying reluctance to concede market share.",
      promptId:
        "What does the word 'conciliatory' convey in this context?",
      options: [
        "Intended to placate or reduce hostility",
        "Deliberately provocative and confrontational",
        "Statistically unverified by empirical data",
        "Financially unsustainable over two quarters",
      ],
      correctIndex: 0,
      explanationId:
        "'Conciliatory' describes tone or remarks aimed at soothing tension and building goodwill, even when underlying reluctance persists.",
    },
    {
      id: "en-adv-exam-3",
      skill: "comprehension",
      skillLabelId: "Academic Reading Passage",
      subLabelId: "Urban Ecology & Policy (4–6 Lines)",
      readingPassage:
        "Urban heat-island mitigation strategies frequently prioritize reflective roofing materials and expanded tree canopies.\nYet longitudinal thermal mapping reveals that poorly coordinated tree planting—particularly species ill-suited to compacted roadside soils—often yields high mortality rates within five years.\nConsequently, municipal planners are shifting away from raw sapling quotas toward soil-volume engineering and drought-resilient native cultivars.\nAs one urban forester observed, longevity rather than headline planting numbers ultimately governs cooling efficacy.",
      promptId:
        "According to the passage, why are municipal planners reconsidering raw tree-planting quotas?",
      options: [
        "High five-year mortality among mismatched roadside trees reduces actual long-term cooling impact",
        "Reflective roofs completely eliminate the need for urban vegetation",
        "Native cultivars grow slower and therefore fail thermal mapping tests",
        "Roadside soils are naturally too moist for drought-resilient species",
      ],
      correctIndex: 0,
      explanationId:
        "The passage argues that poorly matched trees suffer high mortality, so cooling efficacy depends on 'longevity rather than headline planting numbers.'",
    },
    {
      id: "en-adv-exam-4",
      skill: "comprehension",
      skillLabelId: "Analytical Reading Passage",
      subLabelId: "Cognitive Science (4–6 Lines)",
      readingPassage:
        "In studies of bilingual lexical retrieval, researchers long assumed that activating one language temporarily suppresses the competing lexicon entirely.\nMore recent neuroimaging evidence paints a subtler portrait: both linguistic systems remain co-active, requiring domain-general executive control to select the contextually appropriate word.\nRather than creating cognitive drag, this constant negotiation appears to sharpen attentional switching across non-linguistic tasks as well.\nNevertheless, researchers caution against overgeneralizing the advantage, noting that socioeconomic and educational variables heavily mediate outcomes.",
      promptId:
        "What balanced nuance do researchers emphasize at the conclusion of the passage?",
      options: [
        "Executive-control benefits exist, though researchers warn they are shaped by socioeconomic and educational factors",
        "Bilingual speakers turn off one language completely before speaking the other",
        "Neuroimaging disproves any link between language selection and attention control",
        "Non-linguistic tasks always suffer delays in bilingual populations",
      ],
      correctIndex: 0,
      explanationId:
        "The final sentence explicitly warns against overgeneralizing because 'socioeconomic and educational variables heavily mediate outcomes.'",
    },
    {
      id: "en-adv-exam-5",
      skill: "vocab",
      skillLabelId: "Idioms & Subtle Rhetoric",
      subLabelId: "C1/C2 Discourse",
      targetStimulus: "Pushing ahead with the merger without auditing their debt would be a recipe for disaster, no matter how rosy the projections look.",
      promptId:
        "What does the idiomatic phrase 'no matter how rosy the projections look' imply?",
      options: [
        "Even though financial forecasts appear highly optimistic, ignoring hidden liabilities remains dangerous",
        "The audit has already confirmed that the company carries zero debt",
        "Color-coded charts are preferred during merger presentations",
        "Optimistic forecasts guarantee the merger will succeed effortlessly",
      ],
      correctIndex: 0,
      explanationId:
        "'Rosy projections' refers to overly optimistic forecasts that should not obscure fundamental risk.",
    },
    {
      id: "en-adv-exam-6",
      skill: "structure",
      skillLabelId: "Advanced Clause Logic",
      subLabelId: "Participle & Concession",
      targetStimulus: "Be that as it may, the board cannot ratify the amendment _____ a quorum is formally verified.",
      promptId:
        "Choose the precise formal conjunction to complete the sentence:",
      options: [
        "unless",
        "despite",
        "moreover",
        "inasmuch",
      ],
      correctIndex: 0,
      explanationId:
        "'Cannot ratify ... unless a quorum is formally verified' expresses the mandatory legal precondition cleanly.",
    },
    {
      id: "en-adv-exam-7",
      skill: "vocab",
      skillLabelId: "Academic Precision",
      subLabelId: "Nuance Distinction",
      targetStimulus: "The archival letters corroborate what historians had only tentatively inferred from municipal tax rolls.",
      promptId:
        "Which verb best replaces 'corroborate' without changing the meaning?",
      options: [
        "Substantiate",
        "Contradict",
        "Obscure",
        "Fabricate",
      ],
      correctIndex: 0,
      explanationId:
        "'Corroborate' means to confirm or give independent support to a claim or finding ('substantiate').",
    },
    {
      id: "en-adv-exam-8",
      skill: "comprehension",
      skillLabelId: "Pragmatic Inference",
      subLabelId: "Diplomatic Rhetoric",
      targetStimulus: "While the committee applauds the ambition of the blueprint, its fiscal assumptions hinge on revenue growth we have yet to observe in comparable districts.",
      promptId:
        "What is the committee's implied judgment?",
      options: [
        "They consider the budget projections overly optimistic and unsubstantiated by real-world benchmarks",
        "They have already approved funding for every district mentioned",
        "They believe ambition is unnecessary in public planning",
        "They plan to copy the revenue model immediately without review",
      ],
      correctIndex: 0,
      explanationId:
        "Praising 'ambition' followed by 'assumptions hinge on growth we have yet to observe' is a polite diplomatic critique of unrealistic financial assumptions.",
    },
  ],
  zh: [
    {
      id: "zh-adv-exam-1",
      skill: "vocab",
      skillLabelId: "Idiom & Chengyu (HSK 5–6)",
      subLabelId: "成语 / Ungkapan Klasik",
      targetStimulus: "改革措施推行之后，不仅降低了运营成本，还提升了客户满意度，可谓一举两得。",
      romanization: "Gǎigé cuòshī tuīxíng zhīhòu, bùjǐn jiàngdī le yùnyíng chéngběn, hái tíshēng le kèhù mǎnyìdù, kěwèi yījǔ-liǎngdé.",
      promptId:
        "Makna chengyu '一举两得' (yījǔ-liǎngdé) dalam kalimat analisis bisnis tersebut adalah...",
      options: [
        "Sekali langkah meraih dua keuntungan sekaligus",
        "Mencoba dua kali namun tetap gagal total",
        "Mengutamakan kecepatan dengan mengorbankan kualitas",
        "Membagi dua anggaran proyek secara merata",
      ],
      correctIndex: 0,
      explanationId:
        "'一举两得' (HSK 5–6) berarti satu tindakan membuahkan dua manfaat sekaligus.",
    },
    {
      id: "zh-adv-exam-2",
      skill: "comprehension",
      skillLabelId: "Bacaan Panjang HSK 5–6",
      subLabelId: "Analisis Kebijakan Kota (4–6 Baris)",
      readingPassage:
        "随着城市人口持续增长，如何平衡经济发展与生态保护已成为各地政府面临的重要课题。\n近年来，不少城市开始尝试打造“海绵城市”，通过透水路面和湿地公园来吸收并储存雨水。\n这种做法不仅能有效缓解暴雨带来的内涝问题，还能将收集到的水资源循环用于城市绿化。\n专家指出，真正可持续的城市规划必须兼顾长远生态效益与居民的日常便利。",
      promptId:
        "Berdasarkan teks di atas, apa fungsi ganda konsep 'Sponge City' (海绵城市)?",
      options: [
        "Mengurangi banjir saat hujan deras sekaligus mendaur ulang air hujan untuk penghijauan kota",
        "Mengganti seluruh taman kota dengan jalan tol bertingkat",
        "Membatasi pertumbuhan penduduk dengan melarang pembangunan baru",
        "Mengalihkan seluruh pasokan air minum ke wilayah pedesaan",
      ],
      correctIndex: 0,
      explanationId:
        "Kalimat ketiga menyebutkan dua manfaat: mengurangi genangan ('缓解内涝') dan mendaur ulang air untuk penghijauan ('循环用于城市绿化').",
    },
    {
      id: "zh-adv-exam-3",
      skill: "structure",
      skillLabelId: "Tata Bahasa Lanjut HSK 6",
      subLabelId: "Konjungsi Formal (与其…不如…)",
      targetStimulus: "与其被动等待机会降临，不如主动提升自身核心竞争力。",
      promptId:
        "Apa maksud struktur retoris '与其 A，不如 B' pada kalimat tersebut?",
      options: [
        "Daripada pasif menunggu kesempatan, lebih baik proaktif meningkatkan daya saing inti",
        "Sambil menunggu kesempatan, tidak perlu menambah keahlian apa pun",
        "Kesempatan hanya datang kepada orang yang menghindari persaingan",
        "Baik cara A maupun cara B sama-sama tidak efektif",
      ],
      correctIndex: 0,
      explanationId:
        "'与其 A，不如 B' (daripada A, lebih baik B) adalah pola argumentatif tingkat lanjut HSK 5–6.",
    },
    {
      id: "zh-adv-exam-4",
      skill: "comprehension",
      skillLabelId: "Bacaan Panjang HSK 5–6",
      subLabelId: "Artikel Psikologi & Produktivitas (4–6 Baris)",
      readingPassage:
        "在信息爆炸的时代，人们每天都要面对大量碎片化资讯的干扰。\n表面上看，同时处理多项任务似乎能节省时间，但多项研究表明，频繁切换注意力反而会显著降低思考深度。\n若想在复杂工作中保持高效，关键在于划定专注时段，减少非必要的即时提醒。\n只有学会给大脑留白，创意与判断力才能真正发挥作用。",
      promptId:
        "Mengapa riset dalam bacaan mengkritik kebiasaan mengerjakan banyak tugas sekaligus (multitasking)?",
      options: [
        "Karena sering berpindah fokus justru menurunkan kedalaman berpikir secara signifikan",
        "Karena informasi digital sekarang jumlahnya terlalu sedikit",
        "Karena notifikasi instan terbukti meningkatkan daya ingat jangka panjang",
        "Karena kreativitas hanya muncul saat seseorang berada di bawah tekanan konstan",
      ],
      correctIndex: 0,
      explanationId:
        "'频繁切换注意力反而会显著降低思考深度' menegaskan bahwa sering beralih fokus justru memperburuk kedalaman analisis.",
    },
  ],
};
