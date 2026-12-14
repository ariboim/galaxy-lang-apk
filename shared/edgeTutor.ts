import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import firebaseConfig from "../firebase-applet-config.json";
import type { AdminEnv } from "./admin.ts";
import {
  buildCorsHeaders,
  verifyFirebaseIdTokenEdge,
} from "./edgeAuthEmail.ts";
import {
  generateGroqTutorGreeting,
  generateGroqTutorIdeas,
  generateGroqTutorReply,
  GroqTutorError,
  resolveGroqApiKey,
  type GroqTutorEnv,
} from "./groqTutor.ts";
import {
  getTutorQuotaStatus,
  recordTutorQuotaUsage,
} from "./tutorQuota.ts";

export interface SecretsStoreBinding {
  get?: () => Promise<string>;
}

export interface EdgeTutorEnv extends AdminEnv, GroqTutorEnv {
  GEMINI_API_KEY?: string | SecretsStoreBinding;
  GOOGLE_API_KEY?: string | SecretsStoreBinding;
  GOOGLE_GEMINI_API_KEY?: string | SecretsStoreBinding;
  GEMINI_KEY?: string | SecretsStoreBinding;
  VITE_GEMINI_API_KEY?: string | SecretsStoreBinding;
  GROQ_API_KEY?: string | SecretsStoreBinding;
  GROQ_KEY?: string | SecretsStoreBinding;
  GROQ_MODEL?: string;
  FIREBASE_PROJECT_ID?: string;
  [key: string]: unknown;
}

export interface EdgeTutorContext {
  request: Request;
  env: EdgeTutorEnv;
}

const FAST_MODEL = "gemini-3.1-flash-lite";
const FALLBACK_MODEL = "gemini-4-hydrogen";
const TTS_MODEL = "gemini-3.8-flash-lite-tts";
const DEFAULT_GENERATE_TIMEOUT_MS = 12_000;

const ttsAudioCache = new Map<string, Uint8Array>();
const ttsInFlight = new Map<string, Promise<Uint8Array>>();

const CANDIDATE_GEMINI_KEY_NAMES = [
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "GOOGLE_GEMINI_API_KEY",
  "GEMINI_KEY",
  "VITE_GEMINI_API_KEY",
];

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

async function readKeyFromEnvObject(
  source: Record<string, unknown> | undefined
): Promise<string> {
  if (!source || typeof source !== "object") return "";

  for (const key of CANDIDATE_GEMINI_KEY_NAMES) {
    const val = await extractSecretValue(source[key]);
    if (val) return val;
  }

  // Fallback scan for accidental whitespace or casing differences in Dashboard secret names
  const allKeys = new Set<string>([
    ...Object.keys(source),
    ...(Object.getOwnPropertyNames(source) || []),
  ]);
  for (const key of allKeys) {
    const normalized = key.trim().toUpperCase();
    if (
      CANDIDATE_GEMINI_KEY_NAMES.includes(normalized) ||
      normalized === "GEMINI_API" ||
      normalized === "GEMINI_API_KEYS"
    ) {
      const val = await extractSecretValue(source[key]);
      if (val) return val;
    }
  }

  return "";
}

async function resolveGeminiApiKey(env?: EdgeTutorEnv): Promise<string> {
  const fromWorkerEnv = await readKeyFromEnvObject(
    env as Record<string, unknown> | undefined
  );
  if (fromWorkerEnv) return fromWorkerEnv;

  if (typeof process !== "undefined" && process.env) {
    const fromProcessEnv = await readKeyFromEnvObject(
      process.env as Record<string, unknown>
    );
    if (fromProcessEnv) return fromProcessEnv;
  }

  try {
    const cfWorkersSpecifier = "cloudflare:workers";
    const cfMod = (await import(/* @vite-ignore */ cfWorkersSpecifier)) as {
      env?: Record<string, unknown>;
    };
    const fromCloudflareRuntime = await readKeyFromEnvObject(cfMod?.env);
    if (fromCloudflareRuntime) return fromCloudflareRuntime;
  } catch {
    // Ignore outside Cloudflare workerd runtime (e.g. Node/tsx)
  }

  return "";
}

async function getAiClient(
  env: EdgeTutorEnv,
  apiVersion?: string
): Promise<GoogleGenAI> {
  const apiKey = await resolveGeminiApiKey(env);
  if (!apiKey) {
    const safeKeys = env && typeof env === "object" ? Object.keys(env) : [];
    console.error("[EdgeTutor] GEMINI_API_KEY is missing in Worker env. Keys:", safeKeys);
    throw new Error(
      "GEMINI_API_KEY tidak ditemukan pada Worker env saat runtime. Pastikan secret GEMINI_API_KEY dipasang di Worker yang terhubung ke domain superlingo.my.id (bukan hanya di Preview/project lain) lalu deploy ulang."
    );
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutError(error: unknown): boolean {
  const name = error instanceof Error ? error.name : "";
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    name === "AbortError" ||
    msg.includes("timed out") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("504") ||
    msg.includes("DEADLINE_EXCEEDED")
  );
}

function isTransientOverload(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    isTimeoutError(error)
  );
}

