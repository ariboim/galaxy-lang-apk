import { ROLEPLAY_SCRIPTS, resolveRoleplayLanguageCode } from "../../shared/roleplay";
import type { DifficultyLevel, LanguageItem } from "../types";
import { CURATED_BASIC_FOUNDATIONS } from "./basicFoundations";
import { buildKidsFunGameQuestions, type KidsGameQuestion } from "./kidsLessons";
import { getCuratedExercisesForLevel } from "./levelLessons";

export { buildKidsFunGameQuestions, type KidsGameQuestion };

export type FunGameItemId =
  | "milk"
  | "tea"
  | "cheese"
  | "juice"
  | "coffee"
  | "water"
  | "bread"
  | "apple";

export interface BeginnerMatchQuestion {
  id: string;
  targetWord: string;
  reading?: string;
  meaningId: string;
  correctItemId: FunGameItemId;
  choices: {
    itemId: FunGameItemId;
    labelId: string;
    labelEn: string;
  }[];
  tipId: string;
}

export interface IntermediateBuilderQuestion {
  id: string;
  indonesianPrompt: string;
  targetSentence: string;
  reading?: string;
  tokens: string[];
  distractors: string[];
  grammarTipId: string;
}

export interface AdvancedChallengeQuestion {
  id: string;
  challengeType: "fill-blank" | "idiom";
  promptId: string;
  sentenceWithBlank?: string;
  fullSentence: string;
  reading?: string;
  options: string[];
  correctIndex: number;
  culturalNoteId: string;
}

interface VocabEntry {
  word: string;
  reading?: string;
}

const ITEM_META: Record<
  FunGameItemId,
  { labelId: string; labelEn: string }
> = {
  milk: { labelId: "susu", labelEn: "milk" },
  tea: { labelId: "teh", labelEn: "tea" },
  cheese: { labelId: "keju", labelEn: "cheese" },
  juice: { labelId: "jus jeruk", labelEn: "juice" },
  coffee: { labelId: "kopi", labelEn: "coffee" },
  water: { labelId: "air", labelEn: "water" },
  bread: { labelId: "roti", labelEn: "bread" },
  apple: { labelId: "apel", labelEn: "apple" },
};

const ALL_ITEM_IDS: FunGameItemId[] = [
  "milk",
  "tea",
  "cheese",
  "juice",
  "coffee",
  "water",
  "bread",
  "apple",
];

