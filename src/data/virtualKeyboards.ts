export interface VirtualKeyboardTab {
  id: string;
  label: string;
  keys: string[];
}

export interface VirtualKeyboardConfig {
  languageCode: string;
  scriptLabel: string;
  helperText: string;
  dir: "ltr" | "rtl";
  isHangulComposer?: boolean;
  tabs: VirtualKeyboardTab[];
}

const PLAIN_LATIN_LANGUAGES = new Set(["en", "id", "ms", "tl", "sw"]);

const KEYBOARD_CONFIGS: Record<string, Omit<VirtualKeyboardConfig, "languageCode">> = {
  // Diacritic / Special-Character Latin Languages
  es: {
    scriptLabel: "Aksen Spanyol",
    helperText: "Tap huruf aksen & tanda baca Spanyol (á, ñ, ¿, ¡).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["Á", "É", "Í", "Ó", "Ú", "Ü", "Ñ", "«", "»"],
      },
    ],
  },
  fr: {
    scriptLabel: "Aksen Prancis",
    helperText: "Tap aksen & ligatur Prancis (é, è, ç, œ).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["à", "â", "æ", "ç", "é", "è", "ê", "ë", "î", "ï", "ô", "œ", "ù", "û", "ü", "ÿ"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["À", "Â", "Æ", "Ç", "É", "È", "Ê", "Ë", "Î", "Ï", "Ô", "Œ", "Ù", "Û", "Ü", "«", "»"],
      },
    ],
  },
  de: {
    scriptLabel: "Umlaut & Eszett",
    helperText: "Tap karakter Jerman (ä, ö, ü, ß).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Karakter Jerman",
        keys: ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü", "„", "“", "€"],
      },
    ],
  },
  it: {
    scriptLabel: "Aksen Italia",
    helperText: "Tap vokal beraksen Italia (à, è, é, ò, ù).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["à", "è", "é", "ì", "í", "î", "ò", "ó", "ù", "ú"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["À", "È", "É", "Ì", "Ò", "Ó", "Ù", "«", "»"],
      },
    ],
  },
  pt: {
    scriptLabel: "Aksen Portugis",
    helperText: "Tap aksen Portugis (ã, õ, ç, á, ê).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["á", "à", "â", "ã", "ç", "é", "ê", "í", "ó", "ô", "õ", "ú"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["Á", "À", "Â", "Ã", "Ç", "É", "Ê", "Í", "Ó", "Ô", "Õ", "Ú"],
      },
    ],
  },
  nl: {
    scriptLabel: "Aksen Belanda",
    helperText: "Tap aksen & huruf khusus Belanda (é, ë, ï, ĳ).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Karakter Belanda",
        keys: ["é", "è", "ë", "ï", "ó", "ö", "ü", "ĳ", "Ĳ", "€"],
      },
    ],
  },
  vi: {
    scriptLabel: "Vokal & Nada Vietnam",
    helperText: "Tap huruf bertanda nada bahasa Vietnam.",
    dir: "ltr",
    tabs: [
      {
        id: "base",
        label: "Dasar + A/E",
        keys: [
          "ă", "â", "đ", "ê", "ô", "ơ", "ư",
          "á", "à", "ả", "ã", "ạ",
          "ắ", "ằ", "ẳ", "ẵ", "ặ",
          "ấ", "ầ", "ẩ", "ẫ", "ậ",
          "é", "è", "ẻ", "ẽ", "ẹ",
          "ế", "ề", "ể", "ễ", "ệ",
        ],
      },
      {
        id: "iouy",
        label: "I / O / U / Y",
        keys: [
          "í", "ì", "ỉ", "ĩ", "ị",
          "ó", "ò", "ỏ", "õ", "ọ",
          "ố", "ồ", "ổ", "ỗ", "ộ",
          "ớ", "ờ", "ở", "ỡ", "ợ",
          "ú", "ù", "ủ", "ũ", "ụ",
          "ứ", "ừ", "ử", "ữ", "ự",
          "ý", "ỳ", "ỷ", "ỹ", "ỵ",
        ],
      },
    ],
  },
  tr: {
    scriptLabel: "Alfabet Turki",
    helperText: "Tap huruf khusus Turki (ç, ğ, ı, İ, ö, ş, ü).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Turki",
        keys: ["ç", "ğ", "ı", "İ", "ö", "ş", "ü", "Ç", "Ğ", "I", "Ö", "Ş", "Ü"],
      },
    ],
  },
  sv: {
    scriptLabel: "Alfabet Swedia",
    helperText: "Tap huruf Swedia (å, ä, ö).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Swedia",
        keys: ["å", "ä", "ö", "Å", "Ä", "Ö", "é", "É"],
      },
    ],
  },
  no: {
    scriptLabel: "Alfabet Norwegia",
    helperText: "Tap huruf Norwegia (æ, ø, å).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Norwegia",
        keys: ["æ", "ø", "å", "Æ", "Ø", "Å", "é", "ó", "ô"],
      },
    ],
  },
  da: {
    scriptLabel: "Alfabet Denmark",
    helperText: "Tap huruf Denmark (æ, ø, å).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Denmark",
        keys: ["æ", "ø", "å", "Æ", "Ø", "Å", "é", "É"],
      },
    ],
  },
  fi: {
    scriptLabel: "Alfabet Finlandia",
    helperText: "Tap huruf Finlandia (ä, ö, å).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Finlandia",
        keys: ["ä", "ö", "å", "Ä", "Ö", "Å", "š", "ž"],
      },
    ],
  },
  pl: {
    scriptLabel: "Diakritik Polandia",
    helperText: "Tap huruf Polandia (ą, ć, ę, ł, ń, ó, ś, ź, ż).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["ą", "ć", "ę", "ł", "ń", "ó", "ś", "ź", "ż"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["Ą", "Ć", "Ę", "Ł", "Ń", "Ó", "Ś", "Ź", "Ż"],
      },
    ],
  },
  cs: {
    scriptLabel: "Diakritik Ceko",
    helperText: "Tap huruf Ceko (č, ě, ř, š, ž, ů).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["á", "č", "ď", "é", "ě", "í", "ň", "ó", "ř", "š", "ť", "ú", "ů", "ý", "ž"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["Á", "Č", "Ď", "É", "Ě", "Í", "Ň", "Ó", "Ř", "Š", "Ť", "Ú", "Ů", "Ý", "Ž"],
      },
    ],
  },
  ro: {
    scriptLabel: "Diakritik Rumania",
    helperText: "Tap huruf Rumania (ă, â, î, ș, ț).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Rumania",
        keys: ["ă", "â", "î", "ș", "ț", "Ă", "Â", "Î", "Ș", "Ț"],
      },
    ],
  },
  hu: {
    scriptLabel: "Aksen Hungaria",
    helperText: "Tap vokal Hungaria (á, é, ö, ő, ü, ű).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["á", "é", "í", "ó", "ö", "ő", "ú", "ü", "ű"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["Á", "É", "Í", "Ó", "Ö", "Ő", "Ú", "Ü", "Ű"],
      },
    ],
  },
  ca: {
    scriptLabel: "Aksen Katalan",
    helperText: "Tap huruf Katalan (ç, à, è, é, ï, ò, ·).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Karakter Katalan",
        keys: ["à", "ç", "è", "é", "í", "ï", "ò", "ó", "ú", "ü", "·", "À", "Ç", "È", "É"],
      },
    ],
  },
  hr: {
    scriptLabel: "Diakritik Kroasia",
    helperText: "Tap huruf Kroasia (č, ć, đ, š, ž).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Kroasia",
        keys: ["č", "ć", "đ", "š", "ž", "Č", "Ć", "Đ", "Š", "Ž"],
      },
    ],
  },
  sk: {
    scriptLabel: "Diakritik Slovakia",
    helperText: "Tap huruf Slovakia (ä, č, ď, ĺ, ľ, ň, ô, ŕ, š, ť, ž).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["á", "ä", "č", "ď", "é", "í", "ĺ", "ľ", "ň", "ó", "ô", "ŕ", "š", "ť", "ú", "ý", "ž"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["Á", "Ä", "Č", "Ď", "É", "Í", "Ĺ", "Ľ", "Ň", "Ó", "Ô", "Ŕ", "Š", "Ť", "Ú", "Ý", "Ž"],
      },
    ],
  },
  lt: {
    scriptLabel: "Diakritik Lituania",
    helperText: "Tap huruf Lituania (ą, č, ę, ė, į, š, ų, ū, ž).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Lituania",
        keys: ["ą", "č", "ę", "ė", "į", "š", "ų", "ū", "ž", "Ą", "Č", "Ę", "Ė", "Į", "Š", "Ų", "Ū", "Ž"],
      },
    ],
  },
  lv: {
    scriptLabel: "Diakritik Latvia",
    helperText: "Tap huruf Latvia (ā, č, ē, ģ, ī, ķ, ļ, ņ, š, ū, ž).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Latvia",
        keys: ["ā", "č", "ē", "ģ", "ī", "ķ", "ļ", "ņ", "š", "ū", "ž", "Ā", "Č", "Ē", "Ģ", "Ī", "Ķ", "Ļ", "Ņ", "Š", "Ū", "Ž"],
      },
    ],
  },
  et: {
    scriptLabel: "Alfabet Estonia",
    helperText: "Tap huruf Estonia (ä, ö, õ, ü, š, ž).",
    dir: "ltr",
    tabs: [
      {
        id: "chars",
        label: "Huruf Estonia",
        keys: ["ä", "ö", "õ", "ü", "š", "ž", "Ä", "Ö", "Õ", "Ü", "Š", "Ž"],
      },
    ],
  },
  is: {
    scriptLabel: "Alfabet Islandia",
    helperText: "Tap huruf Islandia (ð, þ, æ, ö, á, é).",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: ["á", "ð", "é", "í", "ó", "ú", "ý", "þ", "æ", "ö"],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: ["Á", "Ð", "É", "Í", "Ó", "Ú", "Ý", "Þ", "Æ", "Ö"],
      },
    ],
  },

  // Non-Latin Script Languages
  ja: {
    scriptLabel: "Hiragana, Katakana & Kanji",
    helperText: "Tap karakter Jepang langsung ke kolom ketik.",
    dir: "ltr",
    tabs: [
      {
        id: "hiragana",
        label: "Hiragana",
        keys: [
          "あ", "い", "う", "え", "お",
          "か", "き", "く", "け", "こ",
          "さ", "し", "す", "せ", "そ",
          "た", "ち", "つ", "て", "と",
          "な", "に", "ぬ", "ね", "の",
          "は", "ひ", "ふ", "へ", "ほ",
          "ま", "み", "む", "め", "も",
          "や", "ゆ", "よ", "ら", "り", "る", "れ", "ろ",
          "わ", "を", "ん",
          "が", "ぎ", "ぐ", "げ", "ご",
          "ざ", "じ", "ず", "ぜ", "ぞ",
          "だ", "で", "ど", "ば", "び", "ぶ", "べ", "ぼ",
          "ぱ", "ぴ", "ぷ", "ぺ", "ぽ",
          "ゃ", "ゅ", "ょ", "っ", "ー", "。", "、", "？",
        ],
      },
      {
        id: "katakana",
        label: "Katakana",
        keys: [
          "ア", "イ", "ウ", "エ", "オ",
          "カ", "キ", "ク", "ケ", "コ",
          "サ", "シ", "ス", "セ", "ソ",
          "タ", "チ", "ツ", "テ", "ト",
          "ナ", "ニ", "ヌ", "ネ", "ノ",
          "ハ", "ヒ", "フ", "ヘ", "ホ",
          "マ", "ミ", "ム", "メ", "モ",
          "ヤ", "ユ", "ヨ", "ラ", "リ", "ル", "レ", "ロ",
          "ワ", "ヲ", "ン",
          "ガ", "ギ", "グ", "ゲ", "ゴ",
          "ジ", "ズ", "ダ", "デ", "ド",
          "バ", "ビ", "ブ", "ベ", "ボ",
          "パ", "ピ", "プ", "ペ", "ポ",
          "ャ", "ュ", "ョ", "ッ", "ー",
        ],
      },
      {
        id: "kanji",
        label: "Kanji Umum",
        keys: [
          "私", "人", "日", "本", "語", "好", "今", "天",
          "気", "元", "食", "飲", "行", "来", "見", "話",
          "聞", "思", "時", "何", "名", "前", "友", "達",
        ],
      },
    ],
  },
  ko: {
    scriptLabel: "Hangul (한글)",
    helperText: "Tap Jamo untuk merangkai suku kata Hangul otomatis, atau pilih frasa cepat.",
    dir: "ltr",
    isHangulComposer: true,
    tabs: [
      {
        id: "jamo",
        label: "Jamo (Rangkai Otomatis)",
        keys: [
          "ㅂ", "ㅈ", "ㄷ", "ㄱ", "ㅅ", "ㅛ", "ㅕ", "ㅑ", "ㅐ", "ㅔ",
          "ㅁ", "ㄴ", "ㅇ", "ㄹ", "ㅎ", "ㅗ", "ㅓ", "ㅏ", "ㅣ",
          "ㅋ", "ㅌ", "ㅊ", "ㅍ", "ㅠ", "ㅜ", "ㅡ",
          "ㅃ", "ㅉ", "ㄸ", "ㄲ", "ㅆ", "ㅒ", "ㅖ", "?", "!", ".",
        ],
      },
      {
        id: "phrases",
        label: "Kata & Frasa",
        keys: [
          "안녕", "안녕하세요", "네", "아니요", "감사합니다",
          "좋아요", "괜찮아요", "오늘", "저는", "진짜", "뭐", "해요",
        ],
      },
    ],
  },
  zh: {
    scriptLabel: "Hanzi & Pinyin Bernada",
    helperText: "Tap Hanzi populer atau huruf Pinyin bernada.",
    dir: "ltr",
    tabs: [
      {
        id: "hanzi",
        label: "Hanzi Umum",
        keys: [
          "我", "你", "他", "她", "们", "好", "是", "不", "在", "有",
          "想", "要", "吃", "喝", "去", "来", "看", "说", "听", "做",
          "很", "也", "都", "太", "了", "吗", "呢", "吧", "的", "一",
          "今天", "谢谢", "什么", "为什么", "怎么", "开心", "累", "。 ", "？",
        ].map((k) => k.trim()),
      },
      {
        id: "pinyin",
        label: "Pinyin Nada",
        keys: [
          "ā", "á", "ǎ", "à",
          "ē", "é", "ě", "è",
          "ī", "í", "ǐ", "ì",
          "ō", "ó", "ǒ", "ò",
          "ū", "ú", "ǔ", "ù",
          "ǖ", "ǘ", "ǚ", "ǜ", "ü",
        ],
      },
    ],
  },
  ar: {
    scriptLabel: "Huruf Arab (العربية)",
    helperText: "Tap huruf Arab (kanan ke kiri) & tanda baca.",
    dir: "rtl",
    tabs: [
      {
        id: "letters",
        label: "Huruf Hijaiyah",
        keys: [
          "ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز",
          "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك",
          "ل", "م", "ن", "ه", "و", "ي",
          "ة", "ى", "ء", "أ", "إ", "آ", "ئ", "ؤ", "لا", "،", "؟", "!",
        ],
      },
      {
        id: "harakat",
        label: "Harakat",
        keys: ["َ", "ِ", "ُ", "ْ", "ّ", "ً", "ٍ", "ٌ"],
      },
    ],
  },
  ru: {
    scriptLabel: "Alfabet Sirilik Rusia",
    helperText: "Tap huruf Sirilik Rusia.",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: [
          "а", "б", "в", "г", "д", "е", "ё", "ж", "з", "и", "й",
          "к", "л", "м", "н", "о", "п", "р", "с", "т", "у", "ф",
          "х", "ц", "ч", "ш", "щ", "ъ", "ы", "ь", "э", "ю", "я",
        ],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: [
          "А", "Б", "В", "Г", "Д", "Е", "Ё", "Ж", "З", "И", "Й",
          "К", "Л", "М", "Н", "О", "П", "Р", "С", "Т", "У", "Ф",
          "Х", "Ц", "Ч", "Ш", "Щ", "Ъ", "Ы", "Ь", "Э", "Ю", "Я",
        ],
      },
    ],
  },
  uk: {
    scriptLabel: "Alfabet Sirilik Ukraina",
    helperText: "Tap huruf Sirilik Ukraina.",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: [
          "а", "б", "в", "г", "ґ", "д", "е", "є", "ж", "з", "и",
          "і", "ї", "й", "к", "л", "м", "н", "о", "п", "р", "с",
          "т", "у", "ф", "х", "ц", "ч", "ш", "щ", "ь", "ю", "я", "’",
        ],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: [
          "А", "Б", "В", "Г", "Ґ", "Д", "Е", "Є", "Ж", "З", "И",
          "І", "Ї", "Й", "К", "Л", "М", "Н", "О", "П", "Р", "С",
          "Т", "У", "Ф", "Х", "Ц", "Ч", "Ш", "Щ", "Ь", "Ю", "Я",
        ],
      },
    ],
  },
  bg: {
    scriptLabel: "Alfabet Sirilik Bulgaria",
    helperText: "Tap huruf Sirilik Bulgaria.",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: [
          "а", "б", "в", "г", "д", "е", "ж", "з", "и", "й", "к",
          "л", "м", "н", "о", "п", "р", "с", "т", "у", "ф", "х",
          "ц", "ч", "ш", "щ", "ъ", "ь", "ю", "я",
        ],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: [
          "А", "Б", "В", "Г", "Д", "Е", "Ж", "З", "И", "Й", "К",
          "Л", "М", "Н", "О", "П", "Р", "С", "Т", "У", "Ф", "Х",
          "Ц", "Ч", "Ш", "Щ", "Ъ", "Ь", "Ю", "Я",
        ],
      },
    ],
  },
  sr: {
    scriptLabel: "Alfabet Sirilik Serbia",
    helperText: "Tap huruf Sirilik Serbia.",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: [
          "а", "б", "в", "г", "д", "ђ", "е", "ж", "з", "и", "ј",
          "к", "л", "љ", "м", "н", "њ", "о", "п", "р", "с", "т",
          "ћ", "у", "ф", "х", "ц", "ч", "џ", "ш",
        ],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: [
          "А", "Б", "В", "Г", "Д", "Ђ", "Е", "Ж", "З", "И", "Ј",
          "К", "Л", "Љ", "М", "Н", "Њ", "О", "П", "Р", "С", "Т",
          "Ћ", "У", "Ф", "Х", "Ц", "Ч", "Џ", "Ш",
        ],
      },
    ],
  },
  el: {
    scriptLabel: "Alfabet Yunani (Ελληνικά)",
    helperText: "Tap huruf Yunani & vokal bertanda aksen.",
    dir: "ltr",
    tabs: [
      {
        id: "lower",
        label: "Huruf Kecil",
        keys: [
          "α", "β", "γ", "δ", "ε", "ζ", "η", "θ", "ι", "κ", "λ", "μ",
          "ν", "ξ", "ο", "π", "ρ", "σ", "ς", "τ", "υ", "φ", "χ", "ψ", "ω",
          "ά", "έ", "ή", "ί", "ό", "ύ", "ώ", ";",
        ],
      },
      {
        id: "upper",
        label: "Huruf Besar",
        keys: [
          "Α", "Β", "Γ", "Δ", "Ε", "Ζ", "Η", "Θ", "Ι", "Κ", "Λ", "Μ",
          "Ν", "Ξ", "Ο", "Π", "Ρ", "Σ", "Τ", "Υ", "Φ", "Χ", "Ψ", "Ω",
        ],
      },
    ],
  },
  he: {
    scriptLabel: "Alfabet Ibrani (עברית)",
    helperText: "Tap huruf Ibrani (kanan ke kiri).",
    dir: "rtl",
    tabs: [
      {
        id: "letters",
        label: "Huruf Ibrani",
        keys: [
          "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט", "י",
          "כ", "ך", "ל", "מ", "ם", "נ", "ן", "ס", "ע", "פ",
          "ף", "צ", "ץ", "ק", "ר", "ש", "ת", ",", "?", "!",
        ],
      },
    ],
  },
  th: {
    scriptLabel: "Aksara Thai (ภาษาไทย)",
    helperText: "Tap konsonan, vokal, dan tanda nada Thai.",
    dir: "ltr",
    tabs: [
      {
        id: "consonants",
        label: "Konsonan",
        keys: [
          "ก", "ข", "ค", "ง", "จ", "ฉ", "ช", "ซ", "ด", "ต", "ถ",
          "ท", "ธ", "น", "บ", "ป", "ผ", "ฝ", "พ", "ฟ", "ภ", "ม",
          "ย", "ร", "ล", "ว", "ศ", "ษ", "ส", "ห", "อ", "ฮ",
        ],
      },
      {
        id: "vowels",
        label: "Vokal & Nada",
        keys: [
          "ะ", "ั", "า", "ำ", "ิ", "ี", "ึ", "ื", "ุ", "ู",
          "เ", "แ", "โ", "ใ", "ไ", "็", "่", "้", "๊", "๋", "์", "ๆ",
        ],
      },
    ],
  },
  hi: {
    scriptLabel: "Aksara Devanagari (हिन्दी)",
    helperText: "Tap vokal, matra, dan konsonan Hindi.",
    dir: "ltr",
    tabs: [
      {
        id: "vowels",
        label: "Vokal & Matra",
        keys: [
          "अ", "आ", "इ", "ई", "उ", "ऊ", "ए", "ऐ", "ओ", "औ",
          "ा", "ि", "ी", "ु", "ू", "े", "ै", "ो", "ौ", "ं", "ँ", "्", "।",
        ],
      },
      {
        id: "consonants",
        label: "Konsonan",
        keys: [
          "क", "ख", "ग", "घ", "च", "छ", "ज", "झ", "ट", "ठ", "ड", "ढ", "ण",
          "त", "थ", "द", "ध", "न", "प", "फ", "ब", "भ", "म",
          "य", "र", "ल", "व", "श", "ष", "स", "ह",
        ],
      },
    ],
  },
  bn: {
    scriptLabel: "Aksara Bengali (বাংলা)",
    helperText: "Tap vokal, matra, dan konsonan Bengali.",
    dir: "ltr",
    tabs: [
      {
        id: "vowels",
        label: "Vokal & Matra",
        keys: [
          "অ", "আ", "ই", "ঈ", "উ", "ঊ", "এ", "ঐ", "ও", "ঔ",
          "া", "ি", "ী", "ু", "ূ", "ে", "ৈ", "ো", "ৌ", "ং", "ঁ", "্", "।",
        ],
      },
      {
        id: "consonants",
        label: "Konsonan",
        keys: [
          "ক", "খ", "গ", "ঘ", "চ", "ছ", "জ", "ঝ", "ট", "ঠ", "ড", "ঢ", "ণ",
          "ত", "থ", "দ", "ধ", "ন", "প", "ফ", "ব", "ভ", "ম",
          "য", "র", "ল", "শ", "ষ", "স", "হ", "ড়", "য়",
        ],
      },
    ],
  },
  ta: {
    scriptLabel: "Aksara Tamil (தமிழ்)",
    helperText: "Tap vokal, tanda vokal, dan konsonan Tamil.",
    dir: "ltr",
    tabs: [
      {
        id: "vowels",
        label: "Vokal & Tanda",
        keys: [
          "அ", "ஆ", "இ", "ஈ", "உ", "ஊ", "எ", "ஏ", "ஐ", "ஒ", "ஓ", "ஔ",
          "ா", "ி", "ீ", "ு", "ூ", "ெ", "ே", "ை", "ொ", "ோ", "ௌ", "்",
        ],
      },
      {
        id: "consonants",
        label: "Konsonan",
        keys: [
          "க", "ங", "ச", "ஞ", "ட", "ண", "த", "ந", "ப", "ம",
          "ய", "ர", "ல", "வ", "ழ", "ள", "ற", "ன", "ஜ", "ஸ", "ஹ",
        ],
      },
    ],
  },
  ur: {
    scriptLabel: "Aksara Urdu (اردو)",
    helperText: "Tap huruf Urdu (kanan ke kiri) & tanda baca.",
    dir: "rtl",
    tabs: [
      {
        id: "letters",
        label: "Huruf Urdu",
        keys: [
          "ا", "آ", "ب", "پ", "ت", "ٹ", "ث", "ج", "چ", "ح", "خ",
          "د", "ڈ", "ذ", "ر", "ڑ", "ز", "ژ", "س", "ش", "ص", "ض",
          "ط", "ظ", "ع", "غ", "ف", "ق", "ک", "گ", "ل", "م", "ن",
          "ں", "و", "ہ", "ھ", "ء", "ی", "ے", "،", "؟", "۔",
        ],
      },
    ],
  },
  fa: {
    scriptLabel: "Alfabet Persia (فارسی)",
    helperText: "Tap huruf Persia (kanan ke kiri) & tanda baca.",
    dir: "rtl",
    tabs: [
      {
        id: "letters",
        label: "Huruf Persia",
        keys: [
          "ا", "آ", "ب", "پ", "ت", "ث", "ج", "چ", "ح", "خ",
          "د", "ذ", "ر", "ز", "ژ", "س", "ش", "ص", "ض", "ط",
          "ظ", "ع", "غ", "ف", "ق", "ک", "گ", "ل", "م", "ن",
          "و", "ه", "ی", "،", "؟", "!",
        ],
      },
    ],
  },
};