function parseFriendlyApiError(error: unknown): { status: number; message: string } {
  if (error instanceof GroqTutorError) {
    return { status: error.status, message: error.message };
  }
  const raw = error instanceof Error ? error.message : "Failed to reach AI tutor.";
  if (isTimeoutError(error)) {
    return {
      status: 504,
      message:
        "Respons AI Tutor melebihi batas waktu. Silakan tap Retry untuk mencoba lagi.",
    };
  }
  if (isTransientOverload(error)) {
    return {
      status: 503,
      message:
        "AI tutor servers are momentarily busy due to high demand. Please tap Retry in a second.",
    };
  }
  try {
    const startIdx = raw.indexOf("{");
    if (startIdx !== -1) {
      const parsed = JSON.parse(raw.slice(startIdx)) as {
        error?: { code?: number; message?: string };
      };
      if (parsed?.error?.message) {
        return {
          status:
            parsed.error.code && parsed.error.code >= 400 ? parsed.error.code : 500,
          message: parsed.error.message,
        };
      }
    }
  } catch {
    // ignore JSON parse failure and fall back to raw message
  }
  return { status: 500, message: raw };
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    config: Record<string, unknown>;
    timeoutMs?: number;
  }
) {
  const timeoutMs = params.timeoutMs ?? DEFAULT_GENERATE_TIMEOUT_MS;
  const attempts: {
    model: string;
    thinkingLevel: ThinkingLevel;
    delayMs: number;
  }[] = [
    { model: FAST_MODEL, thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 0 },
    { model: FAST_MODEL, thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 300 },
    { model: FALLBACK_MODEL, thinkingLevel: ThinkingLevel.LOW, delayMs: 300 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    const controller = new AbortController();
    const timeoutError = new Error("AI tutor request timed out.");
    let timerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timerId = setTimeout(() => {
          controller.abort(timeoutError);
          reject(timeoutError);
        }, timeoutMs);
      });
      const requestPromise = ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: {
          ...params.config,
          abortSignal: controller.signal,
          thinkingConfig: {
            thinkingLevel: attempt.thinkingLevel,
          },
        },
      });
      return await Promise.race([requestPromise, timeoutPromise]);
    } catch (err) {
      lastError = err;
      if (!isTransientOverload(err)) {
        throw err;
      }
    } finally {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    }
  }
  throw lastError;
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  request: Request
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...buildCorsHeaders(request),
    },
  });
}

async function parseJsonBody(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (!raw.trim()) return {};
  const parsed = JSON.parse(raw);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }
  return {};
}

function handlePreflightOrMethod(
  request: Request,
  allowedMethods: string[]
): Response | null {
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: buildCorsHeaders(request) });
  }
  if (!allowedMethods.includes(method)) {
    return jsonResponse(
      405,
      {
        ok: false,
        error: `Method ${method} tidak diizinkan. Gunakan ${allowedMethods.join(" atau ")}.`,
      },
      request
    );
  }
  return null;
}

async function resolveTutorIdentity(
  request: Request,
  env: EdgeTutorEnv
): Promise<{
  authenticated: boolean;
  email?: string;
  uid?: string;
  name?: string;
  idToken?: string;
  projectId: string;
  databaseId: string;
  fallbackKey: string;
}> {
  const projectId = (env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || "").trim();
  const databaseId = firebaseConfig.firestoreDatabaseId || "(default)";
  const cfIp =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0] ||
    "guest";
  const fallbackKey = cfIp.trim().slice(0, 64) || "guest";

  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return { authenticated: false, projectId, databaseId, fallbackKey };
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || !projectId) {
    return { authenticated: false, projectId, databaseId, fallbackKey };
  }

  try {
    const decoded = await verifyFirebaseIdTokenEdge(idToken, projectId);
    return {
      authenticated: true,
      email: decoded.email,
      uid: decoded.uid,
      name: decoded.name,
      idToken,
      projectId,
      databaseId,
      fallbackKey,
    };
  } catch {
    return { authenticated: false, projectId, databaseId, fallbackKey };
  }
}

