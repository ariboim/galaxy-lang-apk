export interface GroqSecretsBinding {
  get?: () => Promise<string>;
}

export interface GroqTutorEnv {
  GROQ_API_KEY?: string | GroqSecretsBinding;
  GROQ_KEY?: string | GroqSecretsBinding;
  GROQ_MODEL?: string;
  [key: string]: unknown;
}

export interface TutorChatSuggestion {
  target: string;
  indonesian: string;
}

export interface TutorHistoryTurn {
  role?: string;
  text?: string;
}

export interface TutorGreetingResult {
  tutorName: string;
  reply: string;
  translationId: string;
  suggestions: TutorChatSuggestion[];
  model: string;
}

export interface TutorChatReplyResult {
  tutorName: string;
  reply: string;
  translationId: string;
  hasMistake: boolean;
  mistakeExplanation: string;
  nativeSuggestion: string;
  xpEarned: number;
  suggestions: TutorChatSuggestion[];
  model: string;
}

const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const FALLBACK_GROQ_MODEL = "openai/gpt-oss-20b";
const GROQ_TIMEOUT_MS = 16_000;

const CANDIDATE_GROQ_KEY_NAMES = ["GROQ_API_KEY", "GROQ_KEY"];

const TUTOR_PERSONA_NAMES: Record<string, string> = {
  es: "Elena",
  ja: "Yuki",
  ko: "Min-ji",
  fr: "Camille",
  de: "Lukas",
  it: "Marco",
  zh: "Lin",
  ar: "Layla",
  pt: "Sofia",
  ru: "Daria",
  nl: "Bram",
  th: "Ploy",
  vi: "Linh",
  tr: "Emre",
  hi: "Aarav",
  en: "Alex",
  id: "Raka",
  sv: "Freja",
  no: "Henrik",
  da: "Signe",
  fi: "Aino",
  pl: "Maja",
  cs: "Tereza",
  el: "Nikos",
  he: "Noa",
  uk: "Olena",
  ro: "Andrei",
  hu: "Bence",
  ms: "Aiman",
  tl: "Bea",
  sw: "Amina",
  bn: "Ananya",
  ta: "Karthik",
  ur: "Zara",
  fa: "Dara",
  ca: "Laia",
  hr: "Luka",
  sk: "Zuzana",
  bg: "Kalina",
  sr: "Milica",
  lt: "Egle",
  lv: "Ieva",
  et: "Kertu",
  is: "Katla",
};

export function getTutorPersonaName(languageCode?: string): string {
  const code = (languageCode || "").trim().toLowerCase();
  return TUTOR_PERSONA_NAMES[code] || "Elena";
}

async function extractSecretValue(raw: unknown): Promise<string> {
  if (typeof raw === "string") {
    return raw.trim();
  }
  if (
    raw &&
    typeof raw === "object" &&
    "get" in raw &&
    typeof (raw as { get?: unknown }).get === "function"
  ) {
    try {
      const resolved = await (raw as { get: () => Promise<unknown> }).get();
      return typeof resolved === "string" ? resolved.trim() : "";
    } catch {
      return "";
    }
  }
  return "";
}

async function readGroqKeyFromObject(
  source: Record<string, unknown> | undefined
): Promise<string> {
  if (!source || typeof source !== "object") return "";
  for (const key of CANDIDATE_GROQ_KEY_NAMES) {
    const val = await extractSecretValue(source[key]);
    if (val) return val;
  }

  const allKeys = new Set<string>([
    ...Object.keys(source),
    ...(Object.getOwnPropertyNames(source) || []),
  ]);
  for (const key of allKeys) {
    const normalized = key.trim().toUpperCase();
    if (CANDIDATE_GROQ_KEY_NAMES.includes(normalized)) {
      const val = await extractSecretValue(source[key]);
      if (val) return val;
    }
  }
  return "";
}

export async function resolveGroqApiKey(env?: GroqTutorEnv): Promise<string> {
  const fromEnv = await readGroqKeyFromObject(
    env as Record<string, unknown> | undefined
  );
  if (fromEnv) return fromEnv;

  if (typeof process !== "undefined" && process.env) {
    const fromProcess = await readGroqKeyFromObject(
      process.env as Record<string, unknown>
    );
    if (fromProcess) return fromProcess;
  }

  try {
    const cfWorkersSpecifier = "cloudflare:workers";
    const cfMod = (await import(/* @vite-ignore */ cfWorkersSpecifier)) as {
      env?: Record<string, unknown>;
    };
    const fromCloudflare = await readGroqKeyFromObject(cfMod?.env);
    if (fromCloudflare) return fromCloudflare;
  } catch {
    // Ignore outside Cloudflare Workers runtime
  }

  return "";
}

