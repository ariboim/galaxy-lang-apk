import { ROLEPLAY_SCRIPTS, resolveRoleplayLanguageCode } from "../../shared/roleplay";
import type { DifficultyLevel, ExerciseItem, LanguageItem } from "../types";
import { CURATED_BASIC_FOUNDATIONS } from "./basicFoundations";
import {
  CURATED_ADVANCED_EXAM_BANK,
  CURATED_INTERMEDIATE_EXAM_BANK,
  type CuratedExamTierQuestion,
} from "./examLevelBanks";
import { getKidsNumbersList, getKidsVocabPack } from "./kidsLessons";
import { KIDS_VOCAB_BY_LANG, type KidsLangVocabPack } from "./kidsVocabByLang";
import { getCuratedExercisesForLevel } from "./levelLessons";

export type ExamSkillKey = "vocab" | "structure" | "comprehension";
export type ExamTrackMode = "standard" | "beginner" | "intermediate" | "advanced" | "kids";

export interface ExamProficiencyProfile {
  examName: string;
  examShortName: string;
  scaleLabel: string;
  minScore: number;
  maxScore: number;
  readinessPrefix: string;
  descriptionId: string;
  tierLabels: {
    kids: string;
    beginner: string;
    intermediate: string;
    advanced: string;
    standard: string;
  };
}

export interface ExamQuestionItem {
  id: string;
  skill: ExamSkillKey;
  skillLabelId: string;
  tierTagId: string;
  contextBannerId: string;
  promptId: string;
  targetStimulus?: string;
  readingPassage?: string;
  romanization?: string;
  emojiCue?: string;
  recommendedRate: number;
  options: string[];
  correctIndex: number;
  explanationId: string;
}

export interface ExamSkillBreakdownItem {
  skill: ExamSkillKey;
  labelId: string;
  correct: number;
  total: number;
  percent: number;
}

export interface ExamScoreSimulationResult {
  correctCount: number;
  totalQuestions: number;
  accuracyPercent: number;
  estimatedScore: number;
  maxScore: number;
  minScore: number;
  estimatedScoreFormatted: string;
  examName: string;
  scaleLabel: string;
  trackLabelId: string;
  cefrEstimate: "A1" | "A2" | "B1" | "B2" | "C1";
  readinessLabelId: string;
  simulationNoticeId: string;
  evaluationSummaryId: string;
  nextLevelAdviceId: string;
  skillBreakdown: ExamSkillBreakdownItem[];
  isFallback?: boolean;
}

export const EXAM_XP_REWARD = 3;
export const EXAM_SESSION_QUESTION_COUNT = 8;

const EXAM_PROFILE_BY_LANG: Record<string, ExamProficiencyProfile> = {
  en: {
    examName: "TOEFL ITP / IELTS Readiness",
    examShortName: "TOEFL / IELTS",
    scaleLabel: "Estimasi Skor Simulasi TOEFL ITP",
    minScore: 310,
    maxScore: 677,
    readinessPrefix: "Kesiapan TOEFL / CEFR",
    descriptionId:
      "Simulasi terpadu kosakata, tata bahasa, hingga bacaan akademis gaya TOEFL/IELTS sesuai level pilihan.",
    tierLabels: {
      kids: "TOEFL Kids · For Kids",
      beginner: "TOEFL Dasar · CEFR A1",
      intermediate: "TOEFL Menengah · CEFR B1",
      advanced: "TOEFL Lanjut · CEFR C1",
      standard: "TOEFL Mix · Campuran Tes",
    },
  },
  ja: {
    examName: "JLPT (N5 – N1) Proficiency",
    examShortName: "JLPT",
    scaleLabel: "Estimasi Skor Simulasi JLPT",
    minScore: 0,
    maxScore: 180,
    readinessPrefix: "Estimasi Kesiapan JLPT",
    descriptionId:
      "Latihan bertingkat JLPT dari N5 dasar, N4–N3 praktis kerja, hingga bacaan & idiom JLPT N2–N1.",
    tierLabels: {
      kids: "JLPT Kids · For Kids",
      beginner: "JLPT N5 · Dasar",
      intermediate: "JLPT N4–N3 · Menengah",
      advanced: "JLPT N2–N1 · Lanjut",
      standard: "JLPT N5–N1 · Campuran Tes",
    },
  },
  ko: {
    examName: "TOPIK (I & II) Proficiency",
    examShortName: "TOPIK",
    scaleLabel: "Estimasi Skor Simulasi TOPIK",
    minScore: 0,
    maxScore: 200,
    readinessPrefix: "Estimasi Level TOPIK",
    descriptionId:
      "Simulasi ujian Korea bertingkat: TOPIK I Dasar, TOPIK I–II Menengah (~습니다/아서), hingga TOPIK II Lanjut (level 5–6).",
    tierLabels: {
      kids: "TOPIK Kids · For Kids",
      beginner: "TOPIK I · Dasar",
      intermediate: "TOPIK I–II · Menengah",
      advanced: "TOPIK II · Lanjut",
      standard: "TOPIK I–II · Campuran Tes",
    },
  },
  zh: {
    examName: "HSK (Level 1–6) Proficiency",
    examShortName: "HSK",
    scaleLabel: "Estimasi Skor Simulasi HSK",
    minScore: 0,
    maxScore: 300,
    readinessPrefix: "Estimasi Level HSK",
    descriptionId:
      "Simulasi HSK dari kosakata dasar HSK 1–2, struktur praktis HSK 3–4, hingga chengyu & wacana HSK 5–6.",
    tierLabels: {
      kids: "HSK Kids · For Kids",
      beginner: "HSK 1–2 · Dasar",
      intermediate: "HSK 3–4 · Menengah",
      advanced: "HSK 5–6 · Lanjut",
      standard: "HSK 1–6 · Campuran Tes",
    },
  },
  fr: {
    examName: "DELF / DALF (CEFR A1–C2)",
    examShortName: "DELF / DALF",
    scaleLabel: "Estimasi Skor Simulasi DELF",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level DELF",
    descriptionId:
      "Simulasi DELF A1–A2 Dasar, DELF B1 Menengah, hingga DALF C1 Lanjut lengkap dengan analisis teks.",
    tierLabels: {
      kids: "DELF Kids · For Kids",
      beginner: "DELF A1 · Dasar",
      intermediate: "DELF B1 · Menengah",
      advanced: "DALF C1 · Lanjut",
      standard: "DELF/DALF · Campuran Tes",
    },
  },
  de: {
    examName: "Goethe-Zertifikat / TestDaF",
    examShortName: "Goethe",
    scaleLabel: "Estimasi Skor Simulasi Goethe",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level Goethe",
    descriptionId:
      "Latihan Goethe A1–A2 Dasar, B1–B2 Menengah, hingga TestDaF / C1 Lanjut dengan wacana kompleks.",
    tierLabels: {
      kids: "Goethe Kids · For Kids",
      beginner: "Goethe A1 · Dasar",
      intermediate: "Goethe B1 · Menengah",
      advanced: "TestDaF C1 · Lanjut",
      standard: "Goethe · Campuran Tes",
    },
  },
  es: {
    examName: "DELE (CEFR A1–C2)",
    examShortName: "DELE",
    scaleLabel: "Estimasi Skor Simulasi DELE",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level DELE",
    descriptionId:
      "Simulasi DELE A1 Dasar, DELE B1 Menengah, hingga DELE C1 Lanjut termasuk subjungtif dan wacana panjang.",
    tierLabels: {
      kids: "DELE Kids · For Kids",
      beginner: "DELE A1 · Dasar",
      intermediate: "DELE B1 · Menengah",
      advanced: "DELE C1 · Lanjut",
      standard: "DELE · Campuran Tes",
    },
  },
  it: {
    examName: "CILS / CELI (CEFR A1–C2)",
    examShortName: "CILS",
    scaleLabel: "Estimasi Skor Simulasi CILS",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CILS",
    descriptionId:
      "Latihan CILS bertingkat dari kosakata dasar hingga pemahaman teks kontekstual tingkat lanjut.",
    tierLabels: {
      kids: "CILS Kids · For Kids",
      beginner: "CILS A1 · Dasar",
      intermediate: "CILS B1 · Menengah",
      advanced: "CILS C1 · Lanjut",
      standard: "CILS · Campuran Tes",
    },
  },
  pt: {
    examName: "CELPE-Bras / CAPLE",
    examShortName: "CELPE-Bras",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Kesiapan CEFR",
    descriptionId:
      "Simulasi kosakata Portugis, struktur kalimat komunikatif, dan pemahaman teks bertingkat.",
    tierLabels: {
      kids: "CELPE Kids · For Kids",
      beginner: "CELPE A1 · Dasar",
      intermediate: "CELPE B1 · Menengah",
      advanced: "CELPE C1 · Lanjut",
      standard: "CELPE-Bras · Campuran Tes",
    },
  },
  ar: {
    examName: "ALPT / Arabic Proficiency",
    examShortName: "Arabic Prof.",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Latihan pengenalan kosakata Arab, struktur kalimat sopan, dan pemahaman teks profisiensi.",
    tierLabels: {
      kids: "Arabic Kids · For Kids",
      beginner: "Arabic A1 · Dasar",
      intermediate: "Arabic B1 · Menengah",
      advanced: "Arabic C1 · Lanjut",
      standard: "Arabic · Campuran Tes",
    },
  },
  ru: {
    examName: "TORFL (ТРКИ) Proficiency",
    examShortName: "TORFL",
    scaleLabel: "Estimasi Skor Simulasi TORFL",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level TORFL",
    descriptionId:
      "Simulasi Sirilik Rusia dari level Dasar hingga analisis wacana TORFL tingkat lanjut.",
    tierLabels: {
      kids: "TORFL Kids · For Kids",
      beginner: "TORFL A1 · Dasar",
      intermediate: "TORFL B1 · Menengah",
      advanced: "TORFL C1 · Lanjut",
      standard: "TORFL · Campuran Tes",
    },
  },
  nl: {
    examName: "CNaVT / NT2 Proficiency",
    examShortName: "NT2",
    scaleLabel: "Estimasi Skor Simulasi NT2",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level NT2",
    descriptionId:
      "Latihan NT2 Belanda bertingkat dari kata inti harian hingga bacaan kontekstual lanjut.",
    tierLabels: {
      kids: "NT2 Kids · For Kids",
      beginner: "NT2 A1 · Dasar",
      intermediate: "NT2 B1 · Menengah",
      advanced: "NT2 C1 · Lanjut",
      standard: "NT2 · Campuran Tes",
    },
  },
  id: {
    examName: "UKBI / BIPA Proficiency",
    examShortName: "UKBI",
    scaleLabel: "Estimasi Skor Simulasi UKBI",
    minScore: 250,
    maxScore: 900,
    readinessPrefix: "Estimasi Predikat UKBI",
    descriptionId:
      "Simulasi padanan kosakata, struktur kalimat efektif, dan pemahaman wacana UKBI/BIPA.",
    tierLabels: {
      kids: "BIPA Kids · For Kids",
      beginner: "BIPA A1 · Dasar",
      intermediate: "UKBI Madya · Menengah",
      advanced: "UKBI Unggul · Lanjut",
      standard: "UKBI · Campuran Tes",
    },
  },
  tr: {
    examName: "TÖMER Turkish Proficiency",
    examShortName: "TÖMER",
    scaleLabel: "Estimasi Skor Simulasi TÖMER",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level TÖMER",
    descriptionId:
      "Latihan TÖMER Turki bertingkat dari sapaan inti hingga struktur imbuhan dan wacana kompleks.",
    tierLabels: {
      kids: "TÖMER Kids · For Kids",
      beginner: "TÖMER A1 · Dasar",
      intermediate: "TÖMER B1 · Menengah",
      advanced: "TÖMER C1 · Lanjut",
      standard: "TÖMER · Campuran Tes",
    },
  },
};