export async function handleTutorQuota(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET", "POST"]);
  if (rejected) return rejected;

  try {
    const identity = await resolveTutorIdentity(request, env);
    if (request.method.toUpperCase() === "GET") {
      const url = new URL(request.url);
      const clientUsedRaw = Number(url.searchParams.get("clientUsedSeconds"));
      const clientUpdatedRaw = Number(url.searchParams.get("clientUpdatedAtMs"));
      const quota = await getTutorQuotaStatus({
        env,
        email: identity.email,
        uid: identity.uid,
        idToken: identity.idToken,
        projectId: identity.projectId,
        databaseId: identity.databaseId,
        clientUsedSeconds: Number.isFinite(clientUsedRaw)
          ? clientUsedRaw
          : undefined,
        clientUpdatedAtMs: Number.isFinite(clientUpdatedRaw)
          ? clientUpdatedRaw
          : undefined,
        fallbackKey: identity.fallbackKey,
      });

      if (quota.blocked) {
        return jsonResponse(
          403,
          {
            ok: false,
            blocked: true,
            error: "Akun Anda telah diblokir oleh Administrator.",
            quota,
          },
          request
        );
      }

      return jsonResponse(200, { ok: true, quota }, request);
    }

    const body = await parseJsonBody(request);
    const deltaSeconds =
      typeof body.deltaSeconds === "number" ? body.deltaSeconds : 0;
    const clientUsedSeconds =
      typeof body.clientUsedSeconds === "number"
        ? body.clientUsedSeconds
        : undefined;
    const clientUpdatedAtMs =
      typeof body.clientUpdatedAtMs === "number"
        ? body.clientUpdatedAtMs
        : undefined;

    const quota = await recordTutorQuotaUsage({
      env,
      email: identity.email,
      uid: identity.uid,
      idToken: identity.idToken,
      projectId: identity.projectId,
      databaseId: identity.databaseId,
      deltaSeconds,
      clientUsedSeconds,
      clientUpdatedAtMs,
      fallbackKey: identity.fallbackKey,
    });

    if (quota.blocked) {
      return jsonResponse(
        403,
        {
          ok: false,
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator.",
          quota,
        },
        request
      );
    }

    return jsonResponse(200, { ok: true, quota }, request);
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { ok: false, error: message }, request);
  }
}

export async function handleTutorScenarioStart(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const {
      languageCode,
      languageName,
      nativeName,
      level,
      userName,
      scenarioTitle,
      scenarioContext,
      includeSuggestions,
      clientUsedSeconds,
      clientUpdatedAtMs,
    } = body;

    if (!languageName && !languageCode) {
      return jsonResponse(
        400,
        { error: "languageName or languageCode is required." },
        request
      );
    }

    const identity = await resolveTutorIdentity(request, env);
    const quota = await getTutorQuotaStatus({
      env,
      email: identity.email,
      uid: identity.uid,
      idToken: identity.idToken,
      projectId: identity.projectId,
      databaseId: identity.databaseId,
      clientUsedSeconds:
        typeof clientUsedSeconds === "number" ? clientUsedSeconds : undefined,
      clientUpdatedAtMs:
        typeof clientUpdatedAtMs === "number" ? clientUpdatedAtMs : undefined,
      fallbackKey: identity.fallbackKey,
    });

    if (quota.blocked) {
      return jsonResponse(
        403,
        {
          ok: false,
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator.",
          quota,
        },
        request
      );
    }

    if (quota.isExpired && !quota.isPremium) {
      return jsonResponse(
        403,
        {
          ok: false,
          code: "TRIAL_EXPIRED",
          error:
            "Waktu Free Trial AI Tutor 10 menit Anda telah habis. Upgrade ke Superlingo PREMIUM untuk chat tanpa batas.",
          quota,
        },
        request
      );
    }

    const resolvedName =
      typeof userName === "string" && userName.trim()
        ? userName.trim()
        : identity.name;

    const result = await generateGroqTutorGreeting({
      env,
      languageCode: typeof languageCode === "string" ? languageCode : undefined,
      languageName: typeof languageName === "string" ? languageName : undefined,
      nativeName: typeof nativeName === "string" ? nativeName : undefined,
      level: typeof level === "string" ? level : undefined,
      userName: resolvedName,
      topicTitle:
        typeof scenarioTitle === "string" ? scenarioTitle : undefined,
      topicContext:
        typeof scenarioContext === "string" ? scenarioContext : undefined,
    });

    const withSuggestions = includeSuggestions !== false;
    return jsonResponse(
      200,
      {
        tutorName: result.tutorName,
        reply: result.reply,
        translationId: result.translationId,
        stepIndex: 0,
        isComplete: false,
        model: result.model,
        quota,
        ...(withSuggestions ? { suggestions: result.suggestions } : {}),
      },
      request
    );
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { error: message }, request);
  }
}