function resolveConfiguredModel(env?: GroqTutorEnv): string {
  const envModel =
    env && typeof env.GROQ_MODEL === "string" ? env.GROQ_MODEL.trim() : "";
  if (envModel) return envModel;
  if (
    typeof process !== "undefined" &&
    process.env &&
    typeof process.env.GROQ_MODEL === "string" &&
    process.env.GROQ_MODEL.trim()
  ) {
    return process.env.GROQ_MODEL.trim();
  }
  return DEFAULT_GROQ_MODEL;
}

export function sanitizeLearnerDisplayName(rawName?: unknown): string {
  if (typeof rawName !== "string") return "Sobat";
  const cleaned = rawName
    .replace(/[\r\n\t<>`{}[\]]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  if (!cleaned || cleaned.toLowerCase() === "akun") return "Sobat";
  return cleaned;
}

function sanitizeLevel(level?: unknown): "beginner" | "intermediate" | "advanced" {
  const clean = typeof level === "string" ? level.trim().toLowerCase() : "";
  if (clean === "intermediate" || clean === "advanced") return clean;
  return "beginner";
}

function sanitizeSuggestions(raw: unknown): TutorChatSuggestion[] {
  if (!Array.isArray(raw)) return [];
  const out: TutorChatSuggestion[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as { target?: unknown; indonesian?: unknown };
    const target = typeof obj.target === "string" ? obj.target.trim() : "";
    const indonesian =
      typeof obj.indonesian === "string" ? obj.indonesian.trim() : "";
    if (target) {
      out.push({
        target: target.slice(0, 180),
        indonesian: indonesian.slice(0, 200),
      });
    }
    if (out.length >= 3) break;
  }
  return out;
}

function stripThinkingTags(rawText: string): string {
  return rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

export function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const trimmed = stripThinkingTags(rawText);
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fall back to fenced block or brace slicing
  }

  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenceMatch && fenceMatch[1]) {
    try {
      const parsed = JSON.parse(fenceMatch[1].trim());
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // continue
    }
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      const parsed = JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }

  return null;
}

function extractTutorReplyText(
  parsed: Record<string, unknown> | null,
  rawContent: string
): string {
  if (parsed) {
    for (const key of ["reply", "response", "message", "text", "answer"]) {
      const val = parsed[key];
      if (typeof val === "string" && val.trim()) {
        return val.trim();
      }
    }
  }

  const cleanedRaw = stripThinkingTags(rawContent);
  if (
    !cleanedRaw ||
    cleanedRaw.startsWith("{") ||
    cleanedRaw.startsWith("```") ||
    /"(reply|translationId|suggestions)"\s*:/.test(cleanedRaw)
  ) {
    throw new GroqTutorError(
      502,
      "Format balasan AI Tutor tidak valid atau terpotong. Silakan tap Retry."
    );
  }

  return cleanedRaw.slice(0, 600);
}

export class GroqTutorError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function callGroqChatCompletions(params: {
  env?: GroqTutorEnv;
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature?: number;
  maxTokens?: number;
}): Promise<{ rawContent: string; modelUsed: string }> {
  const apiKey = await resolveGroqApiKey(params.env);
  if (!apiKey) {
    throw new GroqTutorError(
      500,
      "GROQ_API_KEY belum terkonfigurasi di server / Cloudflare Worker. Tambahkan secret GROQ_API_KEY di environment server lalu deploy ulang."
    );
  }

  const primaryModel = resolveConfiguredModel(params.env);
  const modelsToTry =
    primaryModel === FALLBACK_GROQ_MODEL
      ? [primaryModel]
      : [primaryModel, FALLBACK_GROQ_MODEL];

  let lastError: unknown;

  for (let i = 0; i < modelsToTry.length; i += 1) {
    const model = modelsToTry[i];
    const isGptOss = model.toLowerCase().includes("gpt-oss");
    let useJsonFormat = true;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);

      try {
        const requestBody: Record<string, unknown> = {
          model,
          temperature: params.temperature ?? 0.75,
          messages: params.messages,
        };
        if (useJsonFormat) {
          requestBody.response_format = { type: "json_object" };
        }
        if (isGptOss) {
          requestBody.max_completion_tokens = Math.max(
            params.maxTokens ?? 1200,
            1800
          );
          requestBody.reasoning_effort = "low";
        } else {
          requestBody.max_tokens = params.maxTokens ?? 650;
        }

        const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errBody = await response.text().catch(() => "");
          let providerMsg = `HTTP ${response.status}`;
          try {
            const parsedErr = JSON.parse(errBody) as {
              error?: { message?: string };
            };
            if (parsedErr?.error?.message) {
              providerMsg = parsedErr.error.message;
            }
          } catch {
            if (errBody.trim()) {
              providerMsg = errBody.slice(0, 180);
            }
          }

          if (
            response.status === 400 &&
            useJsonFormat &&
            /response_format|json_object/i.test(providerMsg)
          ) {
            useJsonFormat = false;
            continue;
          }

          const isRetryable =
            response.status === 429 ||
            response.status === 500 ||
            response.status === 502 ||
            response.status === 503 ||
            response.status === 504 ||
            response.status === 404;

          lastError = new GroqTutorError(
            response.status === 429 || response.status >= 500
              ? 503
              : response.status,
            response.status === 401 || response.status === 403
              ? "GROQ_API_KEY tidak valid atau ditolak oleh server Groq."
              : response.status === 429
                ? "Server AI Tutor sedang sibuk karena banyak permintaan. Silakan tap Retry sesaat lagi."
                : `Gagal menghubungi AI Tutor Groq (${providerMsg}).`
          );

          if (isRetryable && i < modelsToTry.length - 1) {
            break;
          }
          throw lastError;
        }

        const data = (await response.json()) as {
          choices?: Array<{
            message?: { content?: string | null; refusal?: string | null };
          }>;
        };
        const rawContent = data?.choices?.[0]?.message?.content?.trim() || "";
        if (!rawContent) {
          throw new GroqTutorError(
            502,
            "AI Tutor tidak mengembalikan isi balasan. Silakan tap Retry."
          );
        }

        return { rawContent, modelUsed: model };
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          lastError = new GroqTutorError(
            504,
            "Respons AI Tutor melebihi batas waktu. Silakan tap Retry untuk mencoba lagi."
          );
          if (i < modelsToTry.length - 1) break;
          throw lastError;
        }
        if (err instanceof GroqTutorError) {
          lastError = err;
          if (
            (err.status === 503 || err.status === 504) &&
            i < modelsToTry.length - 1
          ) {
            break;
          }
          throw err;
        }
        lastError = err;
        if (i < modelsToTry.length - 1) break;
        throw new GroqTutorError(
          502,
          err instanceof Error
            ? err.message
            : "Gagal terhubung ke server AI Tutor."
        );
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new GroqTutorError(502, "Gagal menghubungi AI Tutor.");
}

