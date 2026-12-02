import { ROLEPLAY_BATCH_1 } from "./scriptsBatch1.ts";
import { ROLEPLAY_BATCH_2 } from "./scriptsBatch2.ts";
import { ROLEPLAY_BATCH_3 } from "./scriptsBatch3.ts";
import type {
  ChatSuggestionItem,
  LocalRoleplayAdvanceInput,
  LocalRoleplayAdvanceResult,
  LocalRoleplayStartInput,
  LocalRoleplayStartResult,
  RoleplayLanguagePack,
  RoleplayOption,
  RoleplayScenarioId,
} from "./types.ts";

export type * from "./types.ts";

export const ROLEPLAY_SCRIPTS: Record<string, RoleplayLanguagePack> = {
  ...ROLEPLAY_BATCH_1,
  ...ROLEPLAY_BATCH_2,
  ...ROLEPLAY_BATCH_3,
};

const LANGUAGE_NAME_TO_CODE: Record<string, string> = {
  spanish: "es",
  español: "es",
  japanese: "ja",
  日本語: "ja",
  korean: "ko",
  한국어: "ko",
  french: "fr",
  français: "fr",
  german: "de",
  deutsch: "de",
  italian: "it",
  italiano: "it",
  "mandarin chinese": "zh",
  chinese: "zh",
  mandarin: "zh",
  arabic: "ar",
  العربية: "ar",
  portuguese: "pt",
  português: "pt",
  russian: "ru",
  русский: "ru",
  dutch: "nl",
  nederlands: "nl",
  thai: "th",
  ภาษาไทย: "th",
  vietnamese: "vi",
  "tiếng việt": "vi",
  turkish: "tr",
  türkçe: "tr",
  hindi: "hi",
  हिन्दी: "hi",
  english: "en",
  indonesian: "id",
  "bahasa indonesia": "id",
  swedish: "sv",
  svenska: "sv",
  norwegian: "no",
  norsk: "no",
  nb: "no",
  danish: "da",
  dansk: "da",
  finnish: "fi",
  suomi: "fi",
  polish: "pl",
  polski: "pl",
  czech: "cs",
  čeština: "cs",
  greek: "el",
  ελληνικά: "el",
  hebrew: "he",
  עברית: "he",
  ukrainian: "uk",
  українська: "uk",
  romanian: "ro",
  română: "ro",
  hungarian: "hu",
  magyar: "hu",
  malay: "ms",
  "bahasa melayu": "ms",
  tagalog: "tl",
  filipino: "tl",
  fil: "tl",
  swahili: "sw",
  kiswahili: "sw",
  bengali: "bn",
  বাংলা: "bn",
  tamil: "ta",
  தமிழ்: "ta",
  urdu: "ur",
  اردو: "ur",
  persian: "fa",
  فارسی: "fa",
  farsi: "fa",
  catalan: "ca",
  català: "ca",
  croatian: "hr",
  hrvatski: "hr",
  slovak: "sk",
  slovenčina: "sk",
  bulgarian: "bg",
  български: "bg",
  serbian: "sr",
  српски: "sr",
  lithuanian: "lt",
  lietuvių: "lt",
  latvian: "lv",
  latviešu: "lv",
  estonian: "et",
  eesti: "et",
  icelandic: "is",
  íslenska: "is",
};

const SCENARIO_TITLE_TO_ID: Record<string, RoleplayScenarioId> = {
  "neighborhood café": "cafe",
  "neighborhood cafe": "cafe",
  "morning coffee & small talk": "cafe",
  "ordering at a neighborhood café": "cafe",
  "ordering at a neighborhood cafe": "cafe",
  "coffee shop small talk": "cafe",
  cafe: "cafe",
  "making local friends": "friends",
  "meeting someone at a community event": "friends",
  "making weekend plans": "friends",
  friends: "friends",
  "street food stall": "market",
  "street market & food": "market",
  market: "market",
  "train station": "transit",
  "finding the right platform": "transit",
  transit: "transit",
};

export function resolveRoleplayLanguageCode(
  languageCode?: string,
  languageName?: string
): string {
  const codeCandidate = (languageCode || "").trim().toLowerCase();
  if (codeCandidate) {
    if (ROLEPLAY_SCRIPTS[codeCandidate]) {
      return codeCandidate;
    }
    const base = codeCandidate.split("-")[0];
    if (ROLEPLAY_SCRIPTS[base]) {
      return base;
    }
    if (LANGUAGE_NAME_TO_CODE[base]) {
      return LANGUAGE_NAME_TO_CODE[base];
    }
  }

  const nameCandidate = (languageName || "").trim().toLowerCase();
  if (nameCandidate) {
    if (ROLEPLAY_SCRIPTS[nameCandidate]) {
      return nameCandidate;
    }
    if (LANGUAGE_NAME_TO_CODE[nameCandidate]) {
      return LANGUAGE_NAME_TO_CODE[nameCandidate];
    }
    for (const [alias, mapped] of Object.entries(LANGUAGE_NAME_TO_CODE)) {
      if (nameCandidate.includes(alias)) {
        return mapped;
      }
    }
  }

  return "en";
}