export async function handleTutorChat(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const {
      languageCode,
      languageName,
      nativeName,
      level,
      userName,
      scenarioTitle,
      scenarioContext,
      history,
      userMessage,
      includeSuggestions,
      deltaSeconds,
      clientUsedSeconds,
      clientUpdatedAtMs,
    } = body;

    if ((!languageName && !languageCode) || !userMessage) {
      return jsonResponse(
        400,
        { error: "languageName and userMessage are required." },
        request
      );
    }

    const identity = await resolveTutorIdentity(request, env);
    const quota = await recordTutorQuotaUsage({
      env,
      email: identity.email,
      uid: identity.uid,
      idToken: identity.idToken,
      projectId: identity.projectId,
      databaseId: identity.databaseId,
      deltaSeconds: typeof deltaSeconds === "number" ? deltaSeconds : 0,
      clientUsedSeconds:
        typeof clientUsedSeconds === "number" ? clientUsedSeconds : undefined,
      clientUpdatedAtMs:
        typeof clientUpdatedAtMs === "number" ? clientUpdatedAtMs : undefined,
      fallbackKey: identity.fallbackKey,
    });

    if (quota.blocked) {
      return jsonResponse(
        403,
        {
          ok: false,
          blocked: true,
          error: "Akun Anda telah diblokir oleh Administrator.",
          quota,
        },
        request
      );
    }

    if (quota.isExpired && !quota.isPremium) {
      return jsonResponse(
        403,
        {
          ok: false,
          code: "TRIAL_EXPIRED",
          error:
            "Waktu Free Trial AI Tutor 10 menit Anda telah habis. Upgrade ke Superlingo PREMIUM untuk chat tanpa batas.",
          quota,
        },
        request
      );
    }

    const resolvedName =
      typeof userName === "string" && userName.trim()
        ? userName.trim()
        : identity.name;

    const result = await generateGroqTutorReply({
      env,
      languageCode: typeof languageCode === "string" ? languageCode : undefined,
      languageName: typeof languageName === "string" ? languageName : undefined,
      nativeName: typeof nativeName === "string" ? nativeName : undefined,
      level: typeof level === "string" ? level : undefined,
      userName: resolvedName,
      topicTitle:
        typeof scenarioTitle === "string" ? scenarioTitle : undefined,
      topicContext:
        typeof scenarioContext === "string" ? scenarioContext : undefined,
      userMessage: String(userMessage),
      history: Array.isArray(history)
        ? (history as Array<{ role?: string; text?: string }>)
        : undefined,
    });

    const withSuggestions = includeSuggestions !== false;
    return jsonResponse(
      200,
      {
        tutorName: result.tutorName,
        reply: result.reply,
        translationId: result.translationId,
        hasMistake: result.hasMistake,
        mistakeExplanation: result.mistakeExplanation,
        nativeSuggestion: result.nativeSuggestion,
        xpEarned: result.xpEarned,
        stepIndex: 0,
        isComplete: false,
        model: result.model,
        quota,
        ...(withSuggestions ? { suggestions: result.suggestions } : {}),
      },
      request
    );
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { error: message }, request);
  }
}

export async function handleTutorIdeas(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const { languageCode, languageName, nativeName, history } = body;

    if (!languageName && !languageCode) {
      return jsonResponse(
        400,
        { error: "languageName or languageCode is required." },
        request
      );
    }

    const result = await generateGroqTutorIdeas({
      env,
      languageCode: typeof languageCode === "string" ? languageCode : undefined,
      languageName: typeof languageName === "string" ? languageName : undefined,
      nativeName: typeof nativeName === "string" ? nativeName : undefined,
      history: Array.isArray(history)
        ? (history as Array<{ role?: string; text?: string }>)
        : undefined,
    });

    return jsonResponse(200, { suggestions: result.suggestions }, request);
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { error: message }, request);
  }
}

export async function handleTutorExplainMistake(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const {
      languageName,
      nativeName,
      indonesianPrompt,
      expectedAnswer,
      userAnswer,
    } = body;

    if (!languageName || !expectedAnswer || !userAnswer) {
      return jsonResponse(
        400,
        { error: "languageName, expectedAnswer, and userAnswer are required." },
        request
      );
    }

    const ai = await getAiClient(env);
    const response = await generateContentWithRetry(ai, {
      contents: [
        `Target Language: ${String(languageName)} (${String(nativeName || languageName)})`,
        `Indonesian Meaning: "${String(indonesianPrompt || "")}"`,
        `Natural Native Target Sentence: "${String(expectedAnswer)}"`,
        `Learner's Attempt: "${String(userAnswer)}"`,
        "Explain clearly and warmly in Indonesian why the learner's attempt is incorrect or sounds unnatural, show how a real native speaker actually says it in everyday conversation, and invite them to try again.",
      ].join("\n"),
      config: {
        systemInstruction:
          "You are Superlingo's friendly native language coach speaking to an Indonesian learner. Never sound stiff or textbook-pedantic. Speak warmly in clear Indonesian, focusing on real-world native intuition.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            whyUnnatural: {
              type: Type.STRING,
              description:
                "Friendly Indonesian explanation of why the learner's phrasing is wrong or sounds unnatural.",
            },
            nativeWay: {
              type: Type.STRING,
              description: `How a real native speaker of ${String(languageName)} says it naturally in daily life.`,
            },
            breakdown: {
              type: Type.STRING,
              description:
                "Short practical grammar or word-order takeaway in Indonesian.",
            },
            encouragement: {
              type: Type.STRING,
              description:
                "Warm one-sentence encouragement in Indonesian inviting them to try again.",
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim()) as Record<
      string,
      unknown
    >;
    return jsonResponse(200, parsed, request);
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { error: message }, request);
  }
}