export function getExamProfileForLanguage(
  language?: LanguageItem | null
): ExamProficiencyProfile {
  try {
    const code = (language?.code || "en").trim().toLowerCase();
    const mapped = EXAM_PROFILE_BY_LANG[code];
    if (mapped) return mapped;
    const langName = language?.name || "Target Language";
    const shortTag = `${langName.slice(0, 12)} CEFR`;
    return {
      examName: `${langName} Proficiency (CEFR A1–C2)`,
      examShortName: shortTag,
      scaleLabel: `Estimasi Skor Simulasi ${langName}`,
      minScore: 0,
      maxScore: 100,
      readinessPrefix: "Estimasi Kesiapan CEFR",
      descriptionId: `Latihan bertingkat bahasa ${langName} dari tingkat Dasar, Menengah, hingga Lanjut berbasis CEFR.`,
      tierLabels: {
        kids: `${langName} Kids · For Kids`,
        beginner: `CEFR A1 · Dasar`,
        intermediate: `CEFR B1 · Menengah`,
        advanced: `CEFR C1 · Lanjut`,
        standard: `CEFR A1–C1 · Campuran Tes`,
      },
    };
  } catch {
    return {
      examName: "Language Proficiency Practice",
      examShortName: "CEFR",
      scaleLabel: "Estimasi Skor Simulasi",
      minScore: 0,
      maxScore: 100,
      readinessPrefix: "Estimasi Kesiapan CEFR",
      descriptionId:
        "Latihan terpadu kosakata, struktur kalimat, dan pemahaman konteks komunikasi.",
      tierLabels: {
        kids: "Mode For Kids",
        beginner: "CEFR A1 · Dasar",
        intermediate: "CEFR B1 · Menengah",
        advanced: "CEFR C1 · Lanjut",
        standard: "Campuran Tes",
      },
    };
  }
}

export function resolveDefaultExamTrack(level?: DifficultyLevel): ExamTrackMode {
  if (
    level === "kids" ||
    level === "beginner" ||
    level === "intermediate" ||
    level === "advanced"
  ) {
    return level;
  }
  return "standard";
}

export function getRecommendedAudioRate(track: ExamTrackMode): number {
  if (track === "kids") return 0.84;
  if (track === "beginner") return 0.86;
  if (track === "intermediate") return 0.94;
  if (track === "advanced") return 1.0;
  return 0.92;
}

interface VocabCandidate {
  word: string;
  reading?: string;
  meaningId: string;
  emoji?: string;
  tipId?: string;
}

const KIDS_PACK_ITEMS: Array<{
  key: keyof KidsLangVocabPack;
  meaningId: string;
  emoji: string;
}> = [
  { key: "hello", meaningId: "Halo!", emoji: "👋" },
  { key: "goodMorning", meaningId: "Selamat pagi!", emoji: "🌅" },
  { key: "thankYou", meaningId: "Terima kasih!", emoji: "🙏" },
  { key: "red", meaningId: "Merah", emoji: "🔴" },
  { key: "blue", meaningId: "Biru", emoji: "🔵" },
  { key: "yellow", meaningId: "Kuning", emoji: "🟡" },
  { key: "green", meaningId: "Hijau", emoji: "🟢" },
  { key: "cat", meaningId: "Kucing", emoji: "🐱" },
  { key: "dog", meaningId: "Anjing", emoji: "🐶" },
  { key: "bird", meaningId: "Burung", emoji: "🐦" },
  { key: "fish", meaningId: "Ikan", emoji: "🐟" },
  { key: "apple", meaningId: "Apel", emoji: "🍎" },
  { key: "banana", meaningId: "Pisang", emoji: "🍌" },
  { key: "milk", meaningId: "Susu", emoji: "🥛" },
  { key: "sun", meaningId: "Matahari", emoji: "☀️" },
  { key: "star", meaningId: "Bintang", emoji: "⭐" },
];

const BASIC_VOCAB_ITEMS: Array<{
  key: keyof KidsLangVocabPack;
  meaningId: string;
}> = [
  { key: "hello", meaningId: "Halo" },
  { key: "goodMorning", meaningId: "Selamat pagi" },
  { key: "thankYou", meaningId: "Terima kasih" },
  { key: "sorry", meaningId: "Maaf" },
  { key: "bye", meaningId: "Sampai jumpa" },
  { key: "water", meaningId: "Air" },
  { key: "milk", meaningId: "Susu" },
  { key: "bread", meaningId: "Roti" },
  { key: "apple", meaningId: "Apel" },
  { key: "rice", meaningId: "Nasi" },
  { key: "book", meaningId: "Buku" },
  { key: "friend", meaningId: "Teman" },
  { key: "teacher", meaningId: "Guru" },
  { key: "howAreYou", meaningId: "Apa kabar?" },
];

function rotateList<T>(items: T[], offset: number): T[] {
  if (items.length <= 1) return items;
  const shift = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
}

