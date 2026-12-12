import { ROLEPLAY_SCRIPTS, resolveRoleplayLanguageCode } from "../../shared/roleplay";
import type { DifficultyLevel, ExerciseItem, LanguageItem } from "../types";
import { CURATED_BASIC_FOUNDATIONS } from "./basicFoundations";
import { KIDS_VOCAB_BY_LANG, type KidsLangVocabPack } from "./kidsVocabByLang";
import { getCuratedExercisesForLevel } from "./levelLessons";

export type ExamSkillKey = "vocab" | "structure" | "comprehension";
export type ExamTrackMode = "standard" | "beginner" | "intermediate" | "advanced";

export interface ExamProficiencyProfile {
  examName: string;
  examShortName: string;
  scaleLabel: string;
  minScore: number;
  maxScore: number;
  readinessPrefix: string;
  descriptionId: string;
}

export interface ExamQuestionItem {
  id: string;
  skill: ExamSkillKey;
  skillLabelId: string;
  contextBannerId: string;
  promptId: string;
  targetStimulus?: string;
  romanization?: string;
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
      "Simulasi terpadu kosakata akademik-harian, ketepatan struktur kalimat, dan pemahaman dialog gaya TOEFL/IELTS.",
  },
  ja: {
    examName: "JLPT (N5 – N1) Proficiency",
    examShortName: "JLPT N5–N1",
    scaleLabel: "Estimasi Skor Simulasi JLPT",
    minScore: 0,
    maxScore: 180,
    readinessPrefix: "Estimasi Kesiapan JLPT",
    descriptionId:
      "Latihan penguasaan kosakata, tata bahasa partikel, dan pemahaman konteks percakapan standar JLPT.",
  },
  ko: {
    examName: "TOPIK (I & II) Proficiency",
    examShortName: "TOPIK I–II",
    scaleLabel: "Estimasi Skor Simulasi TOPIK",
    minScore: 0,
    maxScore: 200,
    readinessPrefix: "Estimasi Level TOPIK",
    descriptionId:
      "Simulasi pemahaman kosakata Korea, akhiran kalimat sopan, dan konteks dialog standar ujian TOPIK.",
  },
  zh: {
    examName: "HSK (Level 1–6) Proficiency",
    examShortName: "HSK 1–6",
    scaleLabel: "Estimasi Skor Simulasi HSK",
    minScore: 0,
    maxScore: 300,
    readinessPrefix: "Estimasi Level HSK",
    descriptionId:
      "Latihan pengenalan Hanzi & Pinyin, struktur kalimat Mandarin, serta pemahaman konteks situasi HSK.",
  },
  fr: {
    examName: "DELF / DALF (CEFR A1–C2)",
    examShortName: "DELF / DALF",
    scaleLabel: "Estimasi Skor Simulasi DELF",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level DELF",
    descriptionId:
      "Simulasi kosakata inti Prancis, struktur frasa formal-santai, dan pemahaman dialog ala DELF/DALF.",
  },
  de: {
    examName: "Goethe-Zertifikat / TestDaF",
    examShortName: "Goethe / TestDaF",
    scaleLabel: "Estimasi Skor Simulasi Goethe",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level Goethe",
    descriptionId:
      "Latihan kosakata Jerman, susunan kalimat & partikel, serta pemahaman konteks ala Goethe-Zertifikat.",
  },
  es: {
    examName: "DELE (CEFR A1–C2)",
    examShortName: "DELE",
    scaleLabel: "Estimasi Skor Simulasi DELE",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level DELE",
    descriptionId:
      "Simulasi kosakata Spanyol, struktur kalimat sehari-hari hingga profesional, dan pemahaman konteks DELE.",
  },
  it: {
    examName: "CILS / CELI (CEFR A1–C2)",
    examShortName: "CILS / CELI",
    scaleLabel: "Estimasi Skor Simulasi CILS",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CILS",
    descriptionId:
      "Latihan kosakata Italia, struktur ekspresi natural, dan pemahaman situasi percakapan standar CILS.",
  },
  pt: {
    examName: "CELPE-Bras / CAPLE",
    examShortName: "CELPE-Bras",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Kesiapan CEFR",
    descriptionId:
      "Simulasi kosakata Portugis, struktur kalimat komunikatif, dan pemahaman percakapan standar CELPE-Bras.",
  },
  ar: {
    examName: "ALPT / Arabic Proficiency",
    examShortName: "Arabic Proficiency",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Latihan pengenalan kosakata Arab, struktur kalimat komunikatif, dan pemahaman dialog standar profisiensi.",
  },
  ru: {
    examName: "TORFL (ТРКИ) Proficiency",
    examShortName: "TORFL / ТРКИ",
    scaleLabel: "Estimasi Skor Simulasi TORFL",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level TORFL",
    descriptionId:
      "Simulasi kosakata Sirilik Rusia, struktur kalimat natural, dan pemahaman konteks situasi standar TORFL.",
  },
  nl: {
    examName: "CNaVT / NT2 Proficiency",
    examShortName: "CNaVT / NT2",
    scaleLabel: "Estimasi Skor Simulasi NT2",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level NT2",
    descriptionId:
      "Latihan kosakata Belanda, ketepatan struktur kalimat, dan pemahaman situasi komunikatif standar NT2.",
  },
  id: {
    examName: "UKBI / BIPA Proficiency",
    examShortName: "UKBI / BIPA",
    scaleLabel: "Estimasi Skor Simulasi UKBI",
    minScore: 250,
    maxScore: 900,
    readinessPrefix: "Estimasi Predikat UKBI",
    descriptionId:
      "Simulasi padanan kosakata, struktur kalimat efektif, dan pemahaman konteks komunikasi bahasa Indonesia.",
  },
  tr: {
    examName: "TÖMER Turkish Proficiency",
    examShortName: "TÖMER",
    scaleLabel: "Estimasi Skor Simulasi TÖMER",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level TÖMER",
    descriptionId:
      "Latihan kosakata Turki, struktur kalimat dengan imbuhan alami, dan pemahaman dialog standar TÖMER.",
  },
  th: {
    examName: "CU-TFL Thai Proficiency",
    examShortName: "CU-TFL",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Kesiapan CEFR",
    descriptionId:
      "Simulasi kosakata inti Thai, struktur kalimat sopan, dan pemahaman situasi percakapan standar CU-TFL.",
  },
  vi: {
    examName: "Vietnamese Proficiency (NLTV)",
    examShortName: "NLTV / CEFR",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Kesiapan CEFR",
    descriptionId:
      "Simulasi kosakata Vietnam, ketepatan struktur kalimat, dan pemahaman dialog komunikatif.",
  },
  sv: {
    examName: "Swedex / TISUS Swedish",
    examShortName: "Swedex / TISUS",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Simulasi kosakata Swedia, struktur kalimat natural, dan pemahaman dialog standar Swedex.",
  },
  no: {
    examName: "Norskprøven Proficiency",
    examShortName: "Norskprøven",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Simulasi kosakata Norwegia, susunan kalimat alami, dan pemahaman situasi standar Norskprøven.",
  },
  da: {
    examName: "Prøve i Dansk Proficiency",
    examShortName: "Prøve i Dansk",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Simulasi kosakata Denmark, struktur kalimat komunikatif, dan pemahaman percakapan sehari-hari.",
  },
  fi: {
    examName: "YKI Finnish Proficiency",
    examShortName: "YKI Finnish",
    scaleLabel: "Estimasi Skor Simulasi YKI",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level YKI",
    descriptionId:
      "Simulasi kosakata Finlandia, struktur kalimat efektif, dan pemahaman dialog standar YKI.",
  },
  pl: {
    examName: "Certyfikat Polski (CEFR)",
    examShortName: "Certyfikat PL",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Simulasi kosakata Polandia, ketepatan struktur kalimat, dan pemahaman konteks komunikasi.",
  },
  cs: {
    examName: "CCE Czech Proficiency",
    examShortName: "CCE Czech",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Simulasi kosakata Ceko, struktur kalimat natural, dan pemahaman dialog standar CCE.",
  },
  el: {
    examName: "Ellinomatheia Greek",
    examShortName: "Ellinomatheia",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Simulasi kosakata Yunani, struktur frasa komunikatif, dan pemahaman konteks percakapan.",
  },
  he: {
    examName: "YAEL Hebrew Proficiency",
    examShortName: "Hebrew CEFR",
    scaleLabel: "Estimasi Skor Simulasi Profisiensi",
    minScore: 0,
    maxScore: 100,
    readinessPrefix: "Estimasi Level CEFR",
    descriptionId:
      "Simulasi kosakata Ibrani, struktur kalimat sehari-hari, dan pemahaman konteks dialog.",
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
    return {
      examName: `${langName} Proficiency (CEFR A1–C2)`,
      examShortName: "CEFR A1–C2",
      scaleLabel: `Estimasi Skor Simulasi ${langName}`,
      minScore: 0,
      maxScore: 100,
      readinessPrefix: "Estimasi Kesiapan CEFR",
      descriptionId: `Latihan terpadu kosakata, struktur kalimat, dan pemahaman konteks bahasa ${langName} berbasis standar CEFR.`,
    };
  } catch {
    return {
      examName: "Language Proficiency Practice",
      examShortName: "CEFR Practice",
      scaleLabel: "Estimasi Skor Simulasi",
      minScore: 0,
      maxScore: 100,
      readinessPrefix: "Estimasi Kesiapan CEFR",
      descriptionId:
        "Latihan terpadu kosakata, struktur kalimat, dan pemahaman konteks komunikasi.",
    };
  }
}