export async function handleTutorBasicLesson(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const { languageName, nativeName } = body;

    if (!languageName) {
      return jsonResponse(400, { error: "languageName is required." }, request);
    }

    const ai = await getAiClient(env);
    const response = await generateContentWithRetry(ai, {
      timeoutMs: 18_000,
      contents: `Create a complete absolute-beginner (zero prior knowledge) Indonesian-guided foundation lesson for learning ${String(languageName)} (${String(nativeName || languageName)}).
Include:
1) scriptOverviewId: 1-2 friendly Indonesian sentences explaining the script/alphabet and pronunciation rules of ${String(languageName)}.
2) letters: 6 essential letters, characters, syllables, or unique sound combinations in ${String(languageName)} with simple Indonesian reading guides (cara baca) and 1 short example word each.
3) words: 6 fundamental everyday survival words (like hello, water, coffee, please/give me, yes, thank you) with Indonesian reading guides (cara baca), Indonesian meaning, and a brief practical tip.
4) sentences: 2 super-simple everyday beginner sentences combining those basic words, each with full Indonesian reading guide, full sentence Indonesian translation, word-by-word breakdown (token, reading, meaningId), 2-3 distractor tokens, and a helpful Indonesian note.`,
      config: {
        systemInstruction:
          "You are Superlingo's friendly beginner language coach teaching Indonesian speakers from absolute zero. Explain every letter, sound, word, and sentence clearly in natural Indonesian so someone who has never seen the language before understands how to read, pronounce, and build sentences.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["scriptOverviewId", "letters", "words", "sentences"],
          properties: {
            scriptOverviewId: { type: Type.STRING },
            letters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: [
                  "symbol",
                  "name",
                  "readingGuide",
                  "exampleWord",
                  "exampleReading",
                  "exampleMeaningId",
                ],
                properties: {
                  symbol: { type: Type.STRING },
                  name: { type: Type.STRING },
                  readingGuide: { type: Type.STRING },
                  exampleWord: { type: Type.STRING },
                  exampleReading: { type: Type.STRING },
                  exampleMeaningId: { type: Type.STRING },
                },
              },
            },
            words: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["word", "readingGuide", "meaningId", "usageTipId"],
                properties: {
                  word: { type: Type.STRING },
                  readingGuide: { type: Type.STRING },
                  meaningId: { type: Type.STRING },
                  usageTipId: { type: Type.STRING },
                },
              },
            },
            sentences: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: [
                  "targetSentence",
                  "readingGuide",
                  "sentenceMeaningId",
                  "wordBreakdown",
                  "distractors",
                  "nativeNoteId",
                ],
                properties: {
                  targetSentence: { type: Type.STRING },
                  readingGuide: { type: Type.STRING },
                  sentenceMeaningId: { type: Type.STRING },
                  wordBreakdown: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["token", "reading", "meaningId"],
                      properties: {
                        token: { type: Type.STRING },
                        reading: { type: Type.STRING },
                        meaningId: { type: Type.STRING },
                      },
                    },
                  },
                  distractors: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  nativeNoteId: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim()) as Record<
      string,
      unknown
    >;
    return jsonResponse(
      200,
      {
        scriptOverviewId:
          typeof parsed.scriptOverviewId === "string"
            ? parsed.scriptOverviewId
            : `Mari kenali huruf, cara baca, dan kata dasar bahasa ${String(languageName)}.`,
        letters: Array.isArray(parsed.letters) ? parsed.letters : [],
        words: Array.isArray(parsed.words) ? parsed.words : [],
        sentences: Array.isArray(parsed.sentences) ? parsed.sentences : [],
      },
      request
    );
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { error: message }, request);
  }
}

