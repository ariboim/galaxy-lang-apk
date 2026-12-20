export type DifficultyLevel = "kids" | "beginner" | "intermediate" | "advanced";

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
  type: "word-bank" | "speak" | "multiple-choice";
  indonesianPrompt: string;
  targetSentence: string;
  romanization?: string;
  words: string[];
  distractors: string[];
  choices?: {
    text: string;
    reading?: string;
    meaningId?: string;
    emoji?: string;
  }[];
  correctChoiceIndex?: number;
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
  | "365_days"
  | "family_30_days";

export type FamilyRole = "none" | "family_master" | "family_member";
export type FamilyMemberSlotStatus = "active" | "pending";

export interface FamilyMemberSlot {
  email: string;
  name?: string;
  status: FamilyMemberSlotStatus;
  invitedAtMs: number;
  activatedAtMs?: number | null;
}

export interface FamilyPackStatusPayload {
  role: FamilyRole;
  isActive: boolean;
  masterEmail: string;
  masterName: string;
  activatedAtMs: number | null;
  expiresAtMs: number | null;
  remainingDays: number;
  maxSlots: number;
  usedSlots: number;
  maxMemberSlots: number;
  replacementsUsed: number;
  maxReplacementsPerCycle: number;
  replacementsRemaining: number;
  members: FamilyMemberSlot[];
  storageMode?: "supabase" | "memory";
}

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
  familyRole?: FamilyRole;
  familyMasterEmail?: string;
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
  whatsapp?: string;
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
  photoDataUrl?: string;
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

export type AdminDurationDays = 30 | 60 | 90 | 180 | 365;

export interface AdminManagedUser {
  id: string;
  email: string;
  whatsapp?: string;
  name: string;
  status: "Premium Active" | "Free / Trial" | "Expired" | "Diblokir";
  rawStatus: string;
  isPremiumActive: boolean;
  isBlocked: boolean;
  planLabel: string;
  planId?: SubscriptionPlanId;
  familyRole?: FamilyRole;
  familyMasterEmail?: string;
  activatedAt: string | null;
  expiresAt: string | null;
  expiresAtMs: number | null;
  remainingDays: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export type ClubChannelType = "group" | "dm";

export interface ClubDailyTopic {
  dateKey: string;
  titleId: string;
  promptId: string;
  sampleTarget: string;
  sampleLangCode: string;
}

export interface ClubOnlineMember {
  uid: string;
  email: string;
  displayName: string;
  langCode: string;
  langFlag: string;
  langName: string;
  isPremium: boolean;
  isAdmin?: boolean;
  lastSeenAtMs: number;
  isSelf?: boolean;
  avatarVersion?: number;
  activeChannelType?: ClubChannelType;
  activePeerUid?: string;
  isKidsMode?: boolean;
}

export interface ClubMessage {
  id: string;
  channelType: ClubChannelType;
  roomId: string; // "global" or sorted "uid1__uid2"
  senderUid: string;
  senderName: string;
  senderEmail?: string;
  senderIsAdmin?: boolean;
  senderLangCode: string;
  senderAvatarVersion?: number;
  isPremium: boolean;
  content: string;
  mentions: string[];
  recipientUid?: string;
  recipientName?: string;
  createdAtMs: number;
  createdAtIso: string;
}

export interface ClubDirectThreadSummary {
  roomId: string;
  peerUid: string;
  peerName: string;
  peerLangCode: string;
  lastMessage: string;
  lastMessageAtMs: number;
  isPeerOnline: boolean;
  isPeerKidsMode?: boolean;
}

export interface ClubSentenceCheckResult {
  checkedText: string;
  langCode: string;
  hasIssue: boolean;
  isNatural: boolean;
  correctedText: string;
  explanationId: string;
  skippedShort?: boolean;
  cached?: boolean;
}

export interface ClubTranslationResult {
  sourceText: string;
  targetLangCode: string;
  translatedText: string;
  detectedLangCode?: string;
  sameLanguage?: boolean;
  cached?: boolean;
}

export interface ClubBlockedPeer {
  uid: string;
  name: string;
  blockedAtMs: number;
}

export interface ClubBootstrapResponse {
  ok: boolean;
  premiumRequired?: boolean;
  blocked?: boolean;
  kidsRestricted?: boolean;
  selfUid?: string;
  selfName?: string;
  dailyTopic: ClubDailyTopic;
  onlineMembers: ClubOnlineMember[];
  onlineCount: number;
  messages: ClubMessage[];
  hasMore: boolean;
  nextCursorMs: number | null;
  dmThreads: ClubDirectThreadSummary[];
  blockedUids: string[];
  blockedPeers: ClubBlockedPeer[];
  avatarsByUid?: Record<string, string>;
  storageMode: "supabase" | "memory";
}

export interface ClubDeepLinkTarget {
  channelType: ClubChannelType;
  peerUid?: string;
  peerName?: string;
  peerLangCode?: string;
  nonce: number;
}

export interface NotificationConfigResponse {
  ok: boolean;
  vapidPublicKey: string;
  firebaseVapidKey: string;
  webPushConfigured: boolean;
  fcmConfigured: boolean;
}

export interface NotificationStatusResponse {
  ok: boolean;
  subscribed: boolean;
  deviceCount: number;
  hasWebPush: boolean;
  hasFcmToken: boolean;
  storageMode?: "supabase" | "memory";
}

export interface AdminNotifTestLogEntry {
  id: string;
  timestampIso: string;
  mode: ClubChannelType;
  target: string;
  transport: "webpush" | "fcm" | "local_preview" | "none";
  status: "Sukses" | "Gagal";
  detail: string;
}