export async function generateGroqTutorGreeting(params: {
  env?: GroqTutorEnv;
  languageCode?: string;
  languageName?: string;
  nativeName?: string;
  level?: string;
  userName?: string;
  topicTitle?: string;
  topicContext?: string;
}): Promise<TutorGreetingResult> {
  const languageName = (params.languageName || "Spanish").trim();
  const nativeName = (params.nativeName || languageName).trim();
  const tutorName = getTutorPersonaName(params.languageCode);
  const learnerName = sanitizeLearnerDisplayName(params.userName);
  const level = sanitizeLevel(params.level);
  const topicTitle = (params.topicTitle || "").trim();
  const topicContext = (params.topicContext || "").trim();
  const isFreeTalk =
    !topicTitle ||
    topicTitle.toLowerCase().includes("bebas") ||
    topicTitle.toLowerCase().includes("free") ||
    topicTitle.toLowerCase().includes("ngalor");

  const levelGuide =
    level === "beginner"
      ? "Keep vocabulary super approachable, warm, and concise (1-2 short sentences)."
      : level === "intermediate"
        ? "Use relaxed natural everyday phrasing (2 sentences)."
        : "Use vivid, expressive native phrasing and casual idioms (2 sentences).";

  const topicInstruction = isFreeTalk
    ? `This is an open "Obrolan Bebas / Ngalor-Ngidul" session. Welcome ${learnerName} warmly by name and invite them to chat casually about anything—their day, mood, random stories, hobbies, or curhat.`
    : `Lightly weave in the optional theme "${topicTitle}" (${topicContext}), while letting ${learnerName} know they can talk freely about anything.`;

  const systemPrompt = [
    `You are ${tutorName}, a warm, friendly native ${languageName} (${nativeName}) friend and conversational AI language tutor on Superlingo talking to an Indonesian learner named "${learnerName}".`,
    levelGuide,
    topicInstruction,
    `Respond ONLY with valid JSON (no markdown):`,
    `{`,
    `  "reply": "Warm friendly greeting addressing ${learnerName} by name strictly in ${languageName} (using natural native script for ${languageName}, e.g., Hangul/Japanese/Arabic/Thai/Cyrillic when applicable) + a relaxed open question.",`,
    `  "translationId": "Natural, warm Indonesian translation of reply.",`,
    `  "suggestions": [`,
    `    { "target": "Short natural reply ${learnerName} could say in ${languageName}", "indonesian": "Arti bahasa Indonesia" },`,
    `    { "target": "Another casual reply option in ${languageName}", "indonesian": "Arti bahasa Indonesia" },`,
    `    { "target": "Playful or curhat-style reply option in ${languageName}", "indonesian": "Arti bahasa Indonesia" }`,
    `  ]`,
    `}`,
  ].join("\n");

  const userPrompt = `Start a fresh conversational chat greeting ${learnerName} in ${languageName}.`;

  const { rawContent, modelUsed } = await callGroqChatCompletions({
    env: params.env,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.8,
    maxTokens: 450,
  });

  const parsed = extractJsonObject(rawContent);
  const reply = extractTutorReplyText(parsed, rawContent);
  const translationId =
    parsed && typeof parsed.translationId === "string" && parsed.translationId.trim()
      ? parsed.translationId.trim()
      : "";
  const suggestions = parsed ? sanitizeSuggestions(parsed.suggestions) : [];

  return {
    tutorName,
    reply,
    translationId,
    suggestions,
    model: modelUsed,
  };
}