export async function handleTutorLessonPack(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["POST"]);
  if (rejected) return rejected;

  try {
    const body = await parseJsonBody(request);
    const { languageName, nativeName, unitTitle, level } = body;

    if (!languageName || !unitTitle) {
      return jsonResponse(
        400,
        { error: "languageName and unitTitle are required." },
        request
      );
    }

    const ai = await getAiClient(env);
    const response = await generateContentWithRetry(ai, {
      timeoutMs: 18_000,
      contents: `Create 3 realistic, everyday conversational exercises for learning ${String(languageName)} (${String(nativeName || languageName)}) at ${String(level || "beginner")} level on the theme "${String(unitTitle)}". Use natural spoken phrasing—never stiff textbook sentences. Include wordBreakdown so learners can inspect the reading and Indonesian meaning of every word.`,
      config: {
        systemInstruction:
          "You design natural spoken language lessons for Indonesian learners. Each exercise must reflect authentic daily speech in the target language, with accurate Indonesian meanings and word-by-word glosses.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            exercises: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: {
                    type: Type.STRING,
                    description:
                      'Either "word-bank" or "speak". Make 2 word-bank and 1 speak exercise.',
                  },
                  indonesianPrompt: {
                    type: Type.STRING,
                    description: "Natural Indonesian sentence to translate or say.",
                  },
                  targetSentence: {
                    type: Type.STRING,
                    description: `Authentic everyday sentence in ${String(languageName)}.`,
                  },
                  romanization: {
                    type: Type.STRING,
                    description:
                      "Helpful pronunciation/romanization guide if non-Latin script, otherwise phonetic guide.",
                  },
                  words: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Exact ordered tokens of targetSentence.",
                  },
                  distractors: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "2-3 plausible distractor words in the target language.",
                  },
                  wordBreakdown: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        token: { type: Type.STRING },
                        reading: { type: Type.STRING },
                        meaningId: { type: Type.STRING },
                      },
                    },
                    description:
                      "Word-by-word translation and reading guide for each token in targetSentence.",
                  },
                  nativeNote: {
                    type: Type.STRING,
                    description: "Short cultural/native nuance tip in Indonesian.",
                  },
                },
              },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim()) as Record<
      string,
      unknown
    >;
    return jsonResponse(200, parsed, request);
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { error: message }, request);
  }
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function createWavBytesFromPcm(
  pcm: Uint8Array,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Uint8Array {
  const headerBuf = new ArrayBuffer(44);
  const view = new DataView(headerBuf);
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, "data");
  view.setUint32(40, pcm.byteLength, true);

  return concatUint8Arrays([new Uint8Array(headerBuf), pcm]);
}

function extractPcmInfoFromWavBytes(wavBytes: Uint8Array): {
  pcm: Uint8Array;
  sampleRate: number;
  channels: number;
} {
  if (wavBytes.byteLength < 44) {
    return { pcm: wavBytes, sampleRate: 24000, channels: 1 };
  }
  const view = new DataView(
    wavBytes.buffer,
    wavBytes.byteOffset,
    wavBytes.byteLength
  );
  const channels = Math.max(1, view.getUint16(22, true));
  const sampleRate = view.getUint32(24, true) || 24000;
  let offset = 12;
  while (offset + 8 <= wavBytes.byteLength) {
    const id = String.fromCharCode(
      wavBytes[offset],
      wavBytes[offset + 1],
      wavBytes[offset + 2],
      wavBytes[offset + 3]
    );
    const chunkSize = view.getUint32(offset + 4, true);
    if (id === "data") {
      const start = offset + 8;
      const end = Math.min(start + chunkSize, wavBytes.byteLength);
      return {
        pcm: wavBytes.subarray(start, end),
        sampleRate,
        channels,
      };
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  return { pcm: wavBytes.subarray(44), sampleRate, channels };
}

function cacheTtsWav(cacheKey: string, wavBytes: Uint8Array): void {
  if (ttsAudioCache.size >= 100) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey) ttsAudioCache.delete(oldestKey);
  }
  ttsAudioCache.set(cacheKey, wavBytes);
}

const EDGE_TTS_LANG_CANONICAL: Record<string, string> = {
  es: "es-ES",
  ja: "ja-JP",
  ko: "ko-KR",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
  zh: "zh-CN",
  ar: "ar-SA",
  pt: "pt-BR",
  ru: "ru-RU",
  nl: "nl-NL",
  th: "th-TH",
  vi: "vi-VN",
  tr: "tr-TR",
  hi: "hi-IN",
  en: "en-US",
  id: "id-ID",
  sv: "sv-SE",
  no: "nb-NO",
  nb: "nb-NO",
  da: "da-DK",
  fi: "fi-FI",
  pl: "pl-PL",
  cs: "cs-CZ",
  el: "el-GR",
  he: "he-IL",
  uk: "uk-UA",
  ro: "ro-RO",
  hu: "hu-HU",
  ms: "ms-MY",
  tl: "fil-PH",
  fil: "fil-PH",
  sw: "sw-KE",
  bn: "bn-BD",
  ta: "ta-IN",
  ur: "ur-PK",
  fa: "fa-IR",
  ca: "ca-ES",
  hr: "hr-HR",
  sk: "sk-SK",
  bg: "bg-BG",
  sr: "sr-RS",
  lt: "lt-LT",
  lv: "lv-LV",
  et: "et-EE",
  is: "is-IS",
};