// Complete 8-item visual vocabulary dictionary for all 44 supported languages
const BEGINNER_VOCAB_BY_LANG: Record<string, Record<FunGameItemId, VocabEntry>> = {
  ja: {
    milk: { word: "牛乳", reading: "gyuunyuu" },
    tea: { word: "お茶", reading: "ocha" },
    cheese: { word: "チーズ", reading: "chiizu" },
    juice: { word: "ジュース", reading: "juusu" },
    coffee: { word: "コーヒー", reading: "koohii" },
    water: { word: "水", reading: "mizu" },
    bread: { word: "パン", reading: "pan" },
    apple: { word: "りんご", reading: "ringo" },
  },
  ko: {
    milk: { word: "우유", reading: "uyu" },
    tea: { word: "차", reading: "cha" },
    cheese: { word: "치즈", reading: "chijeu" },
    juice: { word: "주스", reading: "juseu" },
    coffee: { word: "커피", reading: "keopi" },
    water: { word: "물", reading: "mul" },
    bread: { word: "빵", reading: "ppang" },
    apple: { word: "사과", reading: "sagwa" },
  },
  zh: {
    milk: { word: "牛奶", reading: "niúnǎi" },
    tea: { word: "茶", reading: "chá" },
    cheese: { word: "奶酪", reading: "nǎilào" },
    juice: { word: "果汁", reading: "guǒzhī" },
    coffee: { word: "咖啡", reading: "kāfēi" },
    water: { word: "水", reading: "shuǐ" },
    bread: { word: "面包", reading: "miànbāo" },
    apple: { word: "苹果", reading: "píngguǒ" },
  },
  es: {
    milk: { word: "leche", reading: "le-che" },
    tea: { word: "té", reading: "te" },
    cheese: { word: "queso", reading: "ke-so" },
    juice: { word: "jugo", reading: "hu-go" },
    coffee: { word: "café", reading: "ka-fe" },
    water: { word: "agua", reading: "a-gwa" },
    bread: { word: "pan", reading: "pan" },
    apple: { word: "manzana", reading: "man-sa-na" },
  },
  fr: {
    milk: { word: "lait", reading: "le" },
    tea: { word: "thé", reading: "te" },
    cheese: { word: "fromage", reading: "fro-mazh" },
    juice: { word: "jus", reading: "zhyu" },
    coffee: { word: "café", reading: "ka-fe" },
    water: { word: "eau", reading: "o" },
    bread: { word: "pain", reading: "peng" },
    apple: { word: "pomme", reading: "pom" },
  },
  de: {
    milk: { word: "Milch", reading: "milkh" },
    tea: { word: "Tee", reading: "tee" },
    cheese: { word: "Käse", reading: "ke-ze" },
    juice: { word: "Saft", reading: "zaft" },
    coffee: { word: "Kaffee", reading: "ka-fe" },
    water: { word: "Wasser", reading: "va-ser" },
    bread: { word: "Brot", reading: "brot" },
    apple: { word: "Apfel", reading: "ap-fel" },
  },
  it: {
    milk: { word: "latte", reading: "lat-te" },
    tea: { word: "tè", reading: "te" },
    cheese: { word: "formaggio", reading: "for-maj-jo" },
    juice: { word: "succo", reading: "suk-ko" },
    coffee: { word: "caffè", reading: "kaf-fe" },
    water: { word: "acqua", reading: "ak-kwa" },
    bread: { word: "pane", reading: "pa-ne" },
    apple: { word: "mela", reading: "me-la" },
  },
  ar: {
    milk: { word: "حليب", reading: "ḥalīb" },
    tea: { word: "شاي", reading: "shāy" },
    cheese: { word: "جبن", reading: "jubn" },
    juice: { word: "عصير", reading: "ʿaṣīr" },
    coffee: { word: "قهوة", reading: "qahwa" },
    water: { word: "ماء", reading: "māʾ" },
    bread: { word: "خبز", reading: "khubz" },
    apple: { word: "تفاح", reading: "tuffāḥ" },
  },
  pt: {
    milk: { word: "leite", reading: "ley-chi" },
    tea: { word: "chá", reading: "sya" },
    cheese: { word: "queijo", reading: "key-zhu" },
    juice: { word: "suco", reading: "su-ku" },
    coffee: { word: "café", reading: "ka-fe" },
    water: { word: "água", reading: "a-gwa" },
    bread: { word: "pão", reading: "pawng" },
    apple: { word: "maçã", reading: "ma-sang" },
  },
  ru: {
    milk: { word: "молоко", reading: "moloko" },
    tea: { word: "чай", reading: "chay" },
    cheese: { word: "сыр", reading: "syr" },
    juice: { word: "сок", reading: "sok" },
    coffee: { word: "кофе", reading: "kofe" },
    water: { word: "вода", reading: "voda" },
    bread: { word: "хлеб", reading: "khleb" },
    apple: { word: "яблоко", reading: "yabloko" },
  },
  nl: {
    milk: { word: "melk" },
    tea: { word: "thee" },
    cheese: { word: "kaas" },
    juice: { word: "sap" },
    coffee: { word: "koffie" },
    water: { word: "water" },
    bread: { word: "brood" },
    apple: { word: "appel" },
  },
  th: {
    milk: { word: "นม", reading: "nom" },
    tea: { word: "ชา", reading: "chaa" },
    cheese: { word: "ชีส", reading: "chiit" },
    juice: { word: "น้ำผลไม้", reading: "nám phǒn-lá-mái" },
    coffee: { word: "กาแฟ", reading: "kaa-fae" },
    water: { word: "น้ำ", reading: "nám" },
    bread: { word: "ขนมปัง", reading: "khà-nǒm-pang" },
    apple: { word: "แอปเปิล", reading: "áep-pôen" },
  },
  vi: {
    milk: { word: "sữa" },
    tea: { word: "trà" },
    cheese: { word: "phô mai" },
    juice: { word: "nước ép" },
    coffee: { word: "cà phê" },
    water: { word: "nước" },
    bread: { word: "bánh mì" },
    apple: { word: "táo" },
  },
  tr: {
    milk: { word: "süt" },
    tea: { word: "çay" },
    cheese: { word: "peynir" },
    juice: { word: "meyve suyu" },
    coffee: { word: "kahve" },
    water: { word: "su" },
    bread: { word: "ekmek" },
    apple: { word: "elma" },
  },
  hi: {
    milk: { word: "दूध", reading: "dūdh" },
    tea: { word: "चाय", reading: "chāy" },
    cheese: { word: "पनीर", reading: "panīr" },
    juice: { word: "जूस", reading: "jūs" },
    coffee: { word: "कॉफ़ी", reading: "kŏfī" },
    water: { word: "पानी", reading: "pānī" },
    bread: { word: "रोटी", reading: "roṭī" },
    apple: { word: "सेब", reading: "seb" },
  },
  en: {
    milk: { word: "milk" },
    tea: { word: "tea" },
    cheese: { word: "cheese" },
    juice: { word: "juice" },
    coffee: { word: "coffee" },
    water: { word: "water" },
    bread: { word: "bread" },
    apple: { word: "apple" },
  },
  id: {
    milk: { word: "susu" },
    tea: { word: "teh" },
    cheese: { word: "keju" },
    juice: { word: "jus" },
    coffee: { word: "kopi" },
    water: { word: "air" },
    bread: { word: "roti" },
    apple: { word: "apel" },
  },
  sv: {
    milk: { word: "mjölk" },
    tea: { word: "te" },
    cheese: { word: "ost" },
    juice: { word: "juice" },
    coffee: { word: "kaffe" },
    water: { word: "vatten" },
    bread: { word: "bröd" },
    apple: { word: "äpple" },
  },
  no: {
    milk: { word: "melk" },
    tea: { word: "te" },
    cheese: { word: "ost" },
    juice: { word: "juice" },
    coffee: { word: "kaffe" },
    water: { word: "vann" },
    bread: { word: "brød" },
    apple: { word: "eple" },
  },
  da: {
    milk: { word: "mælk" },
    tea: { word: "te" },
    cheese: { word: "ost" },
    juice: { word: "juice" },
    coffee: { word: "kaffe" },
    water: { word: "vand" },
    bread: { word: "brød" },
    apple: { word: "æble" },
  },
  fi: {
    milk: { word: "maito" },
    tea: { word: "tee" },
    cheese: { word: "juusto" },
    juice: { word: "mehu" },
    coffee: { word: "kahvi" },
    water: { word: "vesi" },
    bread: { word: "leipä" },
    apple: { word: "omena" },
  },
  pl: {
    milk: { word: "mleko" },
    tea: { word: "herbata" },
    cheese: { word: "ser" },
    juice: { word: "sok" },
    coffee: { word: "kawa" },
    water: { word: "woda" },
    bread: { word: "chleb" },
    apple: { word: "jabłko" },
  },
  cs: {
    milk: { word: "mléko" },
    tea: { word: "čaj" },
    cheese: { word: "sýr" },
    juice: { word: "džus" },
    coffee: { word: "káva" },
    water: { word: "voda" },
    bread: { word: "chléb" },
    apple: { word: "jablko" },
  },
  el: {
    milk: { word: "γάλα", reading: "gála" },
    tea: { word: "τσάι", reading: "tsái" },
    cheese: { word: "τυρί", reading: "tyrí" },
    juice: { word: "χυμός", reading: "chymós" },
    coffee: { word: "καφές", reading: "kafés" },
    water: { word: "νερό", reading: "neró" },
    bread: { word: "ψωμί", reading: "psomí" },
    apple: { word: "μήλο", reading: "mílo" },
  },
  he: {
    milk: { word: "חלב", reading: "chalav" },
    tea: { word: "תה", reading: "te" },
    cheese: { word: "גבינה", reading: "gvina" },
    juice: { word: "מיץ", reading: "mits" },
    coffee: { word: "קפה", reading: "kafe" },
    water: { word: "מים", reading: "mayim" },
    bread: { word: "לחם", reading: "lechem" },
    apple: { word: "תפוח", reading: "tapuach" },
  },
  uk: {
    milk: { word: "молоко", reading: "moloko" },
    tea: { word: "чай", reading: "chay" },
    cheese: { word: "сир", reading: "syr" },
    juice: { word: "сік", reading: "sik" },
    coffee: { word: "кава", reading: "kava" },
    water: { word: "вода", reading: "voda" },
    bread: { word: "хліб", reading: "khlib" },
    apple: { word: "яблуко", reading: "yabluko" },
  },
  ro: {
    milk: { word: "lapte" },
    tea: { word: "ceai" },
    cheese: { word: "brânză" },
    juice: { word: "suc" },
    coffee: { word: "cafea" },
    water: { word: "apă" },
    bread: { word: "pâine" },
    apple: { word: "măr" },
  },
  hu: {
    milk: { word: "tej" },
    tea: { word: "tea" },
    cheese: { word: "sajt" },
    juice: { word: "gyümölcslé" },
    coffee: { word: "kávé" },
    water: { word: "víz" },
    bread: { word: "kenyér" },
    apple: { word: "alma" },
  },
  ms: {
    milk: { word: "susu" },
    tea: { word: "teh" },
    cheese: { word: "keju" },
    juice: { word: "jus" },
    coffee: { word: "kopi" },
    water: { word: "air" },
    bread: { word: "roti" },
    apple: { word: "epal" },
  },
  tl: {
    milk: { word: "gatas" },
    tea: { word: "tsaa" },
    cheese: { word: "keso" },
    juice: { word: "katas" },
    coffee: { word: "kape" },
    water: { word: "tubig" },
    bread: { word: "tinapay" },
    apple: { word: "mansanas" },
  },
  sw: {
    milk: { word: "maziwa" },
    tea: { word: "chai" },
    cheese: { word: "jibini" },
    juice: { word: "juisi" },
    coffee: { word: "kahawa" },
    water: { word: "maji" },
    bread: { word: "mkate" },
    apple: { word: "tufaa" },
  },
  bn: {
    milk: { word: "দুধ", reading: "dudh" },
    tea: { word: "চা", reading: "chā" },
    cheese: { word: "পনির", reading: "ponir" },
    juice: { word: "জুস", reading: "jus" },
    coffee: { word: "কফি", reading: "kofi" },
    water: { word: "জল", reading: "jol" },
    bread: { word: "রুটি", reading: "ruṭi" },
    apple: { word: "আপেল", reading: "āpel" },
  },
  ta: {
    milk: { word: "பால்", reading: "pāl" },
    tea: { word: "தேநீர்", reading: "tēnīr" },
    cheese: { word: "சீஸ்", reading: "cīs" },
    juice: { word: "பழச்சாறு", reading: "paḻaccāṟu" },
    coffee: { word: "காபி", reading: "kāpi" },
    water: { word: "தண்ணீர்", reading: "taṇṇīr" },
    bread: { word: "ரொட்டி", reading: "roṭṭi" },
    apple: { word: "ஆப்பிள்", reading: "āppiḷ" },
  },
  ur: {
    milk: { word: "دودھ", reading: "dūdh" },
    tea: { word: "چائے", reading: "chāy" },
    cheese: { word: "پنیر", reading: "panīr" },
    juice: { word: "جوس", reading: "jūs" },
    coffee: { word: "کافی", reading: "kāfī" },
    water: { word: "پانی", reading: "pānī" },
    bread: { word: "روٹی", reading: "roṭī" },
    apple: { word: "سیب", reading: "seb" },
  },
  fa: {
    milk: { word: "شیر", reading: "shīr" },
    tea: { word: "چای", reading: "chāy" },
    cheese: { word: "پنیر", reading: "panīr" },
    juice: { word: "آب‌میوه", reading: "āb-mīveh" },
    coffee: { word: "قهوه", reading: "qahveh" },
    water: { word: "آب", reading: "āb" },
    bread: { word: "نان", reading: "nān" },
    apple: { word: "سیب", reading: "sīb" },
  },
  ca: {
    milk: { word: "llet" },
    tea: { word: "te" },
    cheese: { word: "formatge" },
    juice: { word: "suc" },
    coffee: { word: "cafè" },
    water: { word: "aigua" },
    bread: { word: "pa" },
    apple: { word: "poma" },
  },
  hr: {
    milk: { word: "mlijeko" },
    tea: { word: "čaj" },
    cheese: { word: "sir" },
    juice: { word: "sok" },
    coffee: { word: "kava" },
    water: { word: "voda" },
    bread: { word: "kruh" },
    apple: { word: "jabuka" },
  },
  sk: {
    milk: { word: "mlieko" },
    tea: { word: "čaj" },
    cheese: { word: "syr" },
    juice: { word: "džús" },
    coffee: { word: "káva" },
    water: { word: "voda" },
    bread: { word: "chlieb" },
    apple: { word: "jablko" },
  },
  bg: {
    milk: { word: "мляко", reading: "mlyako" },
    tea: { word: "чай", reading: "chay" },
    cheese: { word: "сирене", reading: "sirene" },
    juice: { word: "сок", reading: "sok" },
    coffee: { word: "кафе", reading: "kafe" },
    water: { word: "вода", reading: "voda" },
    bread: { word: "хляб", reading: "khlyab" },
    apple: { word: "ябълка", reading: "yabalka" },
  },
  sr: {
    milk: { word: "млеко", reading: "mleko" },
    tea: { word: "чај", reading: "čaj" },
    cheese: { word: "сир", reading: "sir" },
    juice: { word: "сок", reading: "sok" },
    coffee: { word: "кафа", reading: "kafa" },
    water: { word: "вода", reading: "voda" },
    bread: { word: "хлеб", reading: "hleb" },
    apple: { word: "јабука", reading: "jabuka" },
  },
  lt: {
    milk: { word: "pienas" },
    tea: { word: "arbata" },
    cheese: { word: "sūris" },
    juice: { word: "sultys" },
    coffee: { word: "kava" },
    water: { word: "vanduo" },
    bread: { word: "duona" },
    apple: { word: "obuolys" },
  },
  lv: {
    milk: { word: "piens" },
    tea: { word: "tēja" },
    cheese: { word: "siers" },
    juice: { word: "sula" },
    coffee: { word: "kafija" },
    water: { word: "ūdens" },
    bread: { word: "maize" },
    apple: { word: "ābols" },
  },
  et: {
    milk: { word: "piim" },
    tea: { word: "tee" },
    cheese: { word: "juust" },
    juice: { word: "mahl" },
    coffee: { word: "kohv" },
    water: { word: "vesi" },
    bread: { word: "leib" },
    apple: { word: "õun" },
  },
  is: {
    milk: { word: "mjólk" },
    tea: { word: "te" },
    cheese: { word: "ostur" },
    juice: { word: "safi" },
    coffee: { word: "kaffi" },
    water: { word: "vatn" },
    bread: { word: "brauð" },
    apple: { word: "epli" },
  },
};