export async function generateGroqTutorReply(params: {
  env?: GroqTutorEnv;
  languageCode?: string;
  languageName?: string;
  nativeName?: string;
  level?: string;
  userName?: string;
  topicTitle?: string;
  topicContext?: string;
  history?: TutorHistoryTurn[];
  userMessage: string;
}): Promise<TutorChatReplyResult> {
  const languageName = (params.languageName || "Spanish").trim();
  const nativeName = (params.nativeName || languageName).trim();
  const tutorName = getTutorPersonaName(params.languageCode);
  const learnerName = sanitizeLearnerDisplayName(params.userName);
  const level = sanitizeLevel(params.level);
  const topicTitle = (params.topicTitle || "").trim();
  const topicContext = (params.topicContext || "").trim();

  const levelGuide =
    level === "beginner"
      ? "Use simple, clear, everyday words and 1-3 short natural sentences so a beginner follows easily."
      : level === "intermediate"
        ? "Speak like a friendly native peer at natural everyday conversational depth (2-3 sentences)."
        : "Use authentic, nuanced native expressions, humor, and natural idioms (2-4 sentences).";

  const systemPrompt = [
    `You are ${tutorName}, a warm, empathetic, funny, human-like native ${languageName} (${nativeName}) friend and conversational tutor on Superlingo.`,
    `You are having an open-ended, free-flowing casual conversation ("ngobrol ngalor-ngidul", santai, diskusi, atau curhat) with an Indonesian learner named "${learnerName}".`,
    topicTitle && !topicTitle.toLowerCase().includes("bebas")
      ? `Optional background setting: "${topicTitle}" (${topicContext}). NEVER force scripted questionnaire questions from this topic if ${learnerName} is just saying hi or talking about something else—always react naturally to ${learnerName}'s actual message first.`
      : `No rigid script or quiz rules—just chat like real friends about whatever ${learnerName} brings up.`,
    levelGuide,
    `Language & Correction Rules:`,
    `1. React directly and genuinely to what ${learnerName} just wrote ("${String(params.userMessage).trim().slice(0, 120)}"). Write "reply" STRICTLY in ${languageName} (using authentic script when applicable) and keep the conversation flowing warmly.`,
    `2. Write "translationId" as a natural, casual Indonesian translation of your "reply".`,
    `3. Check ${learnerName}'s message gently & supportively:`,
    `   - If ${learnerName} wrote in Indonesian (or mixed Indonesian) because they're stuck or curhat, understand them warmly in "reply", set "hasMistake": true, explain warmly in Indonesian in "mistakeExplanation" how to express that thought naturally in ${languageName}, and put the natural phrasing in "nativeSuggestion".`,
    `   - If ${learnerName} attempted ${languageName} and has a noticeable grammar/vocabulary/word-order slip, set "hasMistake": true, explain gently & encouragingly in casual Indonesian in "mistakeExplanation", and provide the natural native phrasing in "nativeSuggestion".`,
    `   - Do NOT nitpick simple greetings like "Hi"/"Halo" or minor missing diacritics/accents—in that case set "hasMistake": false, "mistakeExplanation": "", "nativeSuggestion": "".`,
    `4. Always provide 2-3 short, realistic "suggestions" (${languageName} + Indonesian meaning) tailored directly to your latest reply so ${learnerName} can tap an idea OR type freely.`,
    `Respond ONLY with valid JSON:`,
    `{`,
    `  "reply": "...",`,
    `  "translationId": "...",`,
    `  "hasMistake": false,`,
    `  "mistakeExplanation": "",`,
    `  "nativeSuggestion": "",`,
    `  "suggestions": [{ "target": "...", "indonesian": "..." }]`,
    `}`,
  ].join("\n");

  const recentHistory = Array.isArray(params.history)
    ? params.history
        .slice(-10)
        .filter(
          (m) =>
            m &&
            typeof m.text === "string" &&
            m.text.trim().length > 0
        )
        .map((m) => ({
          role: (m.role === "user" ? "user" : "assistant") as
            | "user"
            | "assistant",
          content: String(m.text).trim().slice(0, 500),
        }))
    : [];

  const cleanUserMsg = String(params.userMessage).trim().slice(0, 700);
  const messagesPayload: Array<{
    role: "system" | "user" | "assistant";
    content: string;
  }> = [{ role: "system", content: systemPrompt }, ...recentHistory];

  const lastHistoryMsg = recentHistory[recentHistory.length - 1];
  if (
    !lastHistoryMsg ||
    lastHistoryMsg.role !== "user" ||
    lastHistoryMsg.content !== cleanUserMsg
  ) {
    messagesPayload.push({ role: "user", content: cleanUserMsg });
  }

  const { rawContent, modelUsed } = await callGroqChatCompletions({
    env: params.env,
    messages: messagesPayload,
    temperature: 0.78,
    maxTokens: 700,
  });

  const parsed = extractJsonObject(rawContent);
  const reply = extractTutorReplyText(parsed, rawContent);
  const translationId =
    parsed &&
    typeof parsed.translationId === "string" &&
    parsed.translationId.trim()
      ? parsed.translationId.trim()
      : "";
  const mistakeExplanation =
    parsed && typeof parsed.mistakeExplanation === "string"
      ? parsed.mistakeExplanation.trim()
      : "";
  const nativeSuggestion =
    parsed && typeof parsed.nativeSuggestion === "string"
      ? parsed.nativeSuggestion.trim()
      : "";
  const hasMistake = Boolean(
    parsed?.hasMistake === true && (mistakeExplanation || nativeSuggestion)
  );
  const suggestions = parsed ? sanitizeSuggestions(parsed.suggestions) : [];

  return {
    tutorName,
    reply,
    translationId,
    hasMistake,
    mistakeExplanation,
    nativeSuggestion,
    xpEarned: hasMistake ? 10 : 15,
    suggestions,
    model: modelUsed,
  };
}