function buildFourUniqueOptions(
  correctValue: string,
  distractorPool: string[],
  seed: number
): { options: string[]; correctIndex: number } {
  const cleanCorrect = correctValue.trim();
  const distractors: string[] = [];
  const seen = new Set<string>([cleanCorrect.toLowerCase()]);

  for (const candidate of rotateList(distractorPool, seed)) {
    const clean = (candidate || "").trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(clean);
    if (distractors.length >= 3) break;
  }

  const emergencyFillers = [
    "Ungkapan berbeda konteks",
    "Bentuk yang tidak sesuai situasi",
    "Arti alternatif lain",
  ];
  for (const filler of emergencyFillers) {
    if (distractors.length >= 3) break;
    if (!seen.has(filler.toLowerCase())) {
      seen.add(filler.toLowerCase());
      distractors.push(filler);
    }
  }

  const correctIndex = Math.abs(seed) % 4;
  const options = [...distractors.slice(0, 3)];
  options.splice(correctIndex, 0, cleanCorrect);
  return { options: options.slice(0, 4), correctIndex };
}

function collectBasicVocabPool(langCode: string): VocabCandidate[] {
  const pool: VocabCandidate[] = [];
  const seen = new Set<string>();

  const curatedFoundation = CURATED_BASIC_FOUNDATIONS[langCode];
  if (curatedFoundation?.words?.length) {
    for (const item of curatedFoundation.words) {
      const w = item.word?.trim();
      const m = item.meaningId?.trim();
      if (!w || !m || seen.has(w.toLowerCase())) continue;
      seen.add(w.toLowerCase());
      pool.push({
        word: w,
        reading: item.readingGuide,
        meaningId: m,
        tipId: item.usageTipId,
      });
    }
  }

  const kidsPack = KIDS_VOCAB_BY_LANG[langCode] || KIDS_VOCAB_BY_LANG.en;
  if (kidsPack) {
    for (const entry of BASIC_VOCAB_ITEMS) {
      const tuple = kidsPack[entry.key];
      if (!Array.isArray(tuple) || !tuple[0]) continue;
      const w = String(tuple[0]).trim();
      const r = tuple[1] ? String(tuple[1]).trim() : undefined;
      if (!w || seen.has(w.toLowerCase())) continue;
      seen.add(w.toLowerCase());
      pool.push({
        word: w,
        reading: r,
        meaningId: entry.meaningId,
      });
    }
  }

  return pool;
}

function collectExercisesStrict(
  langCode: string,
  level: DifficultyLevel
): ExerciseItem[] {
  const nodeIdsByLevel: Record<DifficultyLevel, string[]> = {
    kids: ["kids-u1-n1", "kids-u6-n1"],
    beginner: ["u1-n1", "u1-n3", "u2-n1", "u3-n1"],
    intermediate: ["int-u1-n1", "int-u2-n1", "int-u3-n1"],
    advanced: ["adv-u1-n1", "adv-u2-n1", "adv-u3-n1"],
  };

  const results: ExerciseItem[] = [];
  const seen = new Set<string>();
  for (const nodeId of nodeIdsByLevel[level] || []) {
    try {
      const items = getCuratedExercisesForLevel(langCode, nodeId, level);
      if (!items || !Array.isArray(items)) continue;
      for (const ex of items) {
        const t = ex.targetSentence?.trim();
        if (!t || seen.has(t.toLowerCase())) continue;
        seen.add(t.toLowerCase());
        results.push(ex);
      }
    } catch {
      // skip safely
    }
  }
  return results;
}

function mapCuratedBankItem(
  item: CuratedExamTierQuestion,
  tierTagId: string,
  rate: number
): ExamQuestionItem {
  return {
    id: item.id,
    skill: item.skill,
    skillLabelId: item.skillLabelId,
    tierTagId,
    contextBannerId: `${tierTagId} · ${item.subLabelId}`,
    promptId: item.promptId,
    targetStimulus: item.targetStimulus,
    readingPassage: item.readingPassage,
    romanization: item.romanization,
    recommendedRate: rate,
    options: [...item.options],
    correctIndex: item.correctIndex,
    explanationId: item.explanationId,
  };
}

function buildKidsExamQuestions(
  language: LanguageItem,
  profile: ExamProficiencyProfile,
  sessionSeed: number
): ExamQuestionItem[] {
  const langCode = language.code;
  const tierTag = profile.tierLabels.kids;
  const pack = getKidsVocabPack(langCode);
  const nums = getKidsNumbersList(langCode);
  const questions: ExamQuestionItem[] = [];

  const itemPool = rotateList(
    KIDS_PACK_ITEMS.map((entry) => {
      const tuple = pack[entry.key];
      return {
        word: tuple?.[0] || "",
        reading: tuple?.[1] || "",
        meaningId: entry.meaningId,
        emoji: entry.emoji,
      };
    }).filter((x) => Boolean(x.word)),
    sessionSeed * 2
  );

  const allMeanings = itemPool.map((x) => x.meaningId);
  const allWords = itemPool.map((x) => x.word);

  for (let i = 0; i < Math.min(6, itemPool.length); i++) {
    const it = itemPool[i];
    if (i % 2 === 0) {
      const { options, correctIndex } = buildFourUniqueOptions(
        it.meaningId,
        allMeanings,
        sessionSeed + i + 1
      );
      questions.push({
        id: `exam-kids-${langCode}-${sessionSeed}-${i}`,
        skill: "vocab",
        skillLabelId: "Kosakata Anak",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · Kata Ceria`,
        promptId: `Lihat gambar ${it.emoji} dan dengarkan suaranya! Apa arti kata "${it.word}"?`,
        targetStimulus: it.word,
        romanization: it.reading,
        emojiCue: it.emoji,
        recommendedRate: 0.84,
        options,
        correctIndex,
        explanationId: `${it.emoji} "${it.word}" (dibaca: ${it.reading}) artinya "${it.meaningId}". Hebat!`,
      });
    } else {
      const { options, correctIndex } = buildFourUniqueOptions(
        it.word,
        allWords,
        sessionSeed + i + 3
      );
      questions.push({
        id: `exam-kids-${langCode}-${sessionSeed}-${i}`,
        skill: "vocab",
        skillLabelId: "Tebak Gambar Anak",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · Warna & Benda`,
        promptId: `Manakah kata ${language.name} yang tepat untuk ${it.emoji} "${it.meaningId}"?`,
        emojiCue: it.emoji,
        recommendedRate: 0.84,
        options,
        correctIndex,
        explanationId: `Untuk ${it.emoji} "${it.meaningId}", kata yang benar adalah "${it.word}" (${it.reading}).`,
      });
    }
  }

  // Numbers 1-10 friendly check
  const indexedNums = nums.slice(0, 10).map((entry, idx) => ({
    n: idx + 1,
    word: entry[0],
    reading: entry[1],
  }));
  const pickedNums = rotateList(indexedNums, sessionSeed);
  const numMeanings = indexedNums.map((item) => `Angka ${item.n}`);
  for (let j = 0; j < Math.min(2, pickedNums.length); j++) {
    const num = pickedNums[j];
    const { options, correctIndex } = buildFourUniqueOptions(
      `Angka ${num.n}`,
      numMeanings,
      sessionSeed + j + 7
    );
    questions.push({
      id: `exam-kids-${langCode}-num-${sessionSeed}-${j}`,
      skill: "comprehension",
      skillLabelId: "Angka Mainan",
      tierTagId: tierTag,
      contextBannerId: `${tierTag} · Berhitung Ceria`,
      promptId: `Berapa angka untuk kata "${num.word}"?`,
      targetStimulus: num.word,
      romanization: num.reading,
      emojiCue: "🔢",
      recommendedRate: 0.84,
      options,
      correctIndex,
      explanationId: `"${num.word}" (${num.reading}) adalah Angka ${num.n}!`,
    });
  }

  return questions.slice(0, EXAM_SESSION_QUESTION_COUNT);
}