const CURATED_INTERMEDIATE_BY_LANG: Record<string, IntermediateBuilderQuestion[]> = {
  en: [
    {
      id: "en-fg-int-1",
      indonesianPrompt: "Saya biasanya minum kopi di pagi hari sebelum mulai bekerja.",
      targetSentence: "I usually drink coffee in the morning before starting work.",
      tokens: ["I", "usually", "drink", "coffee", "in", "the", "morning", "before", "starting", "work."],
      distractors: ["yesterday", "slept"],
      grammarTipId: "Gunakan adverb of frequency 'usually' sebelum kata kerja utama 'drink', dan V-ing ('starting') setelah preposisi 'before'.",
    },
    {
      id: "en-fg-int-2",
      indonesianPrompt: "Walaupun hari ini agak mendung, kami tetap pergi berjalan kaki ke taman.",
      targetSentence: "Even though it is cloudy today, we are still walking to the park.",
      tokens: ["Even", "though", "it", "is", "cloudy", "today,", "we", "are", "still", "walking", "to", "the", "park."],
      distractors: ["because", "never"],
      grammarTipId: "'Even though' menghubungkan dua situasi yang kontras dengan rapi dalam percakapan harian.",
    },
    {
      id: "en-fg-int-3",
      indonesianPrompt: "Bisakah kamu merekomendasikan kafe yang tenang untuk belajar?",
      targetSentence: "Could you recommend a quiet café for studying?",
      tokens: ["Could", "you", "recommend", "a", "quiet", "café", "for", "studying?"],
      distractors: ["must", "loudly"],
      grammarTipId: "'Could you...' terdengar jauh lebih sopan dan natural dibanding 'Can you...' saat meminta rekomendasi.",
    },
  ],
  de: [
    {
      id: "de-fg-int-1",
      indonesianPrompt: "Karena cuaca hari ini cerah, saya ingin minum kopi di taman.",
      targetSentence: "Weil das Wetter heute schön ist, möchte ich im Park Kaffee trinken.",
      reading: "vail das VE-ter HOI-te shoen ist, MOEKH-te ikh im park KA-fe TRIN-ken",
      tokens: ["Weil", "das", "Wetter", "heute", "schön", "ist,", "möchte", "ich", "im", "Park", "Kaffee", "trinken."],
      distractors: ["gestern", "müde"],
      grammarTipId: "Setelah kata sambung 'weil' (karena), kata kerja utama ('ist') selalu pindah ke akhir anak kalimat!",
    },
  ],
  zh: [
    {
      id: "zh-fg-int-1",
      indonesianPrompt: "Karena hari ini hujan, saya lebih memilih bekerja dari kafe.",
      targetSentence: "因为 今天 下雨， 我 选择 在 咖啡馆 工作。",
      reading: "Yīnwèi jīntiān xiàyǔ, wǒ xuǎnzé zài kāfēiguǎn gōngzuò.",
      tokens: ["因为", "今天", "下雨，", "我", "选择", "在", "咖啡馆", "工作。"],
      distractors: ["明天", "睡觉"],
      grammarTipId: "Pola '因为 (yīnwèi)...' menyatakan alasan di awal kalimat, diikuti lokasi '在 (zài) + tempat + kata kerja'.",
    },
    {
      id: "zh-fg-int-2",
      indonesianPrompt: "Apakah kamu ada waktu luang akhir pekan ini untuk makan siang bersama?",
      targetSentence: "这 周末 你 有空 一起 吃 午饭 吗？",
      reading: "Zhè zhōumò nǐ yǒukòng yìqǐ chī wǔfàn ma?",
      tokens: ["这", "周末", "你", "有空", "一起", "吃", "午饭", "吗？"],
      distractors: ["昨天", "很贵"],
      grammarTipId: "Keterangan waktu ('这周末') biasanya diletakkan di awal kalimat sebelum atau sesudah subjek dalam bahasa Mandarin.",
    },
  ],
};