export function resolveDefaultExamTrack(level?: DifficultyLevel): ExamTrackMode {
  if (level === "beginner" || level === "intermediate" || level === "advanced") {
    return level;
  }
  return "standard";
}

interface VocabCandidate {
  word: string;
  reading?: string;
  meaningId: string;
  tipId?: string;
}

const KIDS_PACK_MEANINGS: Array<{ key: keyof KidsLangVocabPack; meaningId: string }> = [
  { key: "hello", meaningId: "Halo" },
  { key: "goodMorning", meaningId: "Selamat pagi" },
  { key: "thankYou", meaningId: "Terima kasih" },
  { key: "sorry", meaningId: "Maaf" },
  { key: "bye", meaningId: "Sampai jumpa" },
  { key: "water", meaningId: "Air" },
  { key: "milk", meaningId: "Susu" },
  { key: "bread", meaningId: "Roti" },
  { key: "apple", meaningId: "Apel" },
  { key: "book", meaningId: "Buku" },
  { key: "friend", meaningId: "Teman" },
  { key: "teacher", meaningId: "Guru" },
  { key: "sun", meaningId: "Matahari" },
  { key: "tree", meaningId: "Pohon" },
  { key: "red", meaningId: "Merah" },
  { key: "blue", meaningId: "Biru" },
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
    "Jawaban alternatif lainnya",
    "Ungkapan berbeda konteks",
    "Pilihan tidak sesuai konteks",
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

function collectVocabPool(langCode: string): VocabCandidate[] {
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
    for (const entry of KIDS_PACK_MEANINGS) {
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

function collectExercisePool(
  langCode: string,
  track: ExamTrackMode
): ExerciseItem[] {
  const levelOrder: DifficultyLevel[] =
    track === "advanced"
      ? ["advanced", "intermediate", "beginner"]
      : track === "intermediate"
        ? ["intermediate", "beginner", "advanced"]
        : track === "beginner"
          ? ["beginner", "intermediate"]
          : ["intermediate", "beginner", "advanced"];

  const nodeIdsByLevel: Record<DifficultyLevel, string[]> = {
    kids: ["kids-u1-n1", "kids-u6-n1"],
    beginner: ["u1-n1", "u1-n3", "u2-n1", "u3-n1"],
    intermediate: ["int-u1-n1", "int-u2-n1", "int-u3-n1"],
    advanced: ["adv-u1-n1", "adv-u2-n1", "adv-u3-n1"],
  };

  const results: ExerciseItem[] = [];
  const seenTargets = new Set<string>();

  for (const lvl of levelOrder) {
    const nodeIds = nodeIdsByLevel[lvl] || [];
    for (const nodeId of nodeIds) {
      try {
        const items = getCuratedExercisesForLevel(langCode, nodeId, lvl);
        if (!items || !Array.isArray(items)) continue;
        for (const ex of items) {
          const target = ex.targetSentence?.trim();
          const prompt = ex.indonesianPrompt?.trim();
          if (!target || !prompt || seenTargets.has(target.toLowerCase())) continue;
          seenTargets.add(target.toLowerCase());
          results.push(ex);
        }
      } catch {
        // skip safely
      }
    }
  }

  return results;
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

    const langCode = (safeLang.code || "en").trim().toLowerCase();
    const profile = getExamProfileForLanguage(safeLang);
    const questions: ExamQuestionItem[] = [];

    // 1. Vocabulary & Script Precision (2 questions)
    const vocabPool = rotateList(collectVocabPool(langCode), sessionSeed * 2);
    const allMeanings = vocabPool.map((v) => v.meaningId);
    const allTargetWords = vocabPool.map((v) => v.word);

    for (let i = 0; i < Math.min(2, vocabPool.length); i++) {
      const item = vocabPool[i];
      if (i % 2 === 0) {
        const { options, correctIndex } = buildFourUniqueOptions(
          item.meaningId,
          allMeanings,
          sessionSeed + i + 1
        );
        questions.push({
          id: `exam-${langCode}-vocab-${sessionSeed}-${i}`,
          skill: "vocab",
          skillLabelId: "Kosakata & Makna",
          contextBannerId: `${profile.examShortName} · Bagian Kosakata`,
          promptId: `Apa arti paling tepat dari kosakata ${safeLang.name} "${item.word}"?`,
          targetStimulus: item.word,
          romanization: item.reading,
          options,
          correctIndex,
          explanationId: item.tipId
            ? `"${item.word}" berarti "${item.meaningId}". ${item.tipId}`
            : `Kosakata "${item.word}"${item.reading ? ` (${item.reading})` : ""} berarti "${item.meaningId}".`,
        });
      } else {
        const { options, correctIndex } = buildFourUniqueOptions(
          item.word,
          allTargetWords,
          sessionSeed + i + 3
        );
        questions.push({
          id: `exam-${langCode}-vocab-${sessionSeed}-${i}`,
          skill: "vocab",
          skillLabelId: "Kosakata & Makna",
          contextBannerId: `${profile.examShortName} · Padanan Kata`,
          promptId: `Manakah kosakata ${safeLang.name} yang tepat untuk arti "${item.meaningId}"?`,
          options,
          correctIndex,
          explanationId: `Padanan yang tepat untuk "${item.meaningId}" dalam bahasa ${safeLang.name} adalah "${item.word}"${item.reading ? ` (${item.reading})` : ""}.`,
        });
      }
    }

    // 2. Grammar, Structure & Sentence Logic (3 questions)
    const exercisePool = rotateList(
      collectExercisePool(langCode, track),
      sessionSeed * 3
    );
    const exerciseTargets = exercisePool.map((e) => e.targetSentence);
    const exercisePrompts = exercisePool.map((e) => e.indonesianPrompt);

    for (let i = 0; i < Math.min(3, exercisePool.length); i++) {
      const ex = exercisePool[i];
      if (i % 2 === 0) {
        const { options, correctIndex } = buildFourUniqueOptions(
          ex.targetSentence,
          exerciseTargets,
          sessionSeed + i + 5
        );
        questions.push({
          id: `exam-${langCode}-struct-${sessionSeed}-${i}`,
          skill: "structure",
          skillLabelId: "Struktur & Kalimat",
          contextBannerId: `${profile.examShortName} · Tata Bahasa & Ungkapan`,
          promptId: `Pilih kalimat ${safeLang.name} yang paling natural dan akurat untuk maksud: "${ex.indonesianPrompt}"`,
          options,
          correctIndex,
          explanationId:
            ex.nativeNote ||
            `Kalimat yang tepat adalah "${ex.targetSentence}" untuk menyampaikan "${ex.indonesianPrompt}".`,
        });
      } else {
        const { options, correctIndex } = buildFourUniqueOptions(
          ex.indonesianPrompt,
          exercisePrompts,
          sessionSeed + i + 7
        );
        questions.push({
          id: `exam-${langCode}-struct-${sessionSeed}-${i}`,
          skill: "structure",
          skillLabelId: "Struktur & Kalimat",
          contextBannerId: `${profile.examShortName} · Pemahaman Struktur`,
          promptId: `Apa makna paling akurat dari kalimat ${safeLang.name} berikut?`,
          targetStimulus: ex.targetSentence,
          romanization: ex.romanization,
          options,
          correctIndex,
          explanationId:
            ex.nativeNote ||
            `"${ex.targetSentence}" bermakna: "${ex.indonesianPrompt}".`,
        });
      }
    }

    // 3. Reading & Dialogue Comprehension (3 questions across scenarios)
    const rpCode = resolveRoleplayLanguageCode(langCode, safeLang.name);
    const rpPack = ROLEPLAY_SCRIPTS[rpCode] || ROLEPLAY_SCRIPTS.en;
    const scenarioOrder: Array<{
      id: "cafe" | "friends" | "market" | "transit";
      label: string;
    }> = rotateList(
      [
        { id: "cafe", label: "Situasi Kafe & Layanan" },
        { id: "transit", label: "Situasi Perjalanan & Arah" },
        { id: "market", label: "Situasi Belanja & Transaksi" },
        { id: "friends", label: "Situasi Sosial & Diskusi" },
      ],
      sessionSeed
    );

    const allDialogueMeanings: string[] = [];
    const allDialogueReplies: string[] = [];
    for (const sc of scenarioOrder) {
      const steps = rpPack?.scenarios?.[sc.id]?.steps || [];
      for (const st of steps) {
        if (st.translationId) allDialogueMeanings.push(st.translationId);
        for (const opt of st.options || []) {
          if (opt.target) allDialogueReplies.push(opt.target);
        }
      }
    }

    let compIdx = 0;
    for (const sc of scenarioOrder) {
      if (questions.length >= EXAM_SESSION_QUESTION_COUNT) break;
      const steps = rpPack?.scenarios?.[sc.id]?.steps || [];
      const stepPick = steps[(sessionSeed + compIdx) % Math.max(1, steps.length - 1)];
      if (!stepPick) continue;

      if (compIdx % 2 === 1 && stepPick.options && stepPick.options.length > 0) {
        const bestReply = stepPick.options[0];
        const { options, correctIndex } = buildFourUniqueOptions(
          bestReply.target,
          allDialogueReplies,
          sessionSeed + compIdx + 11
        );
        questions.push({
          id: `exam-${langCode}-comp-${sessionSeed}-${compIdx}`,
          skill: "comprehension",
          skillLabelId: "Pemahaman Dialog",
          contextBannerId: `${profile.examShortName} · ${sc.label}`,
          promptId: `Lawan bicara berkata: "${stepPick.prompt}" (${stepPick.translationId}). Respons mana yang paling tepat?`,
          targetStimulus: stepPick.prompt,
          options,
          correctIndex,
          explanationId: `Respons paling sesuai adalah "${bestReply.target}" (${bestReply.indonesian}).`,
        });
      } else {
        const { options, correctIndex } = buildFourUniqueOptions(
          stepPick.translationId,
          allDialogueMeanings,
          sessionSeed + compIdx + 13
        );
        questions.push({
          id: `exam-${langCode}-comp-${sessionSeed}-${compIdx}`,
          skill: "comprehension",
          skillLabelId: "Pemahaman Dialog",
          contextBannerId: `${profile.examShortName} · ${sc.label}`,
          promptId: `Dalam konteks ${sc.label.toLowerCase()}, apa maksud pernyataan pembicara berikut?`,
          targetStimulus: stepPick.prompt,
          options,
          correctIndex,
          explanationId: `Pernyataan "${stepPick.prompt}" berarti "${stepPick.translationId}".`,
        });
      }
      compIdx += 1;
    }

    // Pad with extra vocab questions if a rare pack had fewer than 8 questions
    let extraVocabIdx = 2;
    while (questions.length < EXAM_SESSION_QUESTION_COUNT && extraVocabIdx < vocabPool.length) {
      const item = vocabPool[extraVocabIdx];
      const { options, correctIndex } = buildFourUniqueOptions(
        item.meaningId,
        allMeanings,
        sessionSeed + extraVocabIdx + 17
      );
      questions.push({
        id: `exam-${langCode}-extra-${sessionSeed}-${extraVocabIdx}`,
        skill: "vocab",
        skillLabelId: "Kosakata & Makna",
        contextBannerId: `${profile.examShortName} · Penguatan Kosakata`,
        promptId: `Apa arti kata ${safeLang.name} "${item.word}"?`,
        targetStimulus: item.word,
        romanization: item.reading,
        options,
        correctIndex,
        explanationId: `"${item.word}" berarti "${item.meaningId}".`,
      });
      extraVocabIdx += 1;
    }

    if (questions.length > 0) {
      return questions.slice(0, EXAM_SESSION_QUESTION_COUNT);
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
      id: `exam-fallback-1`,
      skill: "comprehension",
      skillLabelId: "Pemahaman Konteks",
      contextBannerId: `${langName} Proficiency Practice`,
      promptId: `Apa arti sapaan "${greeting}" dalam bahasa ${langName}?`,
      targetStimulus: greeting,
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
      id: `exam-fallback-2`,
      skill: "structure",
      skillLabelId: "Struktur & Kalimat",
      contextBannerId: `${langName} Proficiency Practice`,
      promptId: `Saat menghadapi situasi resmi dalam ujian bahasa ${langName}, strategi komunikasi yang paling tepat adalah...`,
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

  try {
    const totalQuestions = Math.max(1, params.questions.length);
    let correctCount = 0;

    const skillTally: Record<
      ExamSkillKey,
      { labelId: string; correct: number; total: number }
    > = {
      vocab: { labelId: "Kosakata & Aksara", correct: 0, total: 0 },
      structure: { labelId: "Struktur & Kalimat", correct: 0, total: 0 },
      comprehension: { labelId: "Pemahaman Konteks", correct: 0, total: 0 },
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

    // Calibrate simulated exam range cleanly by difficulty track (never overclaims official pass)
    const ceilingFactor =
      params.track === "beginner"
        ? 0.65
        : params.track === "intermediate"
          ? 0.84
          : params.track === "advanced"
            ? 0.96
            : 0.9;

    const effectiveRatio = Math.min(1, Math.max(0, (accuracyPercent / 100) * ceilingFactor));
    const span = Math.max(1, profile.maxScore - profile.minScore);
    const estimatedScore = Math.round(profile.minScore + span * effectiveRatio);
    const estimatedScoreFormatted = `${estimatedScore} / ${profile.maxScore}`;

    const cefrEstimate: "A1" | "A2" | "B1" | "B2" | "C1" =
      accuracyPercent >= 88 && (params.track === "advanced" || params.track === "standard")
        ? params.track === "advanced"
          ? "C1"
          : "B2"
        : accuracyPercent >= 75
          ? params.track === "beginner"
            ? "A2"
            : "B1"
          : accuracyPercent >= 50
            ? "A2"
            : "A1";

    const code = (safeLang?.code || "en").trim().toLowerCase();
    let readinessLabelId = `${profile.readinessPrefix}: Setara CEFR ${cefrEstimate}`;
    if (code === "ja") {
      const jlptTier =
        accuracyPercent >= 88
          ? params.track === "advanced"
            ? "JLPT N2–N1"
            : "JLPT N3"
          : accuracyPercent >= 65
            ? "JLPT N4"
            : "JLPT N5";
      readinessLabelId = `${profile.readinessPrefix}: ${jlptTier} (CEFR ${cefrEstimate})`;
    } else if (code === "ko") {
      const topikTier =
        accuracyPercent >= 85 ? "TOPIK II (Level 3–4)" : accuracyPercent >= 60 ? "TOPIK I (Level 2)" : "TOPIK I (Level 1)";
      readinessLabelId = `${profile.readinessPrefix}: ${topikTier} (CEFR ${cefrEstimate})`;
    } else if (code === "zh") {
      const hskTier =
        accuracyPercent >= 85 ? "HSK 4–5" : accuracyPercent >= 60 ? "HSK 3" : "HSK 1–2";
      readinessLabelId = `${profile.readinessPrefix}: ${hskTier} (CEFR ${cefrEstimate})`;
    } else if (code === "en") {
      readinessLabelId = `Estimasi Kesiapan TOEFL / CEFR ${cefrEstimate}`;
    }

    const weakest = (Object.entries(skillTally) as Array<
      [ExamSkillKey, { labelId: string; correct: number; total: number }]
    >)
      .filter(([, v]) => v.total > 0)
      .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0];

    const evaluationSummaryId =
      accuracyPercent >= 85
        ? `Performa sesi sangat kuat (${correctCount}/${totalQuestions} benar, akurasi ${accuracyPercent}%). Penguasaan kosakata dan pemahaman konteks ${safeLang?.name || ""} kamu sudah sangat stabil.`
        : accuracyPercent >= 60
          ? `Performa sesi cukup baik (${correctCount}/${totalQuestions} benar, akurasi ${accuracyPercent}%). Fondasi kalimatmu sudah terbentuk, tinggal pertajam bagian ${weakest ? weakest[1].labelId.toLowerCase() : "pemahaman konteks"}.`
          : `Fondasi awal sudah mulai terbangun (${correctCount}/${totalQuestions} benar, akurasi ${accuracyPercent}%). Fokus perkuat bagian ${weakest ? weakest[1].labelId.toLowerCase() : "kosakata dasar"} agar skor simulasi makin naik.`;

    const nextLevelAdviceId =
      accuracyPercent >= 85
        ? params.track === "beginner"
          ? "Saran langkah berikut: Coba simulasi track Intermediate atau praktik bicara langsung di AI Tutor."
          : params.track === "intermediate"
            ? "Saran langkah berikut: Naik ke track Advanced untuk menguji ungkapan bernuansa dan konteks kompleks."
            : "Saran langkah berikut: Pertahankan konsistensi dengan sesi soal baru atau simulasi dialog di AI Tutor."
        : accuracyPercent >= 60
          ? "Saran langkah berikut: Ulangi satu sesi lagi untuk mengunci skor ≥ 85%, lalu lanjut ke level berikutnya."
          : "Saran langkah berikut: Tinjau ulang Unit dasar di Journey atau tonton 1–2 Video Lessons sebelum mengulang simulasi.";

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
      cefrEstimate,
      readinessLabelId,
      simulationNoticeId:
        "Estimasi skor latihan ini disimulasikan dari akurasi sesi Anda (bukan nilai ujian resmi bersertifikat).",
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