function buildBeginnerExamQuestions(
  language: LanguageItem,
  profile: ExamProficiencyProfile,
  sessionSeed: number
): ExamQuestionItem[] {
  const langCode = language.code;
  const tierTag = profile.tierLabels.beginner;
  const questions: ExamQuestionItem[] = [];

  // 1. Short daily basic vocab (1-2 words, slow & clear audio)
  const basicPool = rotateList(collectBasicVocabPool(langCode), sessionSeed * 2);
  const allMeanings = basicPool.map((v) => v.meaningId);
  const allWords = basicPool.map((v) => v.word);

  for (let i = 0; i < Math.min(3, basicPool.length); i++) {
    const item = basicPool[i];
    if (i % 2 === 0) {
      const { options, correctIndex } = buildFourUniqueOptions(
        item.meaningId,
        allMeanings,
        sessionSeed + i + 1
      );
      questions.push({
        id: `exam-beg-${langCode}-v-${sessionSeed}-${i}`,
        skill: "vocab",
        skillLabelId: "Kosakata Dasar",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · Kata Harian (1–2 Kata)`,
        promptId: `Apa arti kata dasar ${language.name} "${item.word}"?`,
        targetStimulus: item.word,
        romanization: item.reading,
        recommendedRate: 0.86,
        options,
        correctIndex,
        explanationId: item.tipId
          ? `"${item.word}" berarti "${item.meaningId}". ${item.tipId}`
          : `Kata dasar "${item.word}"${item.reading ? ` (${item.reading})` : ""} berarti "${item.meaningId}".`,
      });
    } else {
      const { options, correctIndex } = buildFourUniqueOptions(
        item.word,
        allWords,
        sessionSeed + i + 4
      );
      questions.push({
        id: `exam-beg-${langCode}-v-${sessionSeed}-${i}`,
        skill: "vocab",
        skillLabelId: "Kosakata Dasar",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · Padanan Kata Inti`,
        promptId: `Pilih kata ${language.name} yang berarti "${item.meaningId}":`,
        recommendedRate: 0.86,
        options,
        correctIndex,
        explanationId: `"${item.meaningId}" dalam bahasa ${language.name} adalah "${item.word}"${item.reading ? ` (${item.reading})` : ""}.`,
      });
    }
  }

  // 2. Short simple sentences (1-4 words) from beginner foundation / exercises
  const foundationSentences = CURATED_BASIC_FOUNDATIONS[langCode]?.sentences || [];
  const begExercises = collectExercisesStrict(langCode, "beginner");
  const allShortPrompts = [
    ...foundationSentences.map((s) => s.sentenceMeaningId),
    ...begExercises.map((e) => e.indonesianPrompt),
  ];
  const allShortTargets = [
    ...foundationSentences.map((s) => s.targetSentence),
    ...begExercises.map((e) => e.targetSentence),
  ];

  const shortList = rotateList(
    [
      ...foundationSentences.map((s) => ({
        target: s.targetSentence,
        reading: s.readingGuide,
        meaningId: s.sentenceMeaningId,
        note: `Kalimat pendek dasar (${s.targetSentence}) tersusun dari kata inti sehari-hari.`,
      })),
      ...begExercises.map((e) => ({
        target: e.targetSentence,
        reading: e.romanization,
        meaningId: e.indonesianPrompt,
        note: e.nativeNote || `Kalimat dasar: "${e.targetSentence}".`,
      })),
    ],
    sessionSeed
  );

  for (let i = 0; i < Math.min(3, shortList.length); i++) {
    const s = shortList[i];
    if (i % 2 === 0) {
      const { options, correctIndex } = buildFourUniqueOptions(
        s.meaningId,
        allShortPrompts,
        sessionSeed + i + 5
      );
      questions.push({
        id: `exam-beg-${langCode}-s-${sessionSeed}-${i}`,
        skill: "structure",
        skillLabelId: "Kalimat Pendek Dasar",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · Struktur Sederhana`,
        promptId: `Apa arti kalimat sederhana ${language.name} berikut?`,
        targetStimulus: s.target,
        romanization: s.reading,
        recommendedRate: 0.86,
        options,
        correctIndex,
        explanationId: s.note,
      });
    } else {
      const { options, correctIndex } = buildFourUniqueOptions(
        s.target,
        allShortTargets,
        sessionSeed + i + 6
      );
      questions.push({
        id: `exam-beg-${langCode}-s-${sessionSeed}-${i}`,
        skill: "structure",
        skillLabelId: "Kalimat Pendek Dasar",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · Sapaan & Permintaan`,
        promptId: `Pilih kalimat ${language.name} yang tepat untuk maksud: "${s.meaningId}"`,
        recommendedRate: 0.86,
        options,
        correctIndex,
        explanationId: s.note,
      });
    }
  }

  // 3. Opening greeting / Step 0 simple roleplay
  const rpCode = resolveRoleplayLanguageCode(langCode, language.name);
  const rpPack = ROLEPLAY_SCRIPTS[rpCode] || ROLEPLAY_SCRIPTS.en;
  const scenarios = rotateList(
    (["cafe", "friends", "market", "transit"] as const).map((id) => ({
      id,
      step: rpPack.scenarios[id].steps[0],
    })),
    sessionSeed
  );

  const step0Meanings = scenarios.map((sc) => sc.step.translationId);
  const step0Replies = scenarios.flatMap((sc) =>
    sc.step.options.map((o) => o.target)
  );

  for (const sc of scenarios) {
    if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
    const firstOpt = sc.step.options[0];
    if (questions.length % 2 === 0 && firstOpt) {
      const { options, correctIndex } = buildFourUniqueOptions(
        firstOpt.target,
        step0Replies,
        sessionSeed + questions.length + 2
      );
      questions.push({
        id: `exam-beg-${langCode}-c-${sessionSeed}-${sc.id}`,
        skill: "comprehension",
        skillLabelId: "Sapaan & Dialog Dasar",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · Interaksi Awal`,
        promptId: `Seseorang menyapa: "${sc.step.prompt}" (${sc.step.translationId}). Jawaban singkat mana yang tepat?`,
        targetStimulus: sc.step.prompt,
        recommendedRate: 0.86,
        options,
        correctIndex,
        explanationId: `Jawaban dasar yang tepat adalah "${firstOpt.target}" (${firstOpt.indonesian}).`,
      });
    } else {
      const { options, correctIndex } = buildFourUniqueOptions(
        sc.step.translationId,
        step0Meanings,
        sessionSeed + questions.length + 3
      );
      questions.push({
        id: `exam-beg-${langCode}-c-${sessionSeed}-${sc.id}`,
        skill: "comprehension",
        skillLabelId: "Sapaan & Dialog Dasar",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · Pemahaman Sapaan`,
        promptId: `Apa arti sapaan pembuka berikut dalam bahasa ${language.name}?`,
        targetStimulus: sc.step.prompt,
        recommendedRate: 0.86,
        options,
        correctIndex,
        explanationId: `"${sc.step.prompt}" berarti "${sc.step.translationId}".`,
      });
    }
  }

  // 4. Top up cleanly up to 8 using remaining basicPool vocabulary (never overlaps Intermediate/Advanced)
  for (let i = 3; i < basicPool.length && questions.length < EXAM_SESSION_QUESTION_COUNT; i++) {
    const item = basicPool[i];
    if (questions.some((q) => q.targetStimulus === item.word)) continue;
    const { options, correctIndex } = buildFourUniqueOptions(
      item.meaningId,
      allMeanings,
      sessionSeed + i + 11
    );
    questions.push({
      id: `exam-beg-${langCode}-vextra-${sessionSeed}-${i}`,
      skill: "vocab",
      skillLabelId: "Kosakata Dasar",
      tierTagId: tierTag,
      contextBannerId: `${tierTag} · Kosakata Inti`,
      promptId: `Apa arti kata dasar ${language.name} "${item.word}"?`,
      targetStimulus: item.word,
      romanization: item.reading,
      recommendedRate: 0.86,
      options,
      correctIndex,
      explanationId: item.tipId
        ? `"${item.word}" berarti "${item.meaningId}". ${item.tipId}`
        : `Kata dasar "${item.word}"${item.reading ? ` (${item.reading})` : ""} berarti "${item.meaningId}".`,
    });
  }

  return questions.slice(0, EXAM_SESSION_QUESTION_COUNT);
}