export function resolveRoleplayScenarioId(
  scenarioTitle?: string,
  scenarioContext?: string
): RoleplayScenarioId {
  const titleKey = (scenarioTitle || "").trim().toLowerCase();
  if (titleKey && SCENARIO_TITLE_TO_ID[titleKey]) {
    return SCENARIO_TITLE_TO_ID[titleKey];
  }

  const combined = `${titleKey} ${(scenarioContext || "").trim().toLowerCase()}`;
  if (
    combined.includes("café") ||
    combined.includes("cafe") ||
    combined.includes("coffee") ||
    combined.includes("barista")
  ) {
    return "cafe";
  }
  if (
    combined.includes("friend") ||
    combined.includes("hangout") ||
    combined.includes("weekend") ||
    combined.includes("hobby") ||
    combined.includes("hobbies") ||
    combined.includes("community")
  ) {
    return "friends";
  }
  if (
    combined.includes("food") ||
    combined.includes("stall") ||
    combined.includes("market") ||
    combined.includes("vendor")
  ) {
    return "market";
  }
  if (
    combined.includes("train") ||
    combined.includes("station") ||
    combined.includes("platform") ||
    combined.includes("commuter") ||
    combined.includes("transit")
  ) {
    return "transit";
  }

  return "cafe";
}

function normalizePhrase(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?¡¿"'“”‘’()[\]{}:;—–-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findMatchingOption(
  options: RoleplayOption[],
  userMessage: string,
  selectedOptionIndex?: number
): RoleplayOption | null {
  if (
    typeof selectedOptionIndex === "number" &&
    selectedOptionIndex >= 0 &&
    selectedOptionIndex < options.length
  ) {
    return options[selectedOptionIndex];
  }

  const normUser = normalizePhrase(userMessage);
  if (!normUser) return null;

  for (const opt of options) {
    if (normalizePhrase(opt.target) === normUser) {
      return opt;
    }
  }

  const userTokens = normUser.split(" ").filter((t) => t.length >= 2);
  let bestOpt: RoleplayOption | null = null;
  let bestScore = 0;

  for (const opt of options) {
    const optNorm = normalizePhrase(opt.target);
    if (!optNorm) continue;
    if (optNorm.includes(normUser) || normUser.includes(optNorm)) {
      return opt;
    }
    const optTokens = new Set(optNorm.split(" ").filter((t) => t.length >= 2));
    if (optTokens.size === 0 || userTokens.length === 0) continue;
    let overlap = 0;
    for (const token of userTokens) {
      if (optTokens.has(token)) overlap += 1;
    }
    const ratio = overlap / Math.max(userTokens.length, optTokens.size);
    if (ratio > bestScore) {
      bestScore = ratio;
      bestOpt = opt;
    }
  }

  return bestScore >= 0.45 ? bestOpt : null;
}

function detectGentleBeginnerHint(
  userMessage: string,
  languageCode: string
): boolean {
  const trimmed = userMessage.trim();
  if (trimmed.length < 2) return true;
  if (languageCode === "id" || languageCode === "ms") return false;

  const norm = normalizePhrase(trimmed);
  const indonesianMarkers = [
    "saya mau",
    "aku mau",
    "tidak tahu",
    "gak tahu",
    "nggak tahu",
    "apa ya",
    "gimana ya",
    "bingung",
  ];
  return indonesianMarkers.some((phrase) => norm.includes(phrase));
}

function computeStepXp(level?: string, isComplete?: boolean): number {
  const base =
    level === "advanced" ? 24 : level === "intermediate" ? 22 : 20;
  return isComplete ? Math.min(25, base + 3) : base;
}

export function startLocalRoleplay(
  input: LocalRoleplayStartInput
): LocalRoleplayStartResult {
  const languageCode = resolveRoleplayLanguageCode(
    input.languageCode,
    input.languageName
  );
  const scenarioId = resolveRoleplayScenarioId(
    input.scenarioTitle,
    input.scenarioContext
  );
  const pack = ROLEPLAY_SCRIPTS[languageCode] || ROLEPLAY_SCRIPTS.en;
  const script = pack.scenarios[scenarioId] || pack.scenarios.cafe;
  const firstStep = script.steps[0];

  return {
    tutorName: pack.tutorName,
    reply: firstStep.prompt,
    translationId: firstStep.translationId,
    suggestions: firstStep.options.map((o) => ({
      target: o.target,
      indonesian: o.indonesian,
    })),
    stepIndex: 0,
    isComplete: false,
    scenarioId,
    languageCode,
  };
}