export function getVirtualKeyboardConfig(
  languageCode: string
): VirtualKeyboardConfig | null {
  const code = (languageCode || "").trim().toLowerCase();
  if (!code || PLAIN_LATIN_LANGUAGES.has(code)) {
    return null;
  }
  const found = KEYBOARD_CONFIGS[code];
  if (!found) {
    return null;
  }
  return {
    languageCode: code,
    ...found,
  };
}

// --- Hangul 2-Bulsik Syllable Composition Helpers (for Korean `ko`) ---
const CHO_LIST = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];
const JUNG_LIST = [
  "ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ",
  "ㅙ", "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ",
];
const JONG_LIST = [
  "", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ",
  "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];

const JUNG_COMBO: Record<string, string> = {
  "ㅗㅏ": "ㅘ",
  "ㅗㅐ": "ㅙ",
  "ㅗㅣ": "ㅚ",
  "ㅜㅓ": "ㅝ",
  "ㅜㅔ": "ㅞ",
  "ㅜㅣ": "ㅟ",
  "ㅡㅣ": "ㅢ",
};

const JONG_COMBO: Record<string, string> = {
  "ㄱㅅ": "ㄳ",
  "ㄴㅈ": "ㄵ",
  "ㄴㅎ": "ㄶ",
  "ㄹㄱ": "ㄺ",
  "ㄹㅁ": "ㄻ",
  "ㄹㅂ": "ㄼ",
  "ㄹㅅ": "ㄽ",
  "ㄹㅌ": "ㄾ",
  "ㄹㅍ": "ㄿ",
  "ㄹㅎ": "ㅀ",
  "ㅂㅅ": "ㅄ",
};

const JONG_SPLIT: Record<string, [string, string]> = {
  "ㄳ": ["ㄱ", "ㅅ"],
  "ㄵ": ["ㄴ", "ㅈ"],
  "ㄶ": ["ㄴ", "ㅎ"],
  "ㄺ": ["ㄹ", "ㄱ"],
  "ㄻ": ["ㄹ", "ㅁ"],
  "ㄼ": ["ㄹ", "ㅂ"],
  "ㄽ": ["ㄹ", "ㅅ"],
  "ㄾ": ["ㄹ", "ㅌ"],
  "ㄿ": ["ㄹ", "ㅍ"],
  "ㅀ": ["ㄹ", "ㅎ"],
  "ㅄ": ["ㅂ", "ㅅ"],
};

function composeSyllable(choIdx: number, jungIdx: number, jongIdx = 0): string {
  return String.fromCharCode(0xac00 + choIdx * 21 * 28 + jungIdx * 28 + jongIdx);
}

export function appendHangulKey(current: string, key: string): string {
  if (key.length !== 1) return current + key;
  const isConsonant = CHO_LIST.includes(key);
  const isVowel = JUNG_LIST.includes(key);
  if (!isConsonant && !isVowel) return current + key;

  if (!current) return current + key;

  const lastChar = current[current.length - 1];
  const prefix = current.slice(0, -1);
  const lastCode = lastChar.charCodeAt(0);

  // Case 1: last char is standalone Choseong consonant + new Vowel -> compose syllable
  const standaloneChoIdx = CHO_LIST.indexOf(lastChar);
  if (standaloneChoIdx !== -1 && isVowel) {
    const jungIdx = JUNG_LIST.indexOf(key);
    return prefix + composeSyllable(standaloneChoIdx, jungIdx, 0);
  }

  // Case 2: last char is already a composed Hangul syllable (AC00..D7A3)
  if (lastCode >= 0xac00 && lastCode <= 0xd7a3) {
    const offset = lastCode - 0xac00;
    const choIdx = Math.floor(offset / (21 * 28));
    const jungIdx = Math.floor((offset % (21 * 28)) / 28);
    const jongIdx = offset % 28;

    if (jongIdx === 0) {
      // Combine vowel into compound vowel (e.g., ㅗ + ㅏ = ㅘ)
      if (isVowel) {
        const combinedVowel = JUNG_COMBO[`${JUNG_LIST[jungIdx]}${key}`];
        if (combinedVowel) {
          return (
            prefix +
            composeSyllable(choIdx, JUNG_LIST.indexOf(combinedVowel), 0)
          );
        }
        return current + key;
      }
      // Add Jongseong consonant if valid
      const nextJongIdx = JONG_LIST.indexOf(key);
      if (nextJongIdx > 0) {
        return prefix + composeSyllable(choIdx, jungIdx, nextJongIdx);
      }
      return current + key;
    }

    // Syllable already has Jongseong
    const jongChar = JONG_LIST[jongIdx];
    if (isVowel) {
      const jungIdxNew = JUNG_LIST.indexOf(key);
      const split = JONG_SPLIT[jongChar];
      if (split) {
        const prevJongIdx = JONG_LIST.indexOf(split[0]);
        const nextChoIdx = CHO_LIST.indexOf(split[1]);
        if (prevJongIdx >= 0 && nextChoIdx >= 0) {
          return (
            prefix +
            composeSyllable(choIdx, jungIdx, prevJongIdx) +
            composeSyllable(nextChoIdx, jungIdxNew, 0)
          );
        }
      }
      const nextChoIdx = CHO_LIST.indexOf(jongChar);
      if (nextChoIdx !== -1) {
        return (
          prefix +
          composeSyllable(choIdx, jungIdx, 0) +
          composeSyllable(nextChoIdx, jungIdxNew, 0)
        );
      }
      return current + key;
    }

    // Combine Jongseong into double final consonant (e.g., ㄴ + ㅈ = ㄵ)
    const combinedJong = JONG_COMBO[`${jongChar}${key}`];
    if (combinedJong) {
      const combinedJongIdx = JONG_LIST.indexOf(combinedJong);
      if (combinedJongIdx > 0) {
        return prefix + composeSyllable(choIdx, jungIdx, combinedJongIdx);
      }
    }
  }

  return current + key;
}

export function backspaceHangulText(current: string): string {
  if (!current) return "";
  const lastChar = current[current.length - 1];
  const prefix = current.slice(0, -1);
  const code = lastChar.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const offset = code - 0xac00;
    const choIdx = Math.floor(offset / (21 * 28));
    const jungIdx = Math.floor((offset % (21 * 28)) / 28);
    const jongIdx = offset % 28;
    if (jongIdx > 0) {
      const jongChar = JONG_LIST[jongIdx];
      const split = JONG_SPLIT[jongChar];
      if (split) {
        return (
          prefix +
          composeSyllable(choIdx, jungIdx, JONG_LIST.indexOf(split[0]))
        );
      }
      return prefix + composeSyllable(choIdx, jungIdx, 0);
    }
    return prefix + CHO_LIST[choIdx];
  }
  return prefix;
}