function normalizeEdgeTtsSpeechLang(rawLang: string): string {
  const clean = String(rawLang || "").trim().replace(/_/g, "-");
  if (!clean) return "en-US";
  const lower = clean.toLowerCase();
  if (EDGE_TTS_LANG_CANONICAL[lower]) return EDGE_TTS_LANG_CANONICAL[lower];
  const parts = clean.split("-").filter(Boolean);
  if (parts.length === 1) {
    return EDGE_TTS_LANG_CANONICAL[parts[0].toLowerCase()] || parts[0].toLowerCase();
  }
  return `${parts[0].toLowerCase()}-${parts[1].length === 2 ? parts[1].toUpperCase() : parts[1]}`;
}

async function synthesizeTtsWavBytes(
  env: EdgeTutorEnv,
  rawText: string,
  speechLang: string
): Promise<Uint8Array> {
  const cleanText = rawText.trim().slice(0, 500);
  const normalizedLang = normalizeEdgeTtsSpeechLang(speechLang);
  const cacheKey = `${normalizedLang}::${cleanText}`;
  const cached = ttsAudioCache.get(cacheKey);
  if (cached) return cached;

  const existing = ttsInFlight.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    const ai = await getAiClient(env, "v1beta");
    const baseLang = normalizedLang.split("-")[0];
    const candidateLangs =
      baseLang && baseLang !== normalizedLang.toLowerCase()
        ? [normalizedLang, baseLang]
        : [normalizedLang];

    let interaction: Awaited<ReturnType<typeof ai.interactions.create>> | undefined;
    let lastErr: unknown;
    for (const langAttempt of candidateLangs) {
      const styleHint = langAttempt
        ? `Natural native speaker of language ${langAttempt}, pronouncing clearly and slightly slowly for a language learner.`
        : "Natural native speaker pronouncing clearly and slightly slowly for a language learner.";

      for (const delayMs of [0, 500]) {
        if (delayMs > 0) await sleep(delayMs);
        try {
          interaction = await ai.interactions.create({
            model: TTS_MODEL,
            input: [
              {
                type: "text",
                text: cleanText,
                annotations: [
                  {
                    type: "speech_metadata",
                    style: styleHint,
                  },
                ],
              },
            ],
            response_format: { type: "audio" },
            generation_config: {
              speech_config: [
                {
                  language: langAttempt || "en-US",
                  voice: "Kore",
                },
              ],
            },
          });
          break;
        } catch (err) {
          lastErr = err;
          if (!isTransientOverload(err)) {
            break;
          }
        }
      }
      if (interaction && "output_audio" in interaction && interaction.output_audio?.data) {
        break;
      }
    }

    if (!interaction || !("output_audio" in interaction)) {
      throw lastErr || new Error("TTS generation failed.");
    }

    const base64Audio = interaction.output_audio?.data;
    if (!base64Audio) {
      throw new Error("No audio returned by TTS model.");
    }

    const wavBytes = decodeBase64ToBytes(base64Audio);
    cacheTtsWav(cacheKey, wavBytes);
    return wavBytes;
  })();

  ttsInFlight.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    ttsInFlight.delete(cacheKey);
  }
}

async function extractTtsParams(
  request: Request
): Promise<{ rawText: string; speechLang: string }> {
  if (request.method.toUpperCase() === "GET") {
    const url = new URL(request.url);
    return {
      rawText: (url.searchParams.get("text") || "").trim(),
      speechLang: (url.searchParams.get("speechLang") || "").trim(),
    };
  }
  const body = await parseJsonBody(request);
  return {
    rawText: typeof body.text === "string" ? body.text.trim() : "",
    speechLang: typeof body.speechLang === "string" ? body.speechLang.trim() : "",
  };
}

