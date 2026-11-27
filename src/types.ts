export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type AppTab = "journey" | "speak" | "leaderboard" | "languages";

export interface LanguageItem {
  code: string;
  speechLang: string;
  name: string;
  nativeName: string;
  flag: string;
  region: string;
  greeting: string;
  greetingId: string;
}

export interface ExerciseItem {
  id: string;
  type: "word-bank" | "speak";
  indonesianPrompt: string;
  targetSentence: string;
  romanization?: string;
  words: string[];
  distractors: string[];
  nativeNote: string;
}

export interface JourneyNode {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  kind: "lesson" | "speak" | "chest" | "review";
  xpReward: number;
  scenarioTitle: string;
  scenarioContext: string;
  offset: "center" | "left" | "right";
}

export interface JourneyUnit {
  id: string;
  number: number;
  title: string;
  description: string;
  accentBg: string;
  accentBorder: string;
  nodes: JourneyNode[];
}

export interface ChatSuggestion {
  target: string;
  indonesian: string;
}

export interface TutorMessage {
  id: string;
  role: "tutor" | "user";
  text: string;
  translationId?: string;
  hasMistake?: boolean;
  mistakeExplanation?: string;
  nativeSuggestion?: string;
  pronunciationTip?: string;
  suggestions?: ChatSuggestion[];
  timestamp: number;
}

export interface MistakeExplanation {
  whyUnnatural: string;
  nativeWay: string;
  breakdown: string;
  encouragement: string;
}

export interface GalaxyPass {
  active: boolean;
  languageCode: string;
  languageName: string;
  activatedAt: number;
  expiresAt: number;
  orderRef: string;
  paymentMethod: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  handle: string;
  languageFlag: string;
  languageName: string;
  xp: number;
  streak: number;
  isCurrentUser?: boolean;
}

export type DemoModeState = "trial_available" | "trial_expired" | "active_pass";
