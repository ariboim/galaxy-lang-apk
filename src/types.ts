export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type AppTab = "journey" | "speak" | "leaderboard" | "languages" | "dashboard";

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

export interface WordGloss {
  token: string;
  reading: string;
  meaningId: string;
}

export interface BasicLetterItem {
  symbol: string;
  name: string;
  readingGuide: string;
  exampleWord: string;
  exampleReading: string;
  exampleMeaningId: string;
}

export interface BasicWordItem {
  word: string;
  readingGuide: string;
  meaningId: string;
  usageTipId: string;
}

export interface BasicSentenceItem {
  targetSentence: string;
  readingGuide: string;
  sentenceMeaningId: string;
  wordBreakdown: WordGloss[];
  distractors: string[];
  nativeNoteId: string;
}

export interface BasicFoundationPack {
  scriptOverviewId: string;
  letters: BasicLetterItem[];
  words: BasicWordItem[];
  sentences: BasicSentenceItem[];
}

export interface KanjiStrokeStep {
  step: number;
  path: string;
  startX: number;
  startY: number;
  directionId: string;
}

export interface BasicKanjiItem {
  character: string;
  scriptLabel: string;
  nativeReading: string;
  readingShort: string;
  meaningId: string;
  strokeCount: number;
  mnemonicId: string;
  exampleWord: string;
  exampleReading: string;
  exampleMeaningId: string;
  strokes: KanjiStrokeStep[];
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
  wordBreakdown?: WordGloss[];
}

export interface JourneyNode {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  kind:
    | "basics-letters"
    | "basics-words"
    | "basics-kanji"
    | "basics-sentences"
    | "lesson"
    | "speak"
    | "chest"
    | "review";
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

export type SubscriptionPlanId =
  | "test_1_day"
  | "30_days"
  | "60_days"
  | "90_days"
  | "180_days"
  | "365_days";

export interface GalaxyPass {
  active: boolean;
  languageCode: string;
  languageName: string;
  activatedAt: number;
  expiresAt: number;
  orderRef: string;
  paymentMethod: string;
  customerEmail?: string;
  planId?: SubscriptionPlanId;
  planLabel?: string;
  durationDays?: number;
  priceIdr?: number;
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

export interface StudySchedule {
  languageCode: string;
  days: number[]; // 0 (Min) .. 6 (Sab)
  time: string; // HH:mm
  durationMinutes: number;
  reminderMinutesBefore: number;
  browserAlarmEnabled: boolean;
  updatedAt: number;
  calendarEventId?: string;
  calendarEventLink?: string;
  calendarSyncedAt?: number;
}

export type DemoModeState = "trial_available";

export type SubscriptionTier = "Free" | "Pro" | "Premium";

export type AccountStatus = "free_trial" | "trial_used" | "active_paid" | "expired";
export type SubscriptionStatus = "free_trial" | "inactive" | "active" | "expired";
export type PaymentProvider = "none" | "mayar";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "expired";

export interface UserProfileDoc {
  uid: string;
  fullName: string;
  email: string;
  subscriptionTier: SubscriptionTier;
  subscriptionPlanLabel?: string;
  subscriptionExpiresAt?: number;
  activeLanguageCode: string;
  activeLanguageName: string;
  languageLevel: DifficultyLevel;
  modulesCompleted: number;
  totalModules: number;
  progressPercentage: number;
  totalPracticeMinutes: number;
  lastScore: number;
  xp: number;
  streak: number;
  trialUsed?: boolean;
  welcomeEmailSent: boolean;
  accountActivated?: boolean;
  activationStatus?: "pending" | "activated";
  activationToken?: string;
  activationEmailSent?: boolean;
  accountStatus?: AccountStatus;
  subscriptionStatus?: SubscriptionStatus;
  paymentProvider?: PaymentProvider;
  paymentStatus?: PaymentStatus;
  mayarOrderRef?: string;
  mayarTransactionId?: string;
  mayarCustomerId?: string;
}

export interface LanguageProgressDoc {
  userId: string;
  languageCode: string;
  languageName: string;
  languageLevel: DifficultyLevel;
  completedNodeIds: string[];
  modulesCompleted: number;
  totalModules: number;
  progressPercentage: number;
  practiceMinutes: number;
  lastScore: number;
}

export interface WelcomeEmailResult {
  sent: boolean;
  configured: boolean;
  subject: string;
  message: string;
  error?: string;
  from?: string;
  messageId?: string;
}

export type AdminDurationDays = 30 | 60 | 180 | 365;

export interface AdminManagedUser {
  id: string;
  email: string;
  name: string;
  status: "Premium Active" | "Free / Trial" | "Expired" | "Diblokir";
  rawStatus: string;
  isPremiumActive: boolean;
  isBlocked: boolean;
  planLabel: string;
  activatedAt: string | null;
  expiresAt: string | null;
  expiresAtMs: number | null;
  remainingDays: number;
  createdAt: string | null;
  updatedAt: string | null;
}