export function advanceLocalRoleplay(
  input: LocalRoleplayAdvanceInput
): LocalRoleplayAdvanceResult {
  const languageCode = resolveRoleplayLanguageCode(
    input.languageCode,
    input.languageName
  );
  const scenarioId = resolveRoleplayScenarioId(
    input.scenarioTitle,
    input.scenarioContext
  );
  const pack = ROLEPLAY_SCRIPTS[languageCode] || ROLEPLAY_SCRIPTS.en;
  const script = pack.scenarios[scenarioId] || pack.scenarios.cafe;

  const inferredStep =
    typeof input.stepIndex === "number"
      ? input.stepIndex
      : Array.isArray(input.history)
        ? Math.max(
            0,
            input.history.filter((m) => m?.role === "user").length - 1
          )
        : 0;

  const safeCurrentStep = Math.max(0, Math.min(3, Math.floor(inferredStep)));

  if (safeCurrentStep >= 3) {
    const closingStep = script.steps[3];
    return {
      tutorName: pack.tutorName,
      reply: closingStep.prompt,
      translationId: closingStep.translationId,
      hasMistake: false,
      mistakeExplanation: "",
      nativeSuggestion: "",
      xpEarned: 15,
      suggestions: [],
      stepIndex: 3,
      isComplete: true,
      scenarioId,
      languageCode,
    };
  }

  const currentStep = script.steps[safeCurrentStep];
  const nextStepIndex = Math.min(3, safeCurrentStep + 1);
  const nextStep = script.steps[nextStepIndex];
  const matchedOption = findMatchingOption(
    currentStep.options,
    input.userMessage,
    input.selectedOptionIndex
  );

  const isComplete = nextStepIndex >= 3;
  const suggestions: ChatSuggestionItem[] = nextStep.options.map((o) => ({
    target: o.target,
    indonesian: o.indonesian,
  }));

  if (matchedOption) {
    return {
      tutorName: pack.tutorName,
      reply: `${matchedOption.ack} ${nextStep.prompt}`.trim(),
      translationId: `${matchedOption.ackId} ${nextStep.translationId}`.trim(),
      hasMistake: false,
      mistakeExplanation: "",
      nativeSuggestion: "",
      xpEarned: computeStepXp(input.level, isComplete),
      suggestions,
      stepIndex: nextStepIndex,
      isComplete,
      scenarioId,
      languageCode,
    };
  }

  const needsHint = detectGentleBeginnerHint(input.userMessage, languageCode);
  const fallbackOption = currentStep.options[0];

  return {
    tutorName: pack.tutorName,
    reply: nextStep.prompt,
    translationId: nextStep.translationId,
    hasMistake: needsHint,
    mistakeExplanation: needsHint
      ? `Coba ucapkan langsung dalam bahasa ${input.languageName || "target"} seperti contoh di bawah ini ya, biar makin terbiasa!`
      : "",
    nativeSuggestion: needsHint && fallbackOption ? fallbackOption.target : "",
    xpEarned: computeStepXp(input.level, isComplete),
    suggestions,
    stepIndex: nextStepIndex,
    isComplete,
    scenarioId,
    languageCode,
  };
}

export function getLocalRoleplayIdeas(input: {
  languageCode?: string;
  languageName?: string;
  scenarioTitle?: string;
  scenarioContext?: string;
  stepIndex?: number;
  history?: Array<{ role?: string; text?: string }>;
}): { suggestions: ChatSuggestionItem[] } {
  const languageCode = resolveRoleplayLanguageCode(
    input.languageCode,
    input.languageName
  );
  const scenarioId = resolveRoleplayScenarioId(
    input.scenarioTitle,
    input.scenarioContext
  );
  const pack = ROLEPLAY_SCRIPTS[languageCode] || ROLEPLAY_SCRIPTS.en;
  const script = pack.scenarios[scenarioId] || pack.scenarios.cafe;

  const inferredStep =
    typeof input.stepIndex === "number"
      ? input.stepIndex
      : Array.isArray(input.history)
        ? Math.max(0, input.history.filter((m) => m?.role === "user").length)
        : 0;

  const safeStep = Math.max(0, Math.min(3, Math.floor(inferredStep)));
  const step = script.steps[safeStep];

  return {
    suggestions: step.options.map((o) => ({
      target: o.target,
      indonesian: o.indonesian,
    })),
  };
}