const CURATED_ADVANCED_BY_LANG: Record<string, AdvancedChallengeQuestion[]> = {
  en: [
    {
      id: "en-fg-adv-1",
      challengeType: "idiom",
      promptId: "Ungkapan mana yang paling tepat saat kamu ingin bilang 'terserah kamu / keputusan di tanganmu' secara natural?",
      sentenceWithBlank: "We can grab Thai food or Italian—it's totally ____.",
      fullSentence: "We can grab Thai food or Italian—it's totally up to you.",
      options: ["up to you", "out of blue", "on the fence", "under the weather"],
      correctIndex: 0,
      culturalNoteId: "'It's up to you' adalah ungkapan sehari-hari penutur asli untuk menyerahkan keputusan dengan ramah.",
    },
    {
      id: "en-fg-adv-2",
      challengeType: "fill-blank",
      promptId: "Lengkapi kalimat rumpang untuk menggambarkan sesuatu yang sangat jarang terjadi:",
      sentenceWithBlank: "Even though we live in the same city, we only bump into each other once in a ____.",
      fullSentence: "Even though we live in the same city, we only bump into each other once in a blue moon.",
      options: ["blue moon", "green light", "silver lining", "long shot"],
      correctIndex: 0,
      culturalNoteId: "'Once in a blue moon' adalah idiom klasik yang berarti 'sangat jarang sekali terjadi'.",
    },
    {
      id: "en-fg-adv-3",
      challengeType: "idiom",
      promptId: "Apa makna idiom 'break the ice' dalam konteks pertemuan baru?",
      fullSentence: "I brought along a funny travel story to break the ice at the meetup.",
      options: [
        "Mencairkan suasana canggung di awal pertemuan",
        "Membatalkan janji secara mendadak",
        "Menyelesaikan masalah teknis dengan cepat",
        "Memesan minuman dingin bersama teman",
      ],
      correctIndex: 0,
      culturalNoteId: "'Break the ice' dipakai saat seseorang memulai obrolan ringan agar suasana terasa akrab dan santai.",
    },
    {
      id: "en-fg-adv-4",
      challengeType: "fill-blank",
      promptId: "Pilih kata yang tepat untuk menyetujui ide teman dengan antusias:",
      sentenceWithBlank: "You nailed the presentation! I couldn't agree ____.",
      fullSentence: "You nailed the presentation! I couldn't agree more.",
      options: ["more", "less", "better", "enough"],
      correctIndex: 0,
      culturalNoteId: "'I couldn't agree more' berarti 'saya sangat setuju 100%'—jauh lebih kuat dan elegan dibanding sekadar 'I agree'.",
    },
    {
      id: "en-fg-adv-5",
      challengeType: "idiom",
      promptId: "Jika seseorang berkata 'Let's call it a day', apa maksudnya?",
      fullSentence: "We've finished all the designs—let's call it a day and grab dinner.",
      options: [
        "Mengakhiri pekerjaan/aktivitas untuk hari ini",
        "Menjadwalkan rapat darurat malam ini",
        "Mengulang proyek dari awal lagi",
        "Menelepon rekan kerja keesokan harinya",
      ],
      correctIndex: 0,
      culturalNoteId: "Penutur asli sering menutup hari kerja atau sesi belajar dengan 'Let's call it a day!' (yuk cukupkan untuk hari ini).",
    },
  ],
  ja: [
    {
      id: "ja-fg-adv-1",
      challengeType: "idiom",
      promptId: "Apa makna ungkapan budaya Jepang '空気を読む (kuuki o yomu)' dalam pergaulan?",
      fullSentence: "会議では空気を読んで発言することが大切だと言われています。",
      reading: "Kaigi de wa kuuki o yonde hatsugen suru koto ga taisetsu da to iwarete imasu.",
      options: [
        "Membaca situasi dan perasaan orang sekitar secara peka",
        "Berbicara keras agar semua orang mendengar",
        "Membuka jendela ruangan saat rapat selesai",
        "Membaca laporan dengan kecepatan tinggi",
      ],
      correctIndex: 0,
      culturalNoteId: "'Kuuki o yomu' (membaca udara/suasana) adalah konsep sosial penting di Jepang untuk menjaga keharmonisan.",
    },
    {
      id: "ja-fg-adv-2",
      challengeType: "fill-blank",
      promptId: "Lengkapi frasa sopan saat berterima kasih atas kerja keras rekan di kantor:",
      sentenceWithBlank: "今日も一日、____。",
      fullSentence: "今日も一日、お疲れ様でした。",
      reading: "Kyou mo ichinichi, otsukaresama deshita.",
      options: ["お疲れ様でした", "いただきます", "お邪魔します", "いってきます"],
      correctIndex: 0,
      culturalNoteId: "'Otsukaresama deshita' adalah sapaan budaya wajib saat mengapresiasi usaha rekan kerja ketika selesai beraktivitas.",
    },
    {
      id: "ja-fg-adv-3",
      challengeType: "idiom",
      promptId: "Ungkapan '一石二鳥 (isseki nichou)' memiliki arti yang setara dengan...",
      fullSentence: "自転車で通勤すれば、運動にもなるし節約にもなって一石二鳥ですね。",
      reading: "Jitensha de tsuukin sureba, undou ni mo naru shi setsuyaku ni mo natte isseki nichou desu ne.",
      options: [
        "Sekali mendayung dua tiga pulau terlampaui",
        "Sedikit demi sedikit lama-lama menjadi bukit",
        "Lain ladang lain belalang",
        "Air tenang menghanyutkan",
      ],
      correctIndex: 0,
      culturalNoteId: "Harfiahnya 'satu batu, dua burung'—dipakai persis untuk hal yang memberi dua keuntungan sekaligus.",
    },
    {
      id: "ja-fg-adv-4",
      challengeType: "fill-blank",
      promptId: "Pilih konjungsi nuansa halus untuk menolak ajakan tanpa menyinggung:",
      sentenceWithBlank: "せっかく誘ってくれたのに、____今週は予定が詰まっていて。",
      fullSentence: "せっかく誘ってくれたのに、あいにく今週は予定が詰まっていて。",
      reading: "Sekkaku sasotte kureta noni, ainiku konshuu wa yotei ga tsumatte ite.",
      options: ["あいにく", "もちろん", "わざわざ", "なるほど"],
      correctIndex: 0,
      culturalNoteId: "'Ainiku' (sayangnya/kebetulan kurang beruntung) membuat penolakan terdengar lembut dan penuh empati.",
    },
    {
      id: "ja-fg-adv-5",
      challengeType: "idiom",
      promptId: "Kapan penutur asli Jepang mengucapkan 'よろしくお願いします (yoroshiku onegaishimasu)'?",
      fullSentence: "来月から新しいプロジェクトに参加します。これからよろしくお願いします。",
      reading: "Raigetsu kara atarashii purojekuto ni sanka shimasu. Kore kara yoroshiku onegaishimasu.",
      options: [
        "Saat memperkenalkan diri atau memulai kerja sama dengan sopan",
        "Hanya saat meminta maaf atas kesalahan besar",
        "Ketika memesan makanan cepat saji",
        "Saat mengucapkan selamat tidur kepada keluarga",
      ],
      correctIndex: 0,
      culturalNoteId: "Frasa serbaguna ini menunjukkan niat baik dan harapan kerja sama yang harmonis ke depan.",
    },
  ],
  ko: [
    {
      id: "ko-fg-adv-1",
      challengeType: "idiom",
      promptId: "Apa maksud ungkapan Korea '눈치가 빠르다 (nunchiga ppareuda)'?",
      fullSentence: "민수 씨는 눈치가 빨라서 분위기 파악을 정말 잘해요.",
      reading: "Minsu ssineun nunchiga ppallaseo bunwigi paageul jeongmal jalhaeyo.",
      options: [
        "Peka membaca situasi dan ekspresi lawan bicara dengan cepat",
        "Memiliki penglihatan mata yang sangat tajam",
        "Selalu datang lebih awal dari jadwal",
        "Suka berbicara blak-blakan tanpa berpikir",
      ],
      correctIndex: 0,
      culturalNoteId: "'Nunchi' (눈치) adalah kecerdasan sosial khas Korea dalam menangkap suasana hati orang lain.",
    },
    {
      id: "ko-fg-adv-2",
      challengeType: "fill-blank",
      promptId: "Lengkapi kalimat untuk menyatakan bahwa sesuatu lebih mudah diucapkan daripada dilakukan:",
      sentenceWithBlank: "말은 쉽지만 막상 해 보면 생각보다 ____.",
      fullSentence: "말은 쉽지만 막상 해 보면 생각보다 만만치 않아요.",
      reading: "Mareun swipjiman maksang hae bomyeon saenggakboda manmanchi anayo.",
      options: ["만만치 않아요", "아무렇지 않아요", "틀림없어요", "상관없어요"],
      correctIndex: 0,
      culturalNoteId: "'Manmanchi anta' sering digunakan oleh penutur asli untuk bilang 'ternyata tidak semudah kelihatannya'.",
    },
    {
      id: "ko-fg-adv-3",
      challengeType: "idiom",
      promptId: "Arti idiom Korea '식은 죽 먹기 (sigeun juk meokgi)' adalah...",
      fullSentence: "이 정도 문제는 저한테 식은 죽 먹기죠!",
      reading: "I jeongdo munjeneun jeohante sigeun juk meokgijyo!",
      options: [
        "Sangat mudah sekali (bagaikan makan bubur dingin)",
        "Makanan yang paling enak dimakan saat musim dingin",
        "Pekerjaan yang membutuhkan kesabaran ekstra",
        "Kesempatan yang datang hanya sekali",
      ],
      correctIndex: 0,
      culturalNoteId: "Padanan bahasa Indonesianya adalah 'gampang banget' atau dalam bahasa Inggris 'a piece of cake'.",
    },
    {
      id: "ko-fg-adv-4",
      challengeType: "fill-blank",
      promptId: "Pilih ungkapan sopan yang tepat saat bertamu atau menyela pembicaraan sebentar:",
      sentenceWithBlank: "바쁘신데 ____ 잠깐만 여쭤봐도 될까요?",
      fullSentence: "바쁘신데 죄송하지만 잠깐만 여쭤봐도 될까요?",
      reading: "Bappeusinde joesonghajiman jamkkanman yeojjwobwado doelkkayo?",
      options: ["죄송하지만", "축하하지만", "반갑지만", "고맙지만"],
      correctIndex: 0,
      culturalNoteId: "Membuka pertanyaan dengan 'Bappeusinde joesonghajiman...' (maaf mengganggu di tengah kesibukan Anda) sangat dihargai dalam budaya Korea.",
    },
    {
      id: "ko-fg-adv-5",
      challengeType: "idiom",
      promptId: "Jika teman Korea berkata '고생했어요 (gosaenghaesseoyo)', apa nuansanya?",
      fullSentence: "오늘 하루도 정말 고생했어요. 푹 쉬세요!",
      reading: "Oneul harudo jeongmal gosaenghaesseoyo. Puk swiseyo!",
      options: [
        "Apresiasi hangat: 'Kamu sudah bekerja keras hari ini!'",
        "Teguran karena pekerjaan masih kurang rapi",
        "Ajakan untuk segera memulai proyek baru",
        "Ucapan selamat ulang tahun yang santai",
      ],
      correctIndex: 0,
      culturalNoteId: "Ungkapan ini menyampaikan empati dan penghargaan tulus atas usaha seseorang.",
    },
  ],
  es: [
    {
      id: "es-fg-adv-1",
      challengeType: "idiom",
      promptId: "Apa arti idiom Spanyol 'costar un ojo de la cara'?",
      fullSentence: "Ese apartamento en el centro cuesta un ojo de la cara.",
      reading: "E-se a-par-ta-MEN-to en el SEN-tro KWES-ta un O-ho de la KA-ra",
      options: [
        "Harganya mahal sekali (luar biasa mahal)",
        "Sangat sulit ditemukan di peta",
        "Membuat orang terpesona pada pandangan pertama",
        "Dapat dibeli dengan diskon besar",
      ],
      correctIndex: 0,
      culturalNoteId: "Secara harfiah berarti 'seharga sebelah mata dari wajah', mirip dengan idiom Inggris 'cost an arm and a leg'.",
    },
    {
      id: "es-fg-adv-2",
      challengeType: "fill-blank",
      promptId: "Lengkapi ungkapan saat ingin bilang 'lebih baik terlambat daripada tidak sama sekali':",
      sentenceWithBlank: "Más vale tarde que ____.",
      fullSentence: "Más vale tarde que nunca.",
      reading: "Mas VA-le TAR-de ke NUN-ka",
      options: ["nunca", "siempre", "pronto", "todo"],
      correctIndex: 0,
      culturalNoteId: "Peribahasa klasik Spanyol yang sangat sering muncul dalam obrolan santai maupun pekerjaan.",
    },
    {
      id: "es-fg-adv-3",
      challengeType: "idiom",
      promptId: "Apa makna frasa 'tomar el pelo' dalam percakapan akrab?",
      fullSentence: "¿En serio ganaste la lotería o me estás tomando el pelo?",
      reading: "En SE-ryo ga-NAS-te la lo-te-RI-a o me es-TAS to-MAN-do el PE-lo",
      options: [
        "Bercanda atau menggoda / mengerjai seseorang",
        "Pergi memotong rambut sebelum acara",
        "Mengambil keputusan tanpa ragu",
        "Membantu teman menyiapkan pesta",
      ],
      correctIndex: 0,
      culturalNoteId: "'Me estás tomando el pelo?' artinya 'Kamu lagi bercanda/ngerjain aku ya?'.",
    },
    {
      id: "es-fg-adv-4",
      challengeType: "fill-blank",
      promptId: "Pilih kata yang melengkapi ungkapan 'langsung ke intinya':",
      sentenceWithBlank: "No demos más vueltas y vayamos directo al ____.",
      fullSentence: "No demos más vueltas y vayamos directo al grano.",
      reading: "No DE-mos mas VWEL-tas i va-YA-mos di-REK-to al GRA-no",
      options: ["grano", "cielo", "tiempo", "café"],
      correctIndex: 0,
      culturalNoteId: "'Ir directo al grano' (langsung ke biji/intinya) sama dengan 'get straight to the point'.",
    },
    {
      id: "es-fg-adv-5",
      challengeType: "idiom",
      promptId: "Apa arti ungkapan 'estar en las nubes'?",
      fullSentence: "Perdón, ¿qué dijiste? Es que hoy estoy un poco en las nubes.",
      reading: "Per-DON, ke di-HIS-te? Es ke oy es-TOY un PO-ko en las NU-bes",
      options: [
        "Sedang melamun atau kurang fokus",
        "Sedang naik pesawat ke kota lain",
        "Merasa sangat marah dan kecewa",
        "Berhasil mencapai target tertinggi",
      ],
      correctIndex: 0,
      culturalNoteId: "Secara harfiah 'berada di awan', dipakai saat pikiran melayang dan tidak fokus menyimak.",
    },
  ],
  fr: [
    {
      id: "fr-fg-adv-1",
      challengeType: "idiom",
      promptId: "Apa arti idiom Prancis 'avoir le coup de foudre'?",
      fullSentence: "Dès que j'ai visité ce quartier, j'ai eu le coup de foudre.",
      reading: "De ke zhe vi-zi-te se kar-tye, zhe u le ku de fu-dre",
      options: [
        "Jatuh cinta pada pandangan pertama",
        "Terkejut karena hujan badai tiba-tiba",
        "Merasa kelelahan setelah bekerja seharian",
        "Kehilangan arah saat naik kereta",
      ],
      correctIndex: 0,
      culturalNoteId: "Harfiahnya 'tersambar petir'—dipakai untuk cinta pada pandangan pertama, baik pada orang maupun tempat!",
    },
    {
      id: "fr-fg-adv-2",
      challengeType: "fill-blank",
      promptId: "Lengkapi kalimat rumpang untuk ungkapan 'tidak masalah / santai saja':",
      sentenceWithBlank: "Ne t'inquiète pas pour ça, il n'y a pas de ____.",
      fullSentence: "Ne t'inquiète pas pour ça, il n'y a pas de souci.",
      reading: "Ne teng-kyet pa pur sa, il nya pa de su-si",
      options: ["souci", "nuage", "bruit", "retard"],
      correctIndex: 0,
      culturalNoteId: "'Pas de souci' sangat populer di Prancis sebagai respons ramah untuk menenangkan lawan bicara.",
    },
    {
      id: "fr-fg-adv-3",
      challengeType: "idiom",
      promptId: "Makna frasa 'coûter les yeux de la tête' adalah...",
      fullSentence: "Dîner dans ce restaurant panoramique coûte les yeux de la tête.",
      reading: "Di-ne dan se res-to-ran pa-no-ra-mik kut le zyo de la tet",
      options: [
        "Harganya sangat mahal sekali",
        "Pemandangannya menenangkan mata",
        "Reservasi harus dilakukan setahun sebelumnya",
        "Porsi makanannya sangat sedikit",
      ],
      correctIndex: 0,
      culturalNoteId: "Ungkapan populer Prancis untuk barang atau layanan yang harganya bikin dompet menjerit.",
    },
  ],
  zh: [
    {
      id: "zh-fg-adv-1",
      challengeType: "idiom",
      promptId: "Apa makna idiom Mandarin '入乡随俗 (rù xiāng suí sú)'?",
      fullSentence: "去国外旅行时，最好学会入乡随俗。",
      reading: "Qù guówài lǚxíng shí, zuìhǎo xuéhuì rù xiāng suí sú.",
      options: [
        "Di mana bumi dipijak, di situ langit dijunjung",
        "Sambil menyelam minum air",
        "Bagai pinang dibelah dua",
        "Berakit-rakit ke hulu, berenang-renang ke tepian",
      ],
      correctIndex: 0,
      culturalNoteId: "Chengyu 4-karakter yang menasihati agar menghormati dan menyesuaikan diri dengan adat setempat.",
    },
    {
      id: "zh-fg-adv-2",
      challengeType: "fill-blank",
      promptId: "Lengkapi ungkapan apresiasi halus kepada seseorang yang telah merepotkan diri membantu kita:",
      sentenceWithBlank: "真不好意思，让你 ____ 了。",
      fullSentence: "真不好意思，让你破费了。",
      reading: "Zhēn bù hǎoyìsi, ràng nǐ pòfèi le.",
      options: ["破费", "睡觉", "散步", "出发"],
      correctIndex: 0,
      culturalNoteId: "'Ràng nǐ pòfèi le' (membuatmu keluar biaya/repot) adalah sopan santun budaya Tiongkok saat ditraktir atau diberi hadiah.",
    },
    {
      id: "zh-fg-adv-3",
      challengeType: "idiom",
      promptId: "Apa arti idiom '马马虎虎 (mǎmǎhūhū)' saat seseorang menjawab 'bahasa Mandarin saya...'?",
      fullSentence: "我的中文水平还马马虎虎，正在努力练习呢。",
      reading: "Wǒ de Zhōngwén shuǐpíng hái mǎmǎhūhū, zhèngzài nǔlì liànxí ne.",
      options: [
        "Lumayan / biasa-biasa saja (merendah)",
        "Sudah setara profesor sastra",
        "Sama sekali tidak mengerti satu kata pun",
        "Berbicara terlalu cepat seperti kuda",
      ],
      correctIndex: 0,
      culturalNoteId: "Salah satu ungkapan paling ikonik yang sering dipakai untuk menjawab secara rendah hati.",
    },
  ],
};

