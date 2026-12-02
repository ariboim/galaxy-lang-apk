export type RoleplayScenarioId = "cafe" | "friends" | "market" | "transit";

export interface RoleplayOption {
  /** Learner reply in the target language */
  target: string;
  /** Natural Indonesian meaning shown as hint */
  indonesian: string;
  /** Tutor's immediate contextual reaction in target language before next question */
  ack: string;
  /** Indonesian translation of the reaction */
  ackId: string;
}

export interface RoleplayStep {
  /** Tutor dialogue / question in target language */
  prompt: string;
  /** Natural Indonesian translation of prompt */
  translationId: string;
  /** 2-3 pre-scripted reply choices; empty array on final closing step */
  options: RoleplayOption[];
}

export interface RoleplayScenarioScript {
  /** 4 steps: 0=opening, 1=middle1, 2=middle2, 3=closing */
  steps: [RoleplayStep, RoleplayStep, RoleplayStep, RoleplayStep];
}

export interface RoleplayLanguagePack {
  tutorName: string;
  scenarios: Record<RoleplayScenarioId, RoleplayScenarioScript>;
}

export interface ChatSuggestionItem {
  target: string;
  indonesian: string;
}

export interface LocalRoleplayStartInput {
  languageCode?: string;
  languageName?: string;
  scenarioTitle?: string;
  scenarioContext?: string;
}

export interface LocalRoleplayStartResult {
  tutorName: string;
  reply: string;
  translationId: string;
  suggestions: ChatSuggestionItem[];
  stepIndex: number;
  isComplete: boolean;
  scenarioId: RoleplayScenarioId;
  languageCode: string;
}

export interface LocalRoleplayAdvanceInput {
  languageCode?: string;
  languageName?: string;
  level?: string;
  scenarioTitle?: string;
  scenarioContext?: string;
  userMessage: string;
  stepIndex?: number;
  selectedOptionIndex?: number;
  history?: Array<{ role?: string; text?: string }>;
}

export interface LocalRoleplayAdvanceResult {
  tutorName: string;
  reply: string;
  translationId: string;
  hasMistake: boolean;
  mistakeExplanation: string;
  nativeSuggestion: string;
  xpEarned: number;
  suggestions: ChatSuggestionItem[];
  stepIndex: number;
  isComplete: boolean;
  scenarioId: RoleplayScenarioId;
  languageCode: string;
}