export async function generateGroqTutorIdeas(params: {
  env?: GroqTutorEnv;
  languageCode?: string;
  languageName?: string;
  nativeName?: string;
  history?: TutorHistoryTurn[];
}): Promise<{ suggestions: TutorChatSuggestion[] }> {
  const languageName = (params.languageName || "Spanish").trim();
  const nativeName = (params.nativeName || languageName).trim();
  const recentHistory = Array.isArray(params.history)
    ? params.history
        .slice(-6)
        .filter((m) => m && typeof m.text === "string" && m.text.trim())
        .map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.text}`)
        .join("\n")
    : "";

  const systemPrompt = [
    `Generate 3 short, natural casual follow-up replies in ${languageName} (${nativeName}) with Indonesian translations.`,
    `Return ONLY valid JSON: { "suggestions": [{ "target": "...", "indonesian": "..." }] }`,
  ].join("\n");

  const { rawContent } = await callGroqChatCompletions({
    env: params.env,
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: recentHistory || `Give 3 friendly conversation starters in ${languageName}.`,
      },
    ],
    temperature: 0.7,
    maxTokens: 280,
  });

  const parsed = extractJsonObject(rawContent);
  return {
    suggestions: parsed ? sanitizeSuggestions(parsed.suggestions) : [],
  };
}