function buildAudioCorsHeaders(request: Request): Record<string, string> {
  return {
    ...buildCorsHeaders(request),
    "Access-Control-Expose-Headers":
      "X-Audio-Sample-Rate, X-Audio-Channels, Content-Range, Content-Length",
  };
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function handleTtsUnary(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET", "POST"]);
  if (rejected) return rejected;

  try {
    const { rawText, speechLang } = await extractTtsParams(request);
    if (!rawText) {
      return jsonResponse(400, { error: "text is required." }, request);
    }

    const wavBytes = await synthesizeTtsWavBytes(env, rawText, speechLang);
    const range = request.headers.get("range");
    const cors = buildAudioCorsHeaders(request);

    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      const start = match && match[1] ? Number(match[1]) : 0;
      const end =
        match && match[2]
          ? Math.min(Number(match[2]), wavBytes.byteLength - 1)
          : wavBytes.byteLength - 1;
      if (start >= 0 && start <= end && end < wavBytes.byteLength) {
        const slice = wavBytes.subarray(start, end + 1);
        return new Response(toArrayBuffer(slice), {
          status: 206,
          headers: {
            ...cors,
            "Content-Type": "audio/wav",
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=86400",
            "Content-Range": `bytes ${start}-${end}/${wavBytes.byteLength}`,
            "Content-Length": String(slice.byteLength),
          },
        });
      }
    }

    return new Response(toArrayBuffer(wavBytes), {
      status: 200,
      headers: {
        ...cors,
        "Content-Type": "audio/wav",
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400",
        "Content-Length": String(wavBytes.byteLength),
      },
    });
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { error: message }, request);
  }
}

export async function handleTtsStream(
  context: EdgeTutorContext
): Promise<Response> {
  const { request, env } = context;
  const rejected = handlePreflightOrMethod(request, ["GET", "POST"]);
  if (rejected) return rejected;

  try {
    const { rawText, speechLang } = await extractTtsParams(request);
    const cleanText = rawText.trim().slice(0, 500);
    if (!cleanText) {
      return jsonResponse(400, { error: "text is required." }, request);
    }

    const normalizedLang = normalizeEdgeTtsSpeechLang(speechLang);
    const cors = buildAudioCorsHeaders(request);
    const cacheKey = `${normalizedLang}::${cleanText}`;
    const cached = ttsAudioCache.get(cacheKey);
    if (cached) {
      const { pcm, sampleRate, channels } = extractPcmInfoFromWavBytes(cached);
      return new Response(toArrayBuffer(pcm), {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": "audio/l16",
          "X-Audio-Sample-Rate": String(sampleRate),
          "X-Audio-Channels": String(channels),
          "Cache-Control": "no-store",
        },
      });
    }

    const existing = ttsInFlight.get(cacheKey);
    if (existing) {
      const wavBytes = await existing;
      const { pcm, sampleRate, channels } = extractPcmInfoFromWavBytes(wavBytes);
      return new Response(toArrayBuffer(pcm), {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": "audio/l16",
          "X-Audio-Sample-Rate": String(sampleRate),
          "X-Audio-Channels": String(channels),
          "Cache-Control": "no-store",
        },
      });
    }

    const ai = await getAiClient(env, "v1beta");
    const styleHint = normalizedLang
      ? `Natural native speaker of language ${normalizedLang}, pronouncing clearly and slightly slowly for a language learner.`
      : "Natural native speaker pronouncing clearly and slightly slowly for a language learner.";

    const upstreamStream = await ai.interactions.create({
      model: TTS_MODEL,
      input: [
        {
          type: "text",
          text: cleanText,
          annotations: [
            {
              type: "speech_metadata",
              style: styleHint,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: normalizedLang || "en-US",
            voice: "Kore",
          },
        ],
      },
      stream: true,
    });

    const pcmChunks: Uint8Array[] = [];
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const event of upstreamStream) {
            if (
              event.event_type === "step.delta" &&
              event.delta?.type === "audio" &&
              event.delta.data
            ) {
              const chunk = decodeBase64ToBytes(event.delta.data);
              if (chunk.byteLength > 0) {
                pcmChunks.push(chunk);
                controller.enqueue(chunk);
              }
            }
          }
          if (pcmChunks.length > 0) {
            const fullPcm = concatUint8Arrays(pcmChunks);
            const wavBytes = createWavBytesFromPcm(fullPcm, 24000, 1, 16);
            cacheTtsWav(cacheKey, wavBytes);
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        ...cors,
        "Content-Type": "audio/l16",
        "X-Audio-Sample-Rate": "24000",
        "X-Audio-Channels": "1",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const { status, message } = parseFriendlyApiError(error);
    return jsonResponse(status, { error: message }, request);
  }
}

export async function handleHealthCheck(
  request: Request,
  env?: EdgeTutorEnv
): Promise<Response> {
  const [hasGeminiKey, hasGroqKey] = await Promise.all([
    resolveGeminiApiKey(env),
    resolveGroqApiKey(env),
  ]);
  return jsonResponse(
    200,
    {
      ok: true,
      service: "superlingo-tutor",
      geminiConfigured: Boolean(hasGeminiKey),
      groqConfigured: Boolean(hasGroqKey),
    },
    request
  );
}