function buildIntermediateExamQuestions(
  language: LanguageItem,
  profile: ExamProficiencyProfile,
  sessionSeed: number
): ExamQuestionItem[] {
  const langCode = language.code;
  const tierTag = profile.tierLabels.intermediate;
  const questions: ExamQuestionItem[] = [];

  // 1. Prioritize rich curated Intermediate bank (zero beginner 1-word greetings!)
  const curated = CURATED_INTERMEDIATE_EXAM_BANK[langCode];
  if (curated && curated.length > 0) {
    const rotated = rotateList(curated, sessionSeed);
    for (const item of rotated) {
      if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
      questions.push(mapCuratedBankItem(item, tierTag, 0.94));
    }
  }

  // 2. For any remaining slots (or the 40 other languages), use Intermediate exercises + 2-3 line scenario dialogues
  if (questions.length < EXAM_SESSION_QUESTION_COUNT) {
    const intExercises = rotateList(
      collectExercisesStrict(langCode, "intermediate"),
      sessionSeed
    );
    const intTargets = intExercises.map((e) => e.targetSentence);
    const intPrompts = intExercises.map((e) => e.indonesianPrompt);

    for (let i = 0; i < intExercises.length; i++) {
      if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
      const ex = intExercises[i];
      if (i % 2 === 0) {
        const { options, correctIndex } = buildFourUniqueOptions(
          ex.targetSentence,
          intTargets,
          sessionSeed + i + 2
        );
        questions.push({
          id: `exam-int-${langCode}-ex-${sessionSeed}-${i}`,
          skill: "structure",
          skillLabelId: "Tata Bahasa Praktis",
          tierTagId: tierTag,
          contextBannerId: `${tierTag} · Kalimat Majemuk & Konjungsi`,
          promptId: `Pilih kalimat ${language.name} level menengah yang paling akurat untuk situasi: "${ex.indonesianPrompt}"`,
          recommendedRate: 0.94,
          options,
          correctIndex,
          explanationId:
            ex.nativeNote ||
            `Struktur menengah yang tepat adalah "${ex.targetSentence}".`,
        });
      } else {
        const { options, correctIndex } = buildFourUniqueOptions(
          ex.indonesianPrompt,
          intPrompts,
          sessionSeed + i + 4
        );
        questions.push({
          id: `exam-int-${langCode}-ex-${sessionSeed}-${i}`,
          skill: "vocab",
          skillLabelId: "Kosakata & Ungkapan",
          tierTagId: tierTag,
          contextBannerId: `${tierTag} · Makna Kalimat Praktis`,
          promptId: `Perhatikan kalimat ${language.name} berikut. Apa maksud tepatnya dalam situasi harian/kerja?`,
          targetStimulus: ex.targetSentence,
          romanization: ex.romanization,
          recommendedRate: 0.94,
          options,
          correctIndex,
          explanationId:
            ex.nativeNote ||
            `"${ex.targetSentence}" berarti "${ex.indonesianPrompt}".`,
        });
      }
    }
  }

  // 3. Build 2-3 line short dialogue reading passages from ROLEPLAY_SCRIPTS steps 1 & 2 (no basic step 0!)
  if (questions.length < EXAM_SESSION_QUESTION_COUNT) {
    const rpCode = resolveRoleplayLanguageCode(langCode, language.name);
    const rpPack = ROLEPLAY_SCRIPTS[rpCode] || ROLEPLAY_SCRIPTS.en;
    const scenarioDefs = rotateList(
      [
        { id: "cafe" as const, title: "Situasi Layanan Kafe (2–3 Baris)" },
        { id: "transit" as const, title: "Situasi Jadwal & Transportasi (2–3 Baris)" },
        { id: "market" as const, title: "Situasi Negosiasi & Belanja (2–3 Baris)" },
        { id: "friends" as const, title: "Situasi Percakapan Rekan (2–3 Baris)" },
      ],
      sessionSeed
    );

    const allMidReplies = scenarioDefs.flatMap((sc) =>
      (rpPack.scenarios[sc.id]?.steps || []).flatMap((st) =>
        st.options.map((o) => o.target)
      )
    );
    const allMidMeanings = scenarioDefs.flatMap((sc) =>
      (rpPack.scenarios[sc.id]?.steps || []).flatMap((st) => [
        st.translationId,
        ...st.options.map((o) => o.indonesian),
      ])
    );

    for (let sIdx = 0; sIdx < scenarioDefs.length; sIdx++) {
      if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
      const sc = scenarioDefs[sIdx];
      const steps = rpPack.scenarios[sc.id]?.steps;
      if (!steps || steps.length < 3) continue;

      const s1 = steps[1];
      const s1Opt = s1.options[Math.min(1, s1.options.length - 1)] || s1.options[0];
      const s2 = steps[2];
      const s2Opt = s2.options[Math.min(1, s2.options.length - 1)] || s2.options[0];
      if (!s1Opt || !s2Opt) continue;

      const passage = `${rpPack.tutorName}: ${s1.prompt}\nA: ${s1Opt.target}\n${rpPack.tutorName}: ${s2.prompt}`;

      if (sIdx % 2 === 0) {
        const { options, correctIndex } = buildFourUniqueOptions(
          s2Opt.target,
          allMidReplies,
          sessionSeed + sIdx + 9
        );
        questions.push({
          id: `exam-int-${langCode}-read-${sessionSeed}-${sc.id}`,
          skill: "comprehension",
          skillLabelId: "Bacaan & Dialog Menengah",
          tierTagId: tierTag,
          contextBannerId: `${tierTag} · ${sc.title}`,
          readingPassage: passage,
          promptId: `Berdasarkan dialog 3 baris di atas, lanjutan respons paling alami untuk menanggapi pertanyaan terakhir adalah...`,
          recommendedRate: 0.94,
          options,
          correctIndex,
          explanationId: `Pada level menengah, respons "${s2Opt.target}" (${s2Opt.indonesian}) menjawab pertanyaan "${s2.prompt}" secara runtut.`,
        });
      } else {
        const { options, correctIndex } = buildFourUniqueOptions(
          s2.translationId,
          allMidMeanings,
          sessionSeed + sIdx + 12
        );
        questions.push({
          id: `exam-int-${langCode}-read-${sessionSeed}-${sc.id}`,
          skill: "comprehension",
          skillLabelId: "Bacaan & Dialog Menengah",
          tierTagId: tierTag,
          contextBannerId: `${tierTag} · ${sc.title}`,
          readingPassage: passage,
          promptId: `Apa inti pertanyaan terakhir yang diajukan ${rpPack.tutorName} pada dialog di atas?`,
          recommendedRate: 0.94,
          options,
          correctIndex,
          explanationId: `"${s2.prompt}" dalam konteks dialog tersebut menanyakan: "${s2.translationId}".`,
        });
      }
    }

    // 4. Practical mid-tier sentence structure & expression choices from steps[1..2].options[1]
    if (questions.length < EXAM_SESSION_QUESTION_COUNT) {
      const midCandidates = scenarioDefs.flatMap((sc) => {
        const steps = rpPack.scenarios[sc.id]?.steps || [];
        return [1, 2]
          .map((stepIdx) => {
            const st = steps[stepIdx];
            const midOpt = st?.options?.[Math.min(1, (st?.options?.length || 1) - 1)];
            if (!st || !midOpt) return null;
            return {
              scId: sc.id,
              stepIdx,
              contextPrompt: st.translationId,
              target: midOpt.target,
              indonesian: midOpt.indonesian,
              ackId: midOpt.ackId,
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x));
      });

      const rotatedMid = rotateList(midCandidates, sessionSeed + 1);
      const allMidTargets = rotatedMid.map((m) => m.target);
      const allMidIndo = rotatedMid.map((m) => m.indonesian);
      const usedMidTargets = new Set(
        questions.map((q) => q.targetStimulus).filter(Boolean)
      );

      for (let mIdx = 0; mIdx < rotatedMid.length; mIdx++) {
        if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
        const cand = rotatedMid[mIdx];
        if (usedMidTargets.has(cand.target)) continue;
        usedMidTargets.add(cand.target);

        if (mIdx % 2 === 0) {
          const { options, correctIndex } = buildFourUniqueOptions(
            cand.indonesian,
            allMidIndo,
            sessionSeed + mIdx + 17
          );
          questions.push({
            id: `exam-int-${langCode}-prac-${sessionSeed}-${cand.scId}-${cand.stepIdx}`,
            skill: "vocab",
            skillLabelId: "Ungkapan Praktis Menengah",
            tierTagId: tierTag,
            contextBannerId: `${tierTag} · Situasi Harian & Kerja`,
            promptId: `Dalam percakapan menanggapi "${cand.contextPrompt}", apa arti kalimat sopan ${language.name} berikut?`,
            targetStimulus: cand.target,
            recommendedRate: 0.94,
            options,
            correctIndex,
            explanationId: `"${cand.target}" berarti "${cand.indonesian}". ${cand.ackId}`,
          });
        } else {
          const { options, correctIndex } = buildFourUniqueOptions(
            cand.target,
            allMidTargets,
            sessionSeed + mIdx + 21
          );
          questions.push({
            id: `exam-int-${langCode}-prac-${sessionSeed}-${cand.scId}-${cand.stepIdx}`,
            skill: "structure",
            skillLabelId: "Tata Bahasa Praktis",
            tierTagId: tierTag,
            contextBannerId: `${tierTag} · Susunan Kalimat Sopan`,
            promptId: `Untuk menanggapi "${cand.contextPrompt}", pilih kalimat ${language.name} tingkat menengah yang paling tepat untuk maksud: "${cand.indonesian}"`,
            recommendedRate: 0.94,
            options,
            correctIndex,
            explanationId: `Respons praktis dan sopan untuk maksud tersebut adalah "${cand.target}".`,
          });
        }
      }
    }
  }

  return questions.slice(0, EXAM_SESSION_QUESTION_COUNT);
}

function buildAdvancedExamQuestions(
  language: LanguageItem,
  profile: ExamProficiencyProfile,
  sessionSeed: number
): ExamQuestionItem[] {
  const langCode = language.code;
  const tierTag = profile.tierLabels.advanced;
  const questions: ExamQuestionItem[] = [];

  // 1. Prioritize rich curated Advanced bank (idioms, proverbs, 4-6 line analytical passages!)
  const curated = CURATED_ADVANCED_EXAM_BANK[langCode];
  if (curated && curated.length > 0) {
    const rotated = rotateList(curated, sessionSeed);
    for (const item of rotated) {
      if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
      questions.push(mapCuratedBankItem(item, tierTag, 1.0));
    }
  }

  // 2. Advanced curated sentences & idiomatic register exercises
  if (questions.length < EXAM_SESSION_QUESTION_COUNT) {
    const advExercises = rotateList(
      collectExercisesStrict(langCode, "advanced"),
      sessionSeed
    );
    const advTargets = advExercises.map((e) => e.targetSentence);
    const advPrompts = advExercises.map((e) => e.indonesianPrompt);

    for (let i = 0; i < advExercises.length; i++) {
      if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
      const ex = advExercises[i];
      if (i % 2 === 0) {
        const { options, correctIndex } = buildFourUniqueOptions(
          ex.targetSentence,
          advTargets,
          sessionSeed + i + 3
        );
        questions.push({
          id: `exam-adv-${langCode}-ex-${sessionSeed}-${i}`,
          skill: "structure",
          skillLabelId: "Struktur & Register Lanjut",
          tierTagId: tierTag,
          contextBannerId: `${tierTag} · Kalimat Kompleks & Nuansa`,
          promptId: `Pilih rumusan kalimat ${language.name} tingkat lanjut yang paling tepat dan diplomatis untuk gagasan: "${ex.indonesianPrompt}"`,
          recommendedRate: 1.0,
          options,
          correctIndex,
          explanationId:
            ex.nativeNote ||
            `Kalimat tingkat lanjut "${ex.targetSentence}" menyusun argumen dengan register dan struktur matang.`,
        });
      } else {
        const { options, correctIndex } = buildFourUniqueOptions(
          ex.indonesianPrompt,
          advPrompts,
          sessionSeed + i + 6
        );
        questions.push({
          id: `exam-adv-${langCode}-ex-${sessionSeed}-${i}`,
          skill: "vocab",
          skillLabelId: "Nuansa & Idiom Lanjut",
          tierTagId: tierTag,
          contextBannerId: `${tierTag} · Analisis Ungkapan`,
          promptId: `Apa makna implisit dari kalimat tingkat lanjut ${language.name} berikut?`,
          targetStimulus: ex.targetSentence,
          romanization: ex.romanization,
          recommendedRate: 1.0,
          options,
          correctIndex,
          explanationId:
            ex.nativeNote ||
            `Kalimat tersebut mengungkapkan bahwa "${ex.indonesianPrompt}".`,
        });
      }
    }
  }

  // 3. Build 4-6 line full-context analytical reading passages across all 4 scenarios for ALL 44 languages
  if (questions.length < EXAM_SESSION_QUESTION_COUNT) {
    const rpCode = resolveRoleplayLanguageCode(langCode, language.name);
    const rpPack = ROLEPLAY_SCRIPTS[rpCode] || ROLEPLAY_SCRIPTS.en;
    const scenarioList = rotateList(
      [
        { id: "transit" as const, topic: "Wacana Logistik & Solusi Keterlambatan (4–6 Baris)" },
        { id: "market" as const, topic: "Wacana Negosiasi & Evaluasi Nilai (4–6 Baris)" },
        { id: "friends" as const, topic: "Wacana Diskusi Opini & Sudut Pandang (4–6 Baris)" },
        { id: "cafe" as const, topic: "Wacana Layanan & Preferensi Kompleks (4–6 Baris)" },
      ],
      sessionSeed
    );

    const allConclusions = scenarioList.flatMap((sc) =>
      (rpPack.scenarios[sc.id]?.steps || []).flatMap((st) => [
        st.translationId,
        ...st.options.map((o) => o.ackId),
      ])
    );

    for (let idx = 0; idx < scenarioList.length; idx++) {
      if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
      const sc = scenarioList[idx];
      const steps = rpPack.scenarios[sc.id]?.steps;
      if (!steps || steps.length < 4) continue;

      const opt0 = steps[0].options[steps[0].options.length - 1];
      const opt1 = steps[1].options[steps[1].options.length - 1];
      const opt2 = steps[2].options[steps[2].options.length - 1];
      if (!opt0 || !opt1 || !opt2) continue;

      const longPassage = [
        `${rpPack.tutorName}: ${steps[0].prompt}`,
        `Pembicara: ${opt0.target}`,
        `${rpPack.tutorName}: ${steps[1].prompt}`,
        `Pembicara: ${opt1.target}`,
        `${rpPack.tutorName}: ${steps[2].prompt}`,
        `Pembicara: ${opt2.target}`,
      ].join("\n");

      const correctInference = `${opt1.indonesian} — kemudian disepakati dengan "${opt2.indonesian}"`;
      const { options, correctIndex } = buildFourUniqueOptions(
        correctInference,
        allConclusions,
        sessionSeed + idx + 15
      );

      questions.push({
        id: `exam-adv-${langCode}-passage-${sessionSeed}-${sc.id}`,
        skill: "comprehension",
        skillLabelId: "Analisis Wacana Panjang",
        tierTagId: tierTag,
        contextBannerId: `${tierTag} · ${sc.topic}`,
        readingPassage: longPassage,
        promptId: `Cermati alur percakapan 6 baris di atas. Bagaimana perkembangan keputusan pembicara dari awal hingga akhir?`,
        recommendedRate: 1.0,
        options,
        correctIndex,
        explanationId: `Pada level lanjut, penting melacak perubahan fokus wacana: awalnya "${opt1.indonesian}", lalu ditutup dengan "${opt2.indonesian}".`,
      });
    }

    // 4. High-register & diplomatic closure questions (steps[3] & options[2]) so ALL 44 languages hit 8 distinct Advanced questions
    if (questions.length < EXAM_SESSION_QUESTION_COUNT) {
      const advCandidates = scenarioList.flatMap((sc) => {
        const steps = rpPack.scenarios[sc.id]?.steps || [];
        return [2, 3]
          .map((stepIdx) => {
            const st = steps[stepIdx];
            const highOpt = st?.options?.[st.options.length - 1];
            if (!st || !highOpt) return null;
            return {
              scId: sc.id,
              stepIdx,
              contextPrompt: st.translationId,
              target: highOpt.target,
              indonesian: highOpt.indonesian,
              ackId: highOpt.ackId,
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x));
      });

      const rotatedAdv = rotateList(advCandidates, sessionSeed + 3);
      const allAdvTargets = rotatedAdv.map((a) => a.target);
      const allAdvIndo = rotatedAdv.map((a) => a.indonesian);
      const usedAdvTargets = new Set(
        questions.map((q) => q.targetStimulus).filter(Boolean)
      );

      for (let aIdx = 0; aIdx < rotatedAdv.length; aIdx++) {
        if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
        const cand = rotatedAdv[aIdx];
        if (usedAdvTargets.has(cand.target)) continue;
        usedAdvTargets.add(cand.target);

        if (aIdx % 2 === 0) {
          const { options, correctIndex } = buildFourUniqueOptions(
            cand.target,
            allAdvTargets,
            sessionSeed + aIdx + 23
          );
          questions.push({
            id: `exam-adv-${langCode}-reg-${sessionSeed}-${cand.scId}-${cand.stepIdx}`,
            skill: "structure",
            skillLabelId: "Register & Retorika Lanjut",
            tierTagId: tierTag,
            contextBannerId: `${tierTag} · Negosiasi & Penutupan`,
            promptId: `Menghadapi pernyataan kompleks "${cand.contextPrompt}", rumusan kalimat ${language.name} paling bernuansa & meyakinkan untuk maksud "${cand.indonesian}" adalah...`,
            recommendedRate: 1.0,
            options,
            correctIndex,
            explanationId: `Pada tingkat lanjut, kalimat "${cand.target}" menyampaikan maksud secara utuh dan bernuansa alami. ${cand.ackId}`,
          });
        } else {
          const { options, correctIndex } = buildFourUniqueOptions(
            cand.indonesian,
            allAdvIndo,
            sessionSeed + aIdx + 29
          );
          questions.push({
            id: `exam-adv-${langCode}-reg-${sessionSeed}-${cand.scId}-${cand.stepIdx}`,
            skill: "vocab",
            skillLabelId: "Nuansa & Makna Lanjut",
            tierTagId: tierTag,
            contextBannerId: `${tierTag} · Analisis Register`,
            promptId: `Analisis kalimat ${language.name} bernuansa lanjut berikut. Makna komunikatif paling tepat adalah...`,
            targetStimulus: cand.target,
            recommendedRate: 1.0,
            options,
            correctIndex,
            explanationId: `Ungkapan tingkat lanjut "${cand.target}" menyampaikan: "${cand.indonesian}".`,
          });
        }
      }
    }
  }

  return questions.slice(0, EXAM_SESSION_QUESTION_COUNT);
}

export function buildExamPracticeSession(
  language?: LanguageItem | null,
  track: ExamTrackMode = "standard",
  sessionSeed = 0
): ExamQuestionItem[] {
  try {
    const safeLang: LanguageItem = language || {
      code: "en",
      speechLang: "en-US",
      name: "English",
      nativeName: "English",
      flag: "🇺🇸",
      region: "Global",
      greeting: "Hey there! How's your day going?",
      greetingId: "Hai! Gimana harimu sejauh ini?",
    };

    const profile = getExamProfileForLanguage(safeLang);

    if (track === "kids") {
      const kidsQs = buildKidsExamQuestions(safeLang, profile, sessionSeed);
      if (kidsQs.length > 0) return kidsQs;
    }

    if (track === "beginner") {
      const begQs = buildBeginnerExamQuestions(safeLang, profile, sessionSeed);
      if (begQs.length > 0) return begQs;
    }

    if (track === "intermediate") {
      const intQs = buildIntermediateExamQuestions(safeLang, profile, sessionSeed);
      if (intQs.length > 0) return intQs;
    }

    if (track === "advanced") {
      const advQs = buildAdvancedExamQuestions(safeLang, profile, sessionSeed);
      if (advQs.length > 0) return advQs;
    }

    // "standard" (Campuran Tes): Proportional Full Exam Mix = 2 Dasar + 3 Menengah + 3 Lanjut
    const begPool = buildBeginnerExamQuestions(safeLang, profile, sessionSeed);
    const intPool = buildIntermediateExamQuestions(safeLang, profile, sessionSeed);
    const advPool = buildAdvancedExamQuestions(safeLang, profile, sessionSeed);

    const mixed: ExamQuestionItem[] = [];
    const usedIds = new Set<string>();
    const pushUnique = (list: ExamQuestionItem[], maxCount: number) => {
      let added = 0;
      for (const q of list) {
        if (added >= maxCount) break;
        if (usedIds.has(q.id)) continue;
        usedIds.add(q.id);
        mixed.push(q);
        added += 1;
      }
    };

    pushUnique(begPool, 2);
    pushUnique(intPool, 3);
    pushUnique(advPool, 3);

    // Top up safely up to 8 if any pool was shorter
    for (const q of [...intPool, ...advPool, ...begPool]) {
      if (mixed.length >= EXAM_SESSION_QUESTION_COUNT) break;
      if (!usedIds.has(q.id)) {
        usedIds.add(q.id);
        mixed.push(q);
      }
    }

    if (mixed.length > 0) {
      return mixed.slice(0, EXAM_SESSION_QUESTION_COUNT);
    }

    return buildEmergencyFallbackQuestions(safeLang);
  } catch {
    return buildEmergencyFallbackQuestions(language);
  }
}

function buildEmergencyFallbackQuestions(
  language?: LanguageItem | null
): ExamQuestionItem[] {
  const langName = language?.name || "Target Language";
  const greeting = language?.greeting || "Hello!";
  const greetingId = language?.greetingId || "Halo! Apa kabar?";
  return [
    {
      id: "exam-fallback-1",
      skill: "comprehension",
      skillLabelId: "Pemahaman Konteks",
      tierTagId: `${langName} Practice`,
      contextBannerId: `${langName} Proficiency Practice`,
      promptId: `Apa arti sapaan "${greeting}" dalam bahasa ${langName}?`,
      targetStimulus: greeting,
      recommendedRate: 0.9,
      options: [
        greetingId,
        "Saya harus pergi sekarang.",
        "Di mana letak stasiun terdekat?",
        "Maaf, saya tidak mengerti.",
      ],
      correctIndex: 0,
      explanationId: `"${greeting}" adalah sapaan hangat yang berarti "${greetingId}".`,
    },
    {
      id: "exam-fallback-2",
      skill: "structure",
      skillLabelId: "Struktur & Kalimat",
      tierTagId: `${langName} Practice`,
      contextBannerId: `${langName} Proficiency Practice`,
      promptId: `Saat menghadapi situasi resmi dalam ujian bahasa ${langName}, strategi komunikasi yang paling tepat adalah...`,
      recommendedRate: 0.9,
      options: [
        "Memakai ungkapan sopan, jelas, dan sesuai konteks lawan bicara",
        "Menggunakan satu kata acak tanpa subjek",
        "Mengulang sapaan berulang kali tanpa menjawab inti pertanyaan",
        "Mengabaikan konteks tempat dan waktu percakapan",
      ],
      correctIndex: 0,
      explanationId:
        "Ketepatan register (sopan vs santai) dan kejelasan konteks merupakan indikator utama penilaian profisiensi.",
    },
  ];
}

export function calculateExamScoreSimulation(params: {
  language?: LanguageItem | null;
  questions: ExamQuestionItem[];
  answers: Array<number | null>;
  track: ExamTrackMode;
}): ExamScoreSimulationResult {
  const safeLang = params.language || null;
  const profile = getExamProfileForLanguage(safeLang);
  const trackLabelId = profile.tierLabels[params.track] || profile.tierLabels.standard;

  try {
    const totalQuestions = Math.max(1, params.questions.length);
    let correctCount = 0;

    const skillTally: Record<
      ExamSkillKey,
      { labelId: string; correct: number; total: number }
    > = {
      vocab: { labelId: "Kosakata & Makna", correct: 0, total: 0 },
      structure: { labelId: "Struktur & Tata Bahasa", correct: 0, total: 0 },
      comprehension: { labelId: "Pemahaman Konteks & Bacaan", correct: 0, total: 0 },
    };

    params.questions.forEach((q, idx) => {
      const selected = params.answers[idx];
      const isCorrect = typeof selected === "number" && selected === q.correctIndex;
      if (isCorrect) {
        correctCount += 1;
      }
      const bucket = skillTally[q.skill];
      if (bucket) {
        bucket.total += 1;
        if (isCorrect) bucket.correct += 1;
      }
    });

    const accuracyPercent = Math.round((correctCount / totalQuestions) * 100);

    // Calibrated band boundaries per difficulty tier so Beginner vs Intermediate vs Advanced differ realistically!
    const bandByTrack: Record<ExamTrackMode, { floorFactor: number; ceilingFactor: number }> = {
      kids: { floorFactor: 0.05, ceilingFactor: 0.55 },
      beginner: { floorFactor: 0.08, ceilingFactor: 0.62 },
      intermediate: { floorFactor: 0.25, ceilingFactor: 0.84 },
      advanced: { floorFactor: 0.42, ceilingFactor: 0.98 },
      standard: { floorFactor: 0.12, ceilingFactor: 0.93 },
    };

    const { floorFactor, ceilingFactor } = bandByTrack[params.track] || bandByTrack.standard;
    const span = Math.max(1, profile.maxScore - profile.minScore);
    const scaledRatio =
      accuracyPercent === 0
        ? 0
        : floorFactor + (ceilingFactor - floorFactor) * (accuracyPercent / 100);

    const estimatedScore = Math.round(
      Math.min(profile.maxScore, Math.max(profile.minScore, profile.minScore + span * scaledRatio))
    );
    const estimatedScoreFormatted = `${estimatedScore} / ${profile.maxScore}`;

    const cefrEstimate: "A1" | "A2" | "B1" | "B2" | "C1" =
      params.track === "kids"
        ? "A1"
        : params.track === "beginner"
          ? accuracyPercent >= 80
            ? "A2"
            : "A1"
          : params.track === "intermediate"
            ? accuracyPercent >= 85
              ? "B2"
              : accuracyPercent >= 55
                ? "B1"
                : "A2"
            : params.track === "advanced"
              ? accuracyPercent >= 75
                ? "C1"
                : accuracyPercent >= 50
                  ? "B2"
                  : "B1"
              : accuracyPercent >= 88
                ? "B2"
                : accuracyPercent >= 65
                  ? "B1"
                  : accuracyPercent >= 45
                    ? "A2"
                    : "A1";

    const code = (safeLang?.code || "en").trim().toLowerCase();
    let readinessLabelId = `${profile.readinessPrefix}: Setara CEFR ${cefrEstimate}`;
    if (params.track === "kids") {
      readinessLabelId = `Mode For Kids · Penguasaan Anak (${accuracyPercent}% · Dasar CEFR A1)`;
    } else if (code === "ja") {
      const jlptTier =
        params.track === "beginner"
          ? "JLPT N5"
          : params.track === "intermediate"
            ? accuracyPercent >= 80
              ? "JLPT N3"
              : "JLPT N4"
            : params.track === "advanced"
              ? accuracyPercent >= 75
                ? "JLPT N1"
                : "JLPT N2"
              : accuracyPercent >= 85
                ? "JLPT N3–N2"
                : accuracyPercent >= 60
                  ? "JLPT N4"
                  : "JLPT N5";
      readinessLabelId = `${profile.readinessPrefix}: ${jlptTier} (CEFR ${cefrEstimate})`;
    } else if (code === "ko") {
      const topikTier =
        params.track === "beginner"
          ? accuracyPercent >= 75
            ? "TOPIK I (Level 2)"
            : "TOPIK I (Level 1)"
          : params.track === "intermediate"
            ? accuracyPercent >= 80
              ? "TOPIK II (Level 4)"
              : "TOPIK II (Level 3)"
            : params.track === "advanced"
              ? accuracyPercent >= 75
                ? "TOPIK II (Level 6)"
                : "TOPIK II (Level 5)"
              : accuracyPercent >= 85
                ? "TOPIK II (Level 4–5)"
                : accuracyPercent >= 60
                  ? "TOPIK I–II (Level 2–3)"
                  : "TOPIK I (Level 1)";
      readinessLabelId = `${profile.readinessPrefix}: ${topikTier} (CEFR ${cefrEstimate})`;
    } else if (code === "zh") {
      const hskTier =
        params.track === "beginner"
          ? "HSK 1–2"
          : params.track === "intermediate"
            ? "HSK 3–4"
            : params.track === "advanced"
              ? "HSK 5–6"
              : accuracyPercent >= 80
                ? "HSK 4–5"
                : "HSK 2–3";
      readinessLabelId = `${profile.readinessPrefix}: ${hskTier} (CEFR ${cefrEstimate})`;
    } else if (code === "en") {
      readinessLabelId = `Estimasi Kesiapan TOEFL ${
        params.track === "advanced" ? "Lanjut" : params.track === "intermediate" ? "Menengah" : "Dasar"
      } · Setara CEFR ${cefrEstimate}`;
    }

    const weakest = (Object.entries(skillTally) as Array<
      [ExamSkillKey, { labelId: string; correct: number; total: number }]
    >)
      .filter(([, v]) => v.total > 0)
      .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0];

    const evaluationSummaryId =
      accuracyPercent >= 85
        ? `Performa ${trackLabelId} sangat kuat (${correctCount}/${totalQuestions} benar, akurasi ${accuracyPercent}%). Penguasaan materi ${safeLang?.name || ""} pada tingkat ini sudah matang.`
        : accuracyPercent >= 60
          ? `Performa ${trackLabelId} cukup solid (${correctCount}/${totalQuestions} benar, akurasi ${accuracyPercent}%). Tinggal pertajam bagian ${weakest ? weakest[1].labelId.toLowerCase() : "pemahaman konteks"}.`
          : `Fondasi ${trackLabelId} sedang dibangun (${correctCount}/${totalQuestions} benar, akurasi ${accuracyPercent}%). Perkuat bagian ${weakest ? weakest[1].labelId.toLowerCase() : "kosakata inti"} agar skor simulasi naik signifikan.`;

    const nextLevelAdviceId =
      accuracyPercent >= 85
        ? params.track === "kids"
          ? "Saran: Coba tingkat Dasar atau lanjutkan unit ceria For Kids di halaman utama!"
          : params.track === "beginner"
            ? "Saran: Kamu sudah siap naik ke level Menengah untuk melatih kalimat majemuk dan dialog kerja!"
            : params.track === "intermediate"
              ? "Saran: Lanjutkan ke level Lanjut untuk menaklukkan idiom, berita, dan bacaan analitis panjang!"
              : "Saran: Pertahankan penguasaan tingkat tinggi dengan mencoba Campuran Tes atau debat di AI Tutor!"
        : accuracyPercent >= 60
          ? "Saran: Ulangi satu sesi lagi pada level ini hingga akurasi ≥ 85% sebelum naik tingkat."
          : "Saran: Tinjau kosakata & pola kalimat level terkait di Journey atau Video Lessons, lalu ulangi simulasi.";

    const skillBreakdown: ExamSkillBreakdownItem[] = (
      Object.entries(skillTally) as Array<
        [ExamSkillKey, { labelId: string; correct: number; total: number }]
      >
    )
      .filter(([, item]) => item.total > 0)
      .map(([skill, item]) => ({
        skill,
        labelId: item.labelId,
        correct: item.correct,
        total: item.total,
        percent: Math.round((item.correct / Math.max(1, item.total)) * 100),
      }));

    return {
      correctCount,
      totalQuestions,
      accuracyPercent,
      estimatedScore,
      maxScore: profile.maxScore,
      minScore: profile.minScore,
      estimatedScoreFormatted,
      examName: profile.examName,
      scaleLabel: profile.scaleLabel,
      trackLabelId,
      cefrEstimate,
      readinessLabelId,
      simulationNoticeId:
        "Estimasi skor latihan ini disimulasikan berdasarkan tingkat kesulitan & akurasi sesi Anda (bukan nilai ujian resmi bersertifikat).",
      evaluationSummaryId,
      nextLevelAdviceId,
      skillBreakdown,
    };
  } catch {
    return {
      correctCount: 0,
      totalQuestions: Math.max(1, params.questions.length),
      accuracyPercent: 0,
      estimatedScore: profile.minScore,
      maxScore: profile.maxScore,
      minScore: profile.minScore,
      estimatedScoreFormatted: `${profile.minScore} / ${profile.maxScore}`,
      examName: profile.examName,
      scaleLabel: profile.scaleLabel,
      trackLabelId,
      cefrEstimate: "A1",
      readinessLabelId: `${profile.readinessPrefix}: Estimasi Awal CEFR A1`,
      simulationNoticeId:
        "Estimasi skor latihan ini disimulasikan dari sesi latihan Anda (bukan nilai ujian resmi).",
      evaluationSummaryId:
        "Sesi selesai. Terus latih kosakata dan pemahaman kalimat untuk hasil simulasi yang lebih tinggi.",
      nextLevelAdviceId:
        "Saran langkah berikut: Mulai sesi latihan baru atau pelajari materi dasar di halaman utama.",
      skillBreakdown: [],
      isFallback: true,
    };
  }
}