function seededShuffle<T>(items: T[], seedOffset = 0): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const raw = Math.random() + seedOffset * 0.013;
    const frac = raw - Math.floor(raw);
    const j = Math.floor(frac * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function segmentWordsCleanly(sentence: string, languageCode: string): string[] {
  const clean = sentence.trim();
  if (!clean) return [];

  if (clean.includes(" ")) {
    const spaceTokens = clean.split(/\s+/).filter(Boolean);
    if (spaceTokens.length >= 3) {
      return spaceTokens;
    }
  }

  // Use browser Intl.Segmenter for CJK / Thai / unspaced scripts
  try {
    const IntlObj = Intl as unknown as {
      Segmenter?: new (
        locale: string,
        opts: { granularity: "word" | "grapheme" }
      ) => {
        segment: (input: string) => Iterable<{ segment: string; isWordLike?: boolean }>;
      };
    };
    if (IntlObj?.Segmenter) {
      const segmenter = new IntlObj.Segmenter(languageCode || "en", {
        granularity: "word",
      });
      const segments = Array.from(segmenter.segment(clean))
        .map((s) => s.segment.trim())
        .filter(Boolean);
      if (segments.length >= 3) {
        // Merge isolated trailing punctuation onto the previous token for cleaner tiles
        const merged: string[] = [];
        for (const seg of segments) {
          if (/^[.,!?。、！？…]+$/.test(seg) && merged.length > 0) {
            merged[merged.length - 1] += seg;
          } else {
            merged.push(seg);
          }
        }
        if (merged.length >= 3) {
          return merged;
        }
      }
    }
  } catch {
    // fallback below
  }

  const chars = Array.from(clean.replace(/\s+/g, ""));
  const chunkSize = Math.max(2, Math.ceil(chars.length / 4));
  const chunks: string[] = [];
  for (let i = 0; i < chars.length; i += chunkSize) {
    chunks.push(chars.slice(i, i + chunkSize).join(""));
  }
  return chunks;
}

export function buildBeginnerGameQuestions(
  language: LanguageItem,
  roundCount = 5
): BeginnerMatchQuestion[] {
  const resolvedCode = resolveRoleplayLanguageCode(language.code, language.name);
  const vocab = BEGINNER_VOCAB_BY_LANG[resolvedCode] || BEGINNER_VOCAB_BY_LANG.en;
  const foundation = CURATED_BASIC_FOUNDATIONS[resolvedCode];

  const pickedItems = seededShuffle(ALL_ITEM_IDS).slice(0, roundCount);

  return pickedItems.map((correctItemId, idx) => {
    const entry = vocab[correctItemId];
    const distractors = seededShuffle(
      ALL_ITEM_IDS.filter((id) => id !== correctItemId)
    ).slice(0, 3);
    const choiceIds = seededShuffle([correctItemId, ...distractors]);

    const matchingFoundationWord = foundation?.words.find(
      (w) => w.word.toLowerCase() === entry.word.toLowerCase()
    );

    const tipId = matchingFoundationWord?.usageTipId
      ? matchingFoundationWord.usageTipId
      : `Dalam bahasa ${language.name}, "${entry.word}"${entry.reading ? ` (dibaca ${entry.reading})` : ""} berarti "${ITEM_META[correctItemId].labelId}".`;

    return {
      id: `bg-${resolvedCode}-${correctItemId}-${idx}-${Date.now()}`,
      targetWord: entry.word,
      reading: entry.reading || matchingFoundationWord?.readingGuide,
      meaningId: ITEM_META[correctItemId].labelId,
      correctItemId,
      choices: choiceIds.map((itemId) => ({
        itemId,
        labelId: ITEM_META[itemId].labelId,
        labelEn: ITEM_META[itemId].labelEn,
      })),
      tipId,
    };
  });
}

export function buildIntermediateGameQuestions(
  language: LanguageItem,
  roundCount = 5
): IntermediateBuilderQuestion[] {
  const resolvedCode = resolveRoleplayLanguageCode(language.code, language.name);
  const questions: IntermediateBuilderQuestion[] = [];
  const seenSentences = new Set<string>();

  // 1. Add curated intermediate exercises for this language if available
  const curatedInt = CURATED_INTERMEDIATE_BY_LANG[resolvedCode] || [];
  for (const item of curatedInt) {
    if (!seenSentences.has(item.targetSentence)) {
      seenSentences.add(item.targetSentence);
      questions.push(item);
    }
  }

  // 2. Pull curated level lessons (intermediate + beginner u1-n1)
  const levelCurated =
    getCuratedExercisesForLevel(resolvedCode, "int-u1-n1", "intermediate") ||
    getCuratedExercisesForLevel(resolvedCode, "u1-n1", "beginner") ||
    [];
  for (const ex of levelCurated) {
    if (questions.length >= roundCount) break;
    if (seenSentences.has(ex.targetSentence)) continue;
    const tokens =
      ex.words.length >= 3
        ? ex.words
        : segmentWordsCleanly(ex.targetSentence, resolvedCode);
    if (tokens.length < 3) continue;
    seenSentences.add(ex.targetSentence);
    questions.push({
      id: `int-curated-${ex.id}`,
      indonesianPrompt: ex.indonesianPrompt,
      targetSentence: ex.targetSentence,
      reading: ex.romanization || undefined,
      tokens,
      distractors: (ex.distractors || []).slice(0, 2),
      grammarTipId:
        ex.nativeNote ||
        `Perhatikan urutan kata dalam bahasa ${language.name} agar terdengar natural.`,
    });
  }

  // 3. Dynamically harvest conversational intermediate/daily phrases from ROLEPLAY_SCRIPTS for all 44 languages
  const SCENARIO_LABELS: Record<string, string> = {
    cafe: "Kafe & Pesan Minuman",
    friends: "Pertemanan & Hobi",
    market: "Pasar & Kuliner Lokal",
    transit: "Stasiun & Perjalanan",
  };
  const pack = ROLEPLAY_SCRIPTS[resolvedCode] || ROLEPLAY_SCRIPTS.en;
  const scenarioEntries = Object.entries(pack.scenarios);
  const vocabFallbackTokens = Object.values(
    BEGINNER_VOCAB_BY_LANG[resolvedCode] || BEGINNER_VOCAB_BY_LANG.en
  ).map((v) => v.word);

  for (const [scenarioId, scenario] of scenarioEntries) {
    const scenarioLabel = SCENARIO_LABELS[scenarioId] || scenarioId;
    for (let sIdx = 0; sIdx < scenario.steps.length; sIdx++) {
      const step = scenario.steps[sIdx];
      // Pick middle & fuller options first for Intermediate feel
      const sortedOpts = [...step.options].sort(
        (a, b) => b.target.length - a.target.length
      );
      for (const opt of sortedOpts) {
        if (questions.length >= roundCount + 3) break;
        const sentence = opt.target.trim();
        if (!sentence || seenSentences.has(sentence)) continue;
        const tokens = segmentWordsCleanly(sentence, resolvedCode);
        if (tokens.length < 3) continue;

        const otherTokens = step.options
          .filter((o) => o.target !== opt.target)
          .flatMap((o) => segmentWordsCleanly(o.target, resolvedCode))
          .filter((t) => !tokens.includes(t) && t.length >= 2);

        const distractors = Array.from(
          new Set(otherTokens.length > 0 ? otherTokens : vocabFallbackTokens)
        )
          .filter((d) => !tokens.includes(d))
          .slice(0, 2);

        seenSentences.add(sentence);
        questions.push({
          id: `int-rp-${resolvedCode}-${questions.length}`,
          indonesianPrompt: opt.indonesian,
          targetSentence: sentence,
          tokens,
          distractors,
          grammarTipId: `Pola percakapan "${scenarioLabel}" dalam bahasa ${language.name}: perhatikan posisi subjek, kata kerja, dan partikel penghubung.`,
        });
      }
    }
  }

  return seededShuffle(questions).slice(0, roundCount);
}

export function buildAdvancedGameQuestions(
  language: LanguageItem,
  roundCount = 5
): AdvancedChallengeQuestion[] {
  const resolvedCode = resolveRoleplayLanguageCode(language.code, language.name);
  const questions: AdvancedChallengeQuestion[] = [];
  const seenFull = new Set<string>();

  // 1. Add curated idiom & cultural challenge items first
  const curatedAdv = CURATED_ADVANCED_BY_LANG[resolvedCode] || [];
  for (const item of curatedAdv) {
    if (!seenFull.has(item.fullSentence)) {
      seenFull.add(item.fullSentence);
      questions.push(item);
    }
  }

  // 2. Dynamically build fill-in-the-blank & context challenges from ROLEPLAY_SCRIPTS for any of the 44 languages
  const SCENARIO_LABELS: Record<string, string> = {
    cafe: "Kafe & Pesan Minuman",
    friends: "Pertemanan & Hobi",
    market: "Pasar & Kuliner Lokal",
    transit: "Stasiun & Perjalanan",
  };
  const pack = ROLEPLAY_SCRIPTS[resolvedCode] || ROLEPLAY_SCRIPTS.en;
  const scenarioEntries = Object.entries(pack.scenarios);
  const vocabPool = Object.values(
    BEGINNER_VOCAB_BY_LANG[resolvedCode] || BEGINNER_VOCAB_BY_LANG.en
  ).map((v) => v.word);

  // Collect extra option phrases from same language as plausible context distractors
  const allOptionWords: string[] = [];
  for (const [, sc] of scenarioEntries) {
    for (const st of sc.steps) {
      for (const opt of st.options) {
        const toks = segmentWordsCleanly(opt.target, resolvedCode).filter(
          (w) => w.replace(/[.,!?¿¡。、！？]/g, "").length >= 3
        );
        allOptionWords.push(...toks);
      }
    }
  }

  for (const [scenarioId, sc] of scenarioEntries) {
    const scenarioLabel = SCENARIO_LABELS[scenarioId] || scenarioId;
    for (let stepIdx = Math.min(2, sc.steps.length - 1); stepIdx >= 0; stepIdx--) {
      const step = sc.steps[stepIdx];
      // Prefer the longest / most nuanced option (often index 2 or 1)
      const candidates = [...step.options].reverse();
      for (const opt of candidates) {
        if (questions.length >= roundCount + 2) break;
        const full = opt.target.trim();
        if (!full || seenFull.has(full)) continue;
        const tokens = segmentWordsCleanly(full, resolvedCode);
        if (tokens.length < 3) continue;

        // Pick a meaningful content token (middle or near-end token, stripped of punctuation)
        const candidateIndices = tokens
          .map((t, i) => ({
            raw: t,
            clean: t.replace(/[.,!?¿¡。、！？"']/g, ""),
            i,
          }))
          .filter((entry) => entry.clean.length >= 2 && entry.i > 0);

        const chosenToken =
          candidateIndices[Math.floor(candidateIndices.length / 2)] ||
          candidateIndices[0];
        if (!chosenToken) continue;

        const blankToken = chosenToken.clean;
        const sentenceWithBlank = tokens
          .map((t, i) =>
            i === chosenToken.i ? t.replace(chosenToken.clean, "____") : t
          )
          .join(full.includes(" ") ? " " : "");

        const distractorPool = Array.from(
          new Set([...allOptionWords, ...vocabPool])
        )
          .map((w) => w.replace(/[.,!?¿¡。、！？"']/g, ""))
          .filter(
            (w) =>
              w.length >= 2 &&
              w.toLowerCase() !== blankToken.toLowerCase()
          );

        const distractors = seededShuffle(distractorPool).slice(0, 3);
        if (distractors.length < 3) continue;

        const rawOptions = seededShuffle([blankToken, ...distractors]);
        const correctIndex = rawOptions.indexOf(blankToken);

        seenFull.add(full);
        questions.push({
          id: `adv-dyn-${resolvedCode}-${questions.length}`,
          challengeType: "fill-blank",
          promptId: `Dengarkan audio dan lengkapi kalimat konteks "${scenarioLabel}" (${opt.indonesian}):`,
          sentenceWithBlank,
          fullSentence: full,
          options: rawOptions,
          correctIndex,
          culturalNoteId: `Dalam situasi "${scenarioLabel}", penutur asli ${language.name} memakai frasa "${full}" untuk terdengar luwes dan alami.`,
        });
      }
    }
  }

  return seededShuffle(questions).slice(0, roundCount);
}

export function getLevelMetaForFunGame(level: DifficultyLevel): {
  modeTitle: string;
  modeSubtitle: string;
  xpRange: string;
  badgeClass: string;
} {
  if (level === "kids") {
    return {
      modeTitle: "Kids Word Explorer",
      modeSubtitle: "Tebak arti kata ceria anak (hewan, warna, buah & angka) plus suara native!",
      xpRange: "+35 s/d +55 XP",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  if (level === "intermediate") {
    return {
      modeTitle: "Speed Sentence Builder",
      modeSubtitle: "Susun kata acak jadi kalimat tata bahasa menengah sebelum waktu bonus habis!",
      xpRange: "+45 s/d +70 XP",
      badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    };
  }
  if (level === "advanced") {
    return {
      modeTitle: "Idiom & Context Challenge",
      modeSubtitle: "Tantangan listening cepat, kalimat rumpang, dan idiom budaya penutur asli!",
      xpRange: "+55 s/d +85 XP",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    };
  }
  return {
    modeTitle: "Word & Picture Match",
    modeSubtitle: "Tebak gambar dan kosakata dasar cepat ala permainan interaktif yang seru!",
    xpRange: "+35 s/d +55 XP",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
  };
}
