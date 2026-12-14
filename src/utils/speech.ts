import { buildApiUrl } from "../lib/api";

export interface SpeakOptions {
  onLoading?: () => void;
  onError?: (message: string) => void;
  rate?: number;
}

const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

const SPEECH_LANG_CANONICAL: Record<string, string> = {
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
  in: "id-ID",
  sv: "sv-SE",
  no: "nb-NO",
  nb: "nb-NO",
  da: "da-DK",
  fi: "fi-FI",
  pl: "pl-PL",
  cs: "cs-CZ",
  el: "el-GR",
  he: "he-IL",
  iw: "he-IL",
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

const SPEECH_LANG_FALLBACK_MAP: Record<string, string[]> = {
  "ar-sa": [
    "ar-sa",
    "ar-eg",
    "ar-ae",
    "ar-001",
    "ar-jo",
    "ar-kw",
    "ar-lb",
    "ar-ma",
    "ar-qa",
    "ar-bh",
    "ar-om",
    "ar",
  ],
  "ja-jp": ["ja-jp", "ja"],
  "ko-kr": ["ko-kr", "ko"],
  "zh-cn": [
    "zh-cn",
    "zh-hans-cn",
    "cmn-hans-cn",
    "cmn-cn",
    "zh-hans",
    "cmn",
    "zh-sg",
    "zh-tw",
    "zh-hk",
    "zh",
  ],
  "es-es": ["es-es", "es-419", "es-mx", "es-us", "es-ar", "es"],
  "pt-br": ["pt-br", "pt-pt", "pt"],
  "en-us": ["en-us", "en-gb", "en-au", "en-ca", "en-in", "en"],
  "fr-fr": ["fr-fr", "fr-ca", "fr-be", "fr-ch", "fr"],
  "de-de": ["de-de", "de-at", "de-ch", "de"],
  "it-it": ["it-it", "it-ch", "it"],
  "ru-ru": ["ru-ru", "ru"],
  "nl-nl": ["nl-nl", "nl-be", "nl"],
  "th-th": ["th-th", "th"],
  "vi-vn": ["vi-vn", "vi"],
  "tr-tr": ["tr-tr", "tr"],
  "hi-in": ["hi-in", "hi"],
  "id-id": ["id-id", "in-id", "id", "in"],
  "sv-se": ["sv-se", "sv"],
  "nb-no": ["nb-no", "no-no", "nb", "no", "nn-no", "nn"],
  "da-dk": ["da-dk", "da"],
  "fi-fi": ["fi-fi", "fi"],
  "pl-pl": ["pl-pl", "pl"],
  "cs-cz": ["cs-cz", "cs"],
  "el-gr": ["el-gr", "el"],
  "he-il": ["he-il", "iw-il", "he", "iw"],
  "uk-ua": ["uk-ua", "uk"],
  "ro-ro": ["ro-ro", "ro"],
  "hu-hu": ["hu-hu", "hu"],
  "ms-my": ["ms-my", "ms", "id-id", "in-id", "id"],
  "fil-ph": ["fil-ph", "tl-ph", "fil", "tl"],
  "sw-ke": ["sw-ke", "sw-tz", "sw"],
  "bn-bd": ["bn-bd", "bn-in", "bn"],
  "ta-in": ["ta-in", "ta-lk", "ta-sg", "ta-my", "ta"],
  "ur-pk": ["ur-pk", "ur-in", "ur"],
  "fa-ir": ["fa-ir", "fa"],
  "ca-es": ["ca-es", "ca"],
  "hr-hr": ["hr-hr", "hr"],
  "sk-sk": ["sk-sk", "sk"],
  "bg-bg": ["bg-bg", "bg"],
  "sr-rs": ["sr-rs", "sr"],
  "lt-lt": ["lt-lt", "lt"],
  "lv-lv": ["lv-lv", "lv"],
  "et-ee": ["et-ee", "et"],
  "is-is": ["is-is", "is"],
};

let sharedAudioCtx: AudioContext | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let audioElementUnlocked = false;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeStreamSources: AudioBufferSourceNode[] = [];
let activeAbortController: AbortController | null = null;
let activeFallbackTimer: number | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeGeneration = 0;
let serverTtsCooldownUntil = 0;
let cachedSpeechVoices: SpeechSynthesisVoice[] = [];

const wavCache = new Map<string, ArrayBuffer>();
const decodedBufferCache = new Map<string, AudioBuffer>();
const blobUrlCache = new Map<string, string>();
const inFlightTts = new Map<string, Promise<ArrayBuffer>>();

const voiceWaiterListeners = new Set<() => void>();

export function normalizeSpeechLang(speechLang: string): string {
  try {
    const raw = String(speechLang || "")
      .trim()
      .replace(/_/g, "-");
    if (!raw) return "en-US";
    const lower = raw.toLowerCase();
    if (SPEECH_LANG_CANONICAL[lower]) {
      return SPEECH_LANG_CANONICAL[lower];
    }
    const parts = raw.split("-").filter(Boolean);
    if (parts.length === 1) {
      const mapped = SPEECH_LANG_CANONICAL[parts[0].toLowerCase()];
      return mapped || parts[0].toLowerCase();
    }
    const langPart = parts[0].toLowerCase();
    const mappedLang = langPart === "in" ? "id" : langPart === "iw" ? "he" : langPart;
    const regionPart = parts[1].length === 2 ? parts[1].toUpperCase() : parts[1];
    const rest = parts.slice(2);
    return [mappedLang, regionPart, ...rest].join("-");
  } catch {
    return "en-US";
  }
}

export function getSpeechLangFallbacks(speechLang: string): string[] {
  const normalized = normalizeSpeechLang(speechLang).toLowerCase();
  const base = normalized.split("-")[0];
  const preset = SPEECH_LANG_FALLBACK_MAP[normalized];
  if (preset) {
    return Array.from(new Set([normalized, ...preset, base].filter(Boolean)));
  }
  return Array.from(new Set([normalized, base].filter(Boolean)));
}

function clampRate(rate: unknown, fallback = 1): number {
  if (typeof rate !== "number" || !Number.isFinite(rate)) return fallback;
  return Math.min(1.5, Math.max(0.55, rate));
}

function isServerTtsInCooldown(): boolean {
  return Date.now() < serverTtsCooldownUntil;
}

function markServerTtsCooldown(ms = 30_000): void {
  serverTtsCooldownUntil = Date.now() + ms;
}

function clearServerTtsCooldown(): void {
  serverTtsCooldownUntil = 0;
}

function notifyVoiceWaiters(): void {
  try {
    for (const listener of Array.from(voiceWaiterListeners)) {
      try {
        listener();
      } catch {
        // ignore individual listener errors
      }
    }
  } catch {
    // ignore
  }
}

function readSystemSpeechVoices(): SpeechSynthesisVoice[] {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return [];
    }
    const voices = window.speechSynthesis.getVoices();
    if (Array.isArray(voices) && voices.length > 0) {
      cachedSpeechVoices = voices;
      return voices;
    }
    return cachedSpeechVoices;
  } catch {
    return cachedSpeechVoices;
  }
}

function warmUpSpeechVoices(): void {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    readSystemSpeechVoices();

    const handleVoicesChanged = () => {
      try {
        const updated = synth.getVoices();
        if (Array.isArray(updated) && updated.length > 0) {
          cachedSpeechVoices = updated;
        }
      } catch {
        // ignore getVoices failure inside voiceschanged
      }
      notifyVoiceWaiters();
    };

    try {
      synth.onvoiceschanged = handleVoicesChanged;
    } catch {
      // ignore if onvoiceschanged is read-only on certain browsers
    }

    try {
      synth.addEventListener?.("voiceschanged", handleVoicesChanged);
    } catch {
      // ignore addEventListener errors
    }
  } catch {
    // ignore speechSynthesis warmup failures
  }
}

if (typeof window !== "undefined") {
  warmUpSpeechVoices();
}

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (sharedAudioCtx && sharedAudioCtx.state !== "closed") {
    return sharedAudioCtx;
  }
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const AudioCtx = win.AudioContext || win.webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    sharedAudioCtx = new AudioCtx();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function getSharedAudioElement(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") return null;
  if (!sharedAudioEl) {
    try {
      const el = new Audio();
      el.preload = "auto";
      el.setAttribute("playsinline", "true");
      el.setAttribute("webkit-playsinline", "true");
      sharedAudioEl = el;
    } catch {
      return null;
    }
  }
  return sharedAudioEl;
}

function unlockAudioElementSynchronously(): void {
  if (audioElementUnlocked) return;
  const el = getSharedAudioElement();
  if (!el) return;
  try {
    el.muted = true;
    el.volume = 0;
    el.src = SILENT_WAV_DATA_URI;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          audioElementUnlocked = true;
          try {
            if (el.src === SILENT_WAV_DATA_URI) {
              el.pause();
              el.currentTime = 0;
              el.muted = false;
              el.volume = 1;
            }
          } catch {
            // ignore cleanup error
          }
        })
        .catch(() => {
          // ignore if browser blocks silent unlock
        });
    } else {
      audioElementUnlocked = true;
    }
  } catch {
    // ignore HTMLAudioElement unlock failure
  }
}

function unlockWebAudioSynchronously(unlockElement = true): void {
  const ctx = getSharedAudioContext();
  if (ctx) {
    try {
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore Web Audio unlock failure
    }
  }
  if (unlockElement) {
    unlockAudioElementSynchronously();
  }
}

async function resumeAudioContextWithTimeout(
  ctx: AudioContext,
  timeoutMs = 240
): Promise<boolean> {
  try {
    const initialState = ctx.state as AudioContextState;
    if (initialState === "running") return true;
    if (initialState !== "suspended") return false;
    await Promise.race([
      ctx.resume().catch(() => undefined),
      new Promise<void>((resolve) => {
        if (typeof window !== "undefined") {
          window.setTimeout(resolve, timeoutMs);
        } else {
          resolve();
        }
      }),
    ]);
    return (ctx.state as AudioContextState) === "running";
  } catch {
    return false;
  }
}

export function unlockSpeechAudio(): void {
  try {
    unlockWebAudioSynchronously(true);
    readSystemSpeechVoices();
  } catch {
    // ignore unlock failures
  }
}

function cleanupActiveAudio(): boolean {
  let cancelledSpeech = false;

  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      // ignore
    }
    activeAbortController = null;
  }

  if (activeFallbackTimer !== null && typeof window !== "undefined") {
    try {
      window.clearTimeout(activeFallbackTimer);
    } catch {
      // ignore
    }
    activeFallbackTimer = null;
  }

  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore if already stopped
    }
    activeBufferSource = null;
  }

  if (activeStreamSources.length > 0) {
    for (const src of activeStreamSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore if already stopped
      }
    }
    activeStreamSources = [];
  }

  if (sharedAudioEl) {
    try {
      sharedAudioEl.onplaying = null;
      sharedAudioEl.onloadedmetadata = null;
      sharedAudioEl.onended = null;
      sharedAudioEl.onerror = null;
      sharedAudioEl.pause();
      sharedAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }

  const hadActiveUtterance = Boolean(activeUtterance);
  activeUtterance = null;
  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const synth = window.speechSynthesis;
      const wasBusy = Boolean(hadActiveUtterance || synth.speaking || synth.pending);
      synth.cancel();
      if (wasBusy) {
        cancelledSpeech = true;
      }
    }
  } catch {
    // ignore speechSynthesis cancel errors on unsupported devices
  }

  return cancelledSpeech;
}

export function stopSpeaking(): void {
  activeGeneration += 1;
  cleanupActiveAudio();
}

function cacheDecodedBuffer(key: string, buffer: AudioBuffer): void {
  if (decodedBufferCache.size >= 150) {
    const oldest = decodedBufferCache.keys().next().value;
    if (oldest) {
      decodedBufferCache.delete(oldest);
    }
  }
  decodedBufferCache.set(key, buffer);
}

function getOrCreateBlobUrl(key: string, buf: ArrayBuffer): string | null {
  const existing = blobUrlCache.get(key);
  if (existing) return existing;
  try {
    const blob = new Blob([buf], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    blobUrlCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

function cacheWavBuffer(key: string, buf: ArrayBuffer): void {
  if (wavCache.size >= 150) {
    const oldest = wavCache.keys().next().value;
    if (oldest) {
      wavCache.delete(oldest);
      const oldUrl = blobUrlCache.get(oldest);
      if (oldUrl) {
        try {
          if (sharedAudioEl?.src !== oldUrl) {
            URL.revokeObjectURL(oldUrl);
          }
        } catch {
          // ignore
        }
        blobUrlCache.delete(oldest);
      }
    }
  }
  wavCache.set(key, buf);
  getOrCreateBlobUrl(key, buf);

  const ctx = getSharedAudioContext();
  if (ctx && !decodedBufferCache.has(key)) {
    const decoded = decodeWavPcmToAudioBuffer(ctx, buf);
    if (decoded) {
      cacheDecodedBuffer(key, decoded);
    }
  }
}

function buildWavFromPcmBytes(
  pcmBytes: Uint8Array,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): ArrayBuffer {
  const wav = new ArrayBuffer(44 + pcmBytes.byteLength);
  const view = new DataView(wav);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmBytes.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, pcmBytes.byteLength, true);
  new Uint8Array(wav, 44).set(pcmBytes);
  return wav;
}

async function fetchTtsWav(text: string, speechLang: string): Promise<ArrayBuffer> {
  const normalizedLang = normalizeSpeechLang(speechLang);
  const key = `${normalizedLang}::${text}`;
  const cached = wavCache.get(key);
  if (cached) return cached;

  const existing = inFlightTts.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const controller = new AbortController();
    const timer =
      typeof window !== "undefined"
        ? window.setTimeout(() => controller.abort(), 7000)
        : null;
    try {
      const res = await fetch(buildApiUrl("/api/tts"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, speechLang: normalizedLang }),
        signal: controller.signal,
      });
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (!res.ok || contentType.includes("text/html")) {
        if (res.status === 404 || res.status === 405 || contentType.includes("text/html")) {
          markServerTtsCooldown(30_000);
        }
        throw new Error(`TTS failed with status ${res.status}`);
      }
      const buf = await res.arrayBuffer();
      if (!buf || buf.byteLength < 44) {
        throw new Error("Invalid audio buffer returned.");
      }
      clearServerTtsCooldown();
      cacheWavBuffer(key, buf);
      return buf;
    } finally {
      if (timer !== null && typeof window !== "undefined") {
        window.clearTimeout(timer);
      }
    }
  })();

  inFlightTts.set(key, promise);
  try {
    return await promise;
  } finally {
    inFlightTts.delete(key);
  }
}

export function prefetchNativeAudio(
  items: Array<{ text: string; speechLang: string }>,
  limit = 4
): void {
  try {
    if (typeof window === "undefined" || isServerTtsInCooldown()) return;
    const seen = new Set<string>();
    const queue = items
      .map((item) => ({
        text: String(item.text || "").trim(),
        speechLang: normalizeSpeechLang(item.speechLang),
      }))
      .filter((item) => {
        if (!item.text) return false;
        const key = `${item.speechLang}::${item.text}`;
        if (seen.has(key) || wavCache.has(key) || decodedBufferCache.has(key)) {
          return false;
        }
        seen.add(key);
        return true;
      })
      .slice(0, limit);

    if (queue.length === 0) return;

    const workerCount = Math.min(2, queue.length);
    let nextIdx = 0;

    for (let w = 0; w < workerCount; w++) {
      void (async () => {
        while (nextIdx < queue.length && !isServerTtsInCooldown()) {
          const item = queue[nextIdx++];
          if (!item) break;
          try {
            await fetchTtsWav(item.text, item.speechLang);
          } catch {
            // ignore prefetch failure
          }
        }
      })();
    }
  } catch {
    // ignore prefetch setup errors
  }
}

function decodeWavPcmToAudioBuffer(
  ctx: AudioContext,
  wavBuffer: ArrayBuffer
): AudioBuffer | null {
  try {
    if (wavBuffer.byteLength < 44) return null;
    const view = new DataView(wavBuffer);
    const channels = Math.max(1, view.getUint16(22, true));
    const sampleRate = view.getUint32(24, true) || 24000;
    const bitsPerSample = view.getUint16(34, true) || 16;
    if (bitsPerSample !== 16) return null;

    let offset = 12;
    let dataOffset = 44;
    let dataSize = wavBuffer.byteLength - 44;
    while (offset + 8 <= wavBuffer.byteLength) {
      const id = String.fromCharCode(
        view.getUint8(offset),
        view.getUint8(offset + 1),
        view.getUint8(offset + 2),
        view.getUint8(offset + 3)
      );
      const chunkSize = view.getUint32(offset + 4, true);
      if (id === "data") {
        dataOffset = offset + 8;
        dataSize = Math.min(chunkSize, wavBuffer.byteLength - dataOffset);
        break;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }

    const totalSamples = Math.floor(dataSize / (2 * channels));
    if (totalSamples <= 0) return null;

    const audioBuffer = ctx.createBuffer(channels, totalSamples, sampleRate);
    for (let ch = 0; ch < channels; ch++) {
      const channelData = audioBuffer.getChannelData(ch);
      for (let i = 0; i < totalSamples; i++) {
        const byteIdx = dataOffset + (i * channels + ch) * 2;
        if (byteIdx + 1 < wavBuffer.byteLength) {
          channelData[i] = view.getInt16(byteIdx, true) / 32768;
        }
      }
    }
    return audioBuffer;
  } catch {
    return null;
  }
}

function playDecodedBufferSynchronously(
  ctx: AudioContext,
  buffer: AudioBuffer,
  gen: number,
  playbackRate = 1,
  onStart?: () => void,
  onEnd?: () => void
): boolean {
  if (gen !== activeGeneration) return true;
  if (ctx.state !== "running") return false;

  try {
    const safeRate = clampRate(playbackRate, 1);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = safeRate;
    source.connect(ctx.destination);
    activeBufferSource = source;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (activeFallbackTimer !== null && typeof window !== "undefined") {
        window.clearTimeout(activeFallbackTimer);
        activeFallbackTimer = null;
      }
      if (activeBufferSource === source) {
        activeBufferSource = null;
      }
      if (gen === activeGeneration) {
        onEnd?.();
      }
    };

    onStart?.();
    source.onended = finish;
    source.start(0);

    if (typeof window !== "undefined") {
      const expectedMs = Math.max(
        400,
        Math.ceil((buffer.duration / safeRate) * 1000) + 650
      );
      activeFallbackTimer = window.setTimeout(finish, expectedMs);
    }
    return true;
  } catch {
    return false;
  }
}

async function playWavViaAudioContext(
  cacheKey: string,
  wavBuffer: ArrayBuffer,
  gen: number,
  playbackRate = 1,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  if (gen !== activeGeneration) return true;

  const ctx = getSharedAudioContext();
  if (!ctx) return false;

  try {
    const running = await resumeAudioContextWithTimeout(ctx, 250);
    if (!running || gen !== activeGeneration) {
      return gen !== activeGeneration;
    }

    let decoded: AudioBuffer | null =
      decodedBufferCache.get(cacheKey) || decodeWavPcmToAudioBuffer(ctx, wavBuffer);
    if (!decoded) {
      decoded = await ctx.decodeAudioData(wavBuffer.slice(0));
    }
    if (decoded) {
      cacheDecodedBuffer(cacheKey, decoded);
    }
    if (gen !== activeGeneration) return true;
    if (!decoded) return false;

    return playDecodedBufferSynchronously(ctx, decoded, gen, playbackRate, onStart, onEnd);
  } catch {
    return false;
  }
}

async function playStreamedTtsPcm(
  text: string,
  speechLang: string,
  cacheKey: string,
  gen: number,
  playbackRate = 1,
  onStart?: () => void,
  onEnd?: () => void
): Promise<"played" | "aborted" | "fallback" | "server_error"> {
  if (gen !== activeGeneration) return "aborted";
  if (isServerTtsInCooldown()) return "fallback";

  const ctx = getSharedAudioContext();
  if (!ctx) return "fallback";

  // Ensure AudioContext is actually running before committing to raw L16 streaming
  const runningBeforeStream = await resumeAudioContextWithTimeout(ctx, 220);
  if (gen !== activeGeneration) return "aborted";
  if (!runningBeforeStream) {
    return "fallback";
  }

  const controller = new AbortController();
  activeAbortController = controller;
  let timedOut = false;
  const streamTimer =
    typeof window !== "undefined"
      ? window.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, 6500)
      : null;

  try {
    const res = await fetch(buildApiUrl("/api/tts/stream"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, speechLang }),
      signal: controller.signal,
    });
    if (streamTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(streamTimer);
    }

    if (gen !== activeGeneration) return "aborted";

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (!res.ok || !res.body || contentType.includes("text/html")) {
      if (res.status === 404 || res.status === 405 || contentType.includes("text/html")) {
        markServerTtsCooldown(30_000);
      }
      return "server_error";
    }

    clearServerTtsCooldown();

    const sampleRate = Number(res.headers.get("X-Audio-Sample-Rate")) || 24000;
    const channels = Math.max(1, Number(res.headers.get("X-Audio-Channels")) || 1);
    const bytesPerFrame = channels * 2;
    const safeRate = clampRate(playbackRate, 1);

    const stillRunning = await resumeAudioContextWithTimeout(ctx, 180);
    if (gen !== activeGeneration) return "aborted";
    if (!stillRunning) {
      try {
        await res.body.cancel();
      } catch {
        // ignore
      }
      return "fallback";
    }

    const reader = res.body.getReader();
    let leftover = new Uint8Array(0);
    let nextStartTime = ctx.currentTime + 0.015;
    let started = false;
    const rawPcmChunks: Uint8Array[] = [];
    let totalPcmBytes = 0;

    const schedulePcmBytes = (pcmBytes: Uint8Array) => {
      const totalFrames = Math.floor(pcmBytes.byteLength / bytesPerFrame);
      if (totalFrames <= 0 || gen !== activeGeneration) return;

      const usableBytes = totalFrames * bytesPerFrame;
      rawPcmChunks.push(pcmBytes.subarray(0, usableBytes));
      totalPcmBytes += usableBytes;

      const audioBuffer = ctx.createBuffer(channels, totalFrames, sampleRate);
      const view = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, usableBytes);

      for (let ch = 0; ch < channels; ch++) {
        const channelData = audioBuffer.getChannelData(ch);
        for (let i = 0; i < totalFrames; i++) {
          const byteOffset = (i * channels + ch) * 2;
          channelData[i] = view.getInt16(byteOffset, true) / 32768;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = safeRate;
      source.connect(ctx.destination);
      activeStreamSources.push(source);

      const startAt = Math.max(ctx.currentTime + 0.008, nextStartTime);
      source.start(startAt);
      nextStartTime = startAt + audioBuffer.duration / safeRate;

      if (!started) {
        started = true;
        onStart?.();
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (gen !== activeGeneration) {
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
        return "aborted";
      }

      if (value && value.byteLength > 0) {
        let combined: Uint8Array;
        if (leftover.byteLength > 0) {
          combined = new Uint8Array(leftover.byteLength + value.byteLength);
          combined.set(leftover, 0);
          combined.set(value, leftover.byteLength);
        } else {
          combined = value;
        }

        const remainderCount = combined.byteLength % bytesPerFrame;
        const usableLength = combined.byteLength - remainderCount;
        if (usableLength > 0) {
          schedulePcmBytes(combined.subarray(0, usableLength));
        }
        leftover =
          remainderCount > 0 ? combined.slice(usableLength) : new Uint8Array(0);
      }

      if (done) {
        break;
      }
    }

    if (activeAbortController === controller) {
      activeAbortController = null;
    }

    if (gen !== activeGeneration) return "aborted";
    if (!started || totalPcmBytes === 0) {
      return "fallback";
    }

    const mergedPcm = new Uint8Array(totalPcmBytes);
    let writeOffset = 0;
    for (const part of rawPcmChunks) {
      mergedPcm.set(part, writeOffset);
      writeOffset += part.byteLength;
    }
    const wavBuf = buildWavFromPcmBytes(mergedPcm, sampleRate, channels, 16);
    cacheWavBuffer(cacheKey, wavBuf);

    const finalSource = activeStreamSources[activeStreamSources.length - 1];
    if (finalSource && ctx.currentTime < nextStartTime - 0.01) {
      let ended = false;
      const finishStream = () => {
        if (ended) return;
        ended = true;
        if (activeFallbackTimer !== null && typeof window !== "undefined") {
          window.clearTimeout(activeFallbackTimer);
          activeFallbackTimer = null;
        }
        activeStreamSources = [];
        if (gen === activeGeneration) {
          onEnd?.();
        }
      };
      finalSource.onended = finishStream;
      const remainingMs = Math.max(
        200,
        Math.ceil((nextStartTime - ctx.currentTime) * 1000) + 450
      );
      activeFallbackTimer = window.setTimeout(finishStream, remainingMs);
    } else {
      activeStreamSources = [];
      onEnd?.();
    }

    return "played";
  } catch (err) {
    if (streamTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(streamTimer);
    }
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
    if (timedOut) {
      return "fallback";
    }
    if (gen !== activeGeneration || (err instanceof DOMException && err.name === "AbortError")) {
      return "aborted";
    }
    return "fallback";
  }
}

function getVoicesWithWait(timeoutMs = 220): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    try {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        resolve([]);
        return;
      }

      const current = window.speechSynthesis.getVoices();
      if (Array.isArray(current) && current.length > 0) {
        cachedSpeechVoices = current;
        resolve(current);
        return;
      }

      if (cachedSpeechVoices.length > 0) {
        resolve(cachedSpeechVoices);
        return;
      }

      let settled = false;
      let timerId: number | null = null;

      const finish = () => {
        if (settled) return;
        settled = true;
        try {
          voiceWaiterListeners.delete(finish);
          window.speechSynthesis.removeEventListener?.("voiceschanged", finish);
        } catch {
          // ignore listener cleanup errors
        }
        if (timerId !== null) {
          try {
            window.clearTimeout(timerId);
          } catch {
            // ignore timer cleanup errors
          }
          timerId = null;
        }
        try {
          const voices = window.speechSynthesis.getVoices();
          if (Array.isArray(voices) && voices.length > 0) {
            cachedSpeechVoices = voices;
            resolve(voices);
            return;
          }
        } catch {
          // ignore getVoices errors
        }
        resolve(cachedSpeechVoices);
      };

      voiceWaiterListeners.add(finish);
      try {
        window.speechSynthesis.addEventListener?.("voiceschanged", finish);
      } catch {
        // fallback handled by warmUpSpeechVoices onvoiceschanged + voiceWaiterListeners
      }

      timerId = window.setTimeout(finish, timeoutMs);
    } catch {
      resolve(cachedSpeechVoices);
    }
  });
}

function getNaturalVoiceScore(voice: SpeechSynthesisVoice): number {
  try {
    const label = `${voice.name || ""} ${voice.voiceURI || ""}`.toLowerCase();
    let score = 0;
    if (label.includes("natural")) score += 45;
    if (label.includes("neural")) score += 40;
    if (label.includes("enhanced") || label.includes("premium") || label.includes("siri")) {
      score += 32;
    }
    if (label.includes("google")) score += 30;
    if (label.includes("microsoft")) score += 25;
    if (voice.localService === false) score += 6;
    if (voice.default) score += 2;
    return score;
  } catch {
    return 0;
  }
}

export function selectNaturalVoice(
  voices: SpeechSynthesisVoice[],
  speechLang: string
): SpeechSynthesisVoice | undefined {
  try {
    if (!Array.isArray(voices) || voices.length === 0) {
      return undefined;
    }

    const fallbacks = getSpeechLangFallbacks(speechLang);
    const sortByQuality = (list: SpeechSynthesisVoice[]) =>
      [...list].sort((a, b) => {
        const diff = getNaturalVoiceScore(b) - getNaturalVoiceScore(a);
        if (diff !== 0) return diff;
        return Number(Boolean(b.default)) - Number(Boolean(a.default));
      });

    for (const candidateTag of fallbacks) {
      const exactForTag: SpeechSynthesisVoice[] = [];
      const prefixForTag: SpeechSynthesisVoice[] = [];

      for (const voice of voices) {
        const vLang = (voice.lang || "").trim().toLowerCase().replace(/_/g, "-");
        if (!vLang) continue;
        if (vLang === candidateTag) {
          exactForTag.push(voice);
        } else if (vLang.startsWith(`${candidateTag}-`)) {
          prefixForTag.push(voice);
        }
      }

      if (exactForTag.length > 0) {
        return sortByQuality(exactForTag)[0];
      }
      if (prefixForTag.length > 0) {
        return sortByQuality(prefixForTag)[0];
      }
    }

    // IMPORTANT: Never fall back to an unrelated language voice (e.g. id-ID / en-US for ja-JP or ar-SA),
    // because unrelated voices silently drop non-Latin characters or produce gibberish.
    return undefined;
  } catch {
    return undefined;
  }
}

async function playWavViaAudioElement(
  cacheKey: string,
  wavBuffer: ArrayBuffer,
  gen: number,
  playbackRate: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  if (gen !== activeGeneration) return true;
  const audioEl = getSharedAudioElement();
  if (!audioEl) return false;

  const blobUrl = getOrCreateBlobUrl(cacheKey, wavBuffer);
  if (!blobUrl) return false;

  const safeRate = clampRate(playbackRate, 1);

  return await new Promise<boolean>((resolve) => {
    let startResolved = false;
    let startedPlayback = false;
    let endedPlayback = false;

    const clearWatchdog = () => {
      if (activeFallbackTimer !== null && typeof window !== "undefined") {
        window.clearTimeout(activeFallbackTimer);
        activeFallbackTimer = null;
      }
    };

    const scheduleEndWatchdog = (ms: number) => {
      if (typeof window === "undefined") return;
      clearWatchdog();
      activeFallbackTimer = window.setTimeout(() => {
        if (!endedPlayback && gen === activeGeneration) {
          endedPlayback = true;
          onEnd?.();
        }
        resolveStart(startedPlayback);
      }, ms);
    };

    const resolveStart = (ok: boolean) => {
      if (startResolved) return;
      startResolved = true;
      resolve(ok);
    };

    const triggerStart = () => {
      if (startedPlayback || gen !== activeGeneration) return;
      startedPlayback = true;
      audioElementUnlocked = true;
      onStart?.();
      resolveStart(true);
    };

    audioEl.onplaying = () => {
      triggerStart();
    };

    audioEl.onloadedmetadata = () => {
      const dur = Number.isFinite(audioEl.duration) && audioEl.duration > 0
        ? Math.ceil((audioEl.duration / safeRate) * 1000) + 900
        : 9000;
      scheduleEndWatchdog(Math.min(18000, Math.max(900, dur)));
    };

    audioEl.onended = () => {
      clearWatchdog();
      if (!endedPlayback) {
        endedPlayback = true;
        if (gen === activeGeneration) {
          onEnd?.();
        }
      }
      resolveStart(true);
    };

    audioEl.onerror = () => {
      clearWatchdog();
      resolveStart(false);
    };

    try {
      audioEl.muted = false;
      audioEl.volume = 1;
      audioEl.playbackRate = safeRate;
      audioEl.src = blobUrl;
      scheduleEndWatchdog(10000);
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            triggerStart();
          })
          .catch(() => {
            clearWatchdog();
            resolveStart(false);
          });
      } else {
        triggerStart();
      }
    } catch {
      clearWatchdog();
      resolveStart(false);
    }
  });
}

async function playWithSpeechSynthesis(
  text: string,
  speechLang: string,
  gen: number,
  justCancelled: boolean,
  onStart?: () => void,
  onEnd?: () => void,
  options?: SpeakOptions
): Promise<boolean> {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      options?.onError?.("Audio pelafalan tidak tersedia saat ini. Pastikan koneksi internet aktif.");
      onEnd?.();
      return false;
    }

    const synth = window.speechSynthesis;
    const normalizedLang = normalizeSpeechLang(speechLang);

    let voices = readSystemSpeechVoices();
    if (voices.length === 0) {
      voices = await getVoicesWithWait(220);
      if (gen !== activeGeneration) return false;
    }

    try {
      const wasActiveBeforeSpeak = Boolean(justCancelled || synth.speaking || synth.pending);
      if (wasActiveBeforeSpeak) {
        synth.cancel();
        await new Promise((r) => window.setTimeout(r, 35));
      }
    } catch {
      // ignore cancel failure
    }
    if (gen !== activeGeneration) return false;

    const matchedVoice = selectNaturalVoice(voices, normalizedLang);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = matchedVoice?.lang || normalizedLang;
    utterance.rate = clampRate(options?.rate, 0.92);
    utterance.pitch = 1.0;
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    let finished = false;
    let didStart = false;
    let startCheckTimer: number | null = null;
    const startedAt = Date.now();

    const clearTimers = () => {
      if (startCheckTimer !== null && typeof window !== "undefined") {
        window.clearTimeout(startCheckTimer);
        startCheckTimer = null;
      }
      if (activeFallbackTimer !== null && typeof window !== "undefined") {
        window.clearTimeout(activeFallbackTimer);
        activeFallbackTimer = null;
      }
    };

    const done = (notifyEnd = true) => {
      if (finished) return;
      finished = true;
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      clearTimers();
      if (notifyEnd && gen === activeGeneration) {
        onEnd?.();
      }
    };

    utterance.onstart = () => {
      didStart = true;
      if (startCheckTimer !== null && typeof window !== "undefined") {
        window.clearTimeout(startCheckTimer);
        startCheckTimer = null;
      }
      if (gen === activeGeneration) {
        onStart?.();
      }
    };

    utterance.onend = () => {
      const elapsed = Date.now() - startedAt;
      // If browser has voices loaded, had no voice for this language, and ended in <90ms without starting,
      // Android/Vivo silently skipped speaking due to missing offline TTS pack.
      if (!didStart && elapsed < 90 && voices.length > 0 && !matchedVoice) {
        if (gen === activeGeneration) {
          options?.onError?.(
            "Paket suara bahasa ini belum tersedia di perangkat. Pastikan internet aktif untuk suara penutur asli."
          );
        }
        done(false);
        return;
      }
      done(true);
    };

    utterance.onerror = (evt) => {
      const errCode = (evt as unknown as { error?: string })?.error || "";
      const isCancelled = errCode === "canceled" || errCode === "interrupted";
      if (!isCancelled && gen === activeGeneration) {
        options?.onError?.(
          errCode === "language-unavailable" || errCode === "voice-unavailable"
            ? "Paket suara bahasa ini belum tersedia di perangkat. Pastikan koneksi internet aktif."
            : "Audio pelafalan gagal diputar di perangkat ini."
        );
        done(false);
        return;
      }
      done(true);
    };

    activeUtterance = utterance;
    synth.speak(utterance);
    try {
      if (synth.paused) {
        synth.resume();
      }
    } catch {
      // ignore resume errors
    }

    // Some mobile WebViews speak without emitting utterance.onstart promptly
    startCheckTimer = window.setTimeout(() => {
      if (finished || gen !== activeGeneration) return;
      if (!didStart) {
        try {
          if (synth.speaking || matchedVoice) {
            didStart = true;
            onStart?.();
          } else if (voices.length > 0 && !matchedVoice) {
            synth.cancel();
            options?.onError?.(
              "Paket suara bahasa ini belum terpasang di perangkat. Pastikan koneksi internet aktif."
            );
            done(false);
          } else {
            onStart?.();
          }
        } catch {
          onStart?.();
        }
      }
    }, 180);

    const maxWaitMs = Math.min(12000, Math.max(2600, text.length * 175));
    activeFallbackTimer = window.setTimeout(() => done(true), maxWaitMs);
    return true;
  } catch {
    try {
      options?.onError?.("Audio pelafalan tidak dapat diputar.");
    } catch {
      // ignore callback error
    }
    try {
      onEnd?.();
    } catch {
      // ignore callback error
    }
    return false;
  }
}

export function speakNativeText(
  text: string,
  speechLang: string,
  onStart?: () => void,
  onEnd?: () => void,
  options?: SpeakOptions
): boolean {
  try {
    const cleanText = String(text || "").trim();
    if (!cleanText) {
      onEnd?.();
      return false;
    }

    const normalizedLang = normalizeSpeechLang(speechLang);
    activeGeneration += 1;
    const gen = activeGeneration;
    const justCancelled = cleanupActiveAudio();

    const cacheKey = `${normalizedLang}::${cleanText}`;
    const ctx = getSharedAudioContext();
    const playbackRate = clampRate(options?.rate, 1);

    // 1. Instant <5ms path: decoded AudioBuffer already in RAM AND AudioContext running synchronously
    if (ctx) {
      unlockWebAudioSynchronously(false);
      let buffered = decodedBufferCache.get(cacheKey) || null;
      if (!buffered) {
        const cachedWav = wavCache.get(cacheKey);
        if (cachedWav) {
          buffered = decodeWavPcmToAudioBuffer(ctx, cachedWav);
          if (buffered) {
            cacheDecodedBuffer(cacheKey, buffered);
          }
        }
      }
      if (
        buffered &&
        ctx.state === "running" &&
        playDecodedBufferSynchronously(ctx, buffered, gen, playbackRate, onStart, onEnd)
      ) {
        return true;
      }
    }

    // 2. Synchronous cached HTMLAudioElement path (works cleanly inside tap gesture on iOS/Vivo!)
    const cachedWav = wavCache.get(cacheKey);
    const cachedBlobUrl =
      blobUrlCache.get(cacheKey) || (cachedWav ? getOrCreateBlobUrl(cacheKey, cachedWav) : null);
    const audioEl = getSharedAudioElement();

    if (cachedBlobUrl && audioEl) {
      let settled = false;
      let started = false;
      const clearTimer = () => {
        if (activeFallbackTimer !== null && typeof window !== "undefined") {
          window.clearTimeout(activeFallbackTimer);
          activeFallbackTimer = null;
        }
      };

      const finishCachedEl = () => {
        if (settled) return;
        settled = true;
        clearTimer();
        if (gen === activeGeneration) onEnd?.();
      };

      const fallbackToSynth = () => {
        if (settled) return;
        settled = true;
        clearTimer();
        if (gen === activeGeneration) {
          void playWithSpeechSynthesis(
            cleanText,
            normalizedLang,
            gen,
            justCancelled,
            onStart,
            onEnd,
            options
          );
        }
      };

      audioEl.onplaying = () => {
        audioElementUnlocked = true;
        if (!started && gen === activeGeneration) {
          started = true;
          onStart?.();
        }
      };
      audioEl.onloadedmetadata = () => {
        if (typeof window !== "undefined") {
          clearTimer();
          const dur =
            Number.isFinite(audioEl.duration) && audioEl.duration > 0
              ? Math.ceil((audioEl.duration / playbackRate) * 1000) + 850
              : 9000;
          activeFallbackTimer = window.setTimeout(finishCachedEl, Math.min(18000, Math.max(900, dur)));
        }
      };
      audioEl.onended = finishCachedEl;
      audioEl.onerror = fallbackToSynth;

      try {
        audioEl.muted = false;
        audioEl.volume = 1;
        audioEl.playbackRate = playbackRate;
        audioEl.src = cachedBlobUrl;
        if (typeof window !== "undefined") {
          activeFallbackTimer = window.setTimeout(finishCachedEl, 10000);
        }
        const playPromise = audioEl.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise
            .then(() => {
              audioElementUnlocked = true;
              if (!started && gen === activeGeneration) {
                started = true;
                onStart?.();
              }
            })
            .catch(fallbackToSynth);
        } else {
          started = true;
          onStart?.();
        }
        return true;
      } catch {
        clearTimer();
        // fall through to async flow
      }
    }

    // Synchronously unlock both WebAudio & HTMLAudioElement inside user gesture BEFORE async fetch
    unlockWebAudioSynchronously(true);

    // Indicate loading immediately on click if uncached
    if (options?.onLoading) {
      options.onLoading();
    } else {
      onStart?.();
    }

    void (async () => {
      try {
        if (gen !== activeGeneration) return;

        // 3. If WAV is already cached (e.g. ctx was suspended synchronously), try resuming ctx briefly or HTMLAudioElement
        if (cachedWav) {
          const playedCtx = await playWavViaAudioContext(
            cacheKey,
            cachedWav,
            gen,
            playbackRate,
            onStart,
            onEnd
          );
          if (playedCtx || gen !== activeGeneration) return;
          const playedEl = await playWavViaAudioElement(
            cacheKey,
            cachedWav,
            gen,
            playbackRate,
            onStart,
            onEnd
          );
          if (playedEl || gen !== activeGeneration) return;
        }

        // 4. If a prefetch is already in flight for this exact text, await it rather than starting a second request
        const pendingPrefetch = inFlightTts.get(cacheKey);
        if (pendingPrefetch) {
          try {
            const wavBuf = await pendingPrefetch;
            if (gen !== activeGeneration) return;
            const playedCtx = await playWavViaAudioContext(
              cacheKey,
              wavBuf,
              gen,
              playbackRate,
              onStart,
              onEnd
            );
            if (playedCtx || gen !== activeGeneration) return;
            const playedEl = await playWavViaAudioElement(
              cacheKey,
              wavBuf,
              gen,
              playbackRate,
              onStart,
              onEnd
            );
            if (playedEl || gen !== activeGeneration) return;
          } catch {
            // continue to stream / fallback
          }
        }

        if (gen !== activeGeneration) return;

        // 5. Real-time progressive streaming PCM from /api/tts/stream (natural human voice)
        if (!isServerTtsInCooldown()) {
          const streamResult = await playStreamedTtsPcm(
            cleanText,
            normalizedLang,
            cacheKey,
            gen,
            playbackRate,
            onStart,
            onEnd
          );
          if (streamResult === "played" || streamResult === "aborted" || gen !== activeGeneration) {
            return;
          }
        }

        if (gen !== activeGeneration) return;

        // 6. Buffered /api/tts WAV fallback (also natural human voice; runs even if stream failed or ctx is suspended on Vivo/iOS)
        if (!isServerTtsInCooldown()) {
          try {
            const wavBuf = await fetchTtsWav(cleanText, normalizedLang);
            if (gen !== activeGeneration) return;
            const playedCtx = await playWavViaAudioContext(
              cacheKey,
              wavBuf,
              gen,
              playbackRate,
              onStart,
              onEnd
            );
            if (playedCtx || gen !== activeGeneration) return;
            const playedEl = await playWavViaAudioElement(
              cacheKey,
              wavBuf,
              gen,
              playbackRate,
              onStart,
              onEnd
            );
            if (playedEl || gen !== activeGeneration) return;
          } catch {
            // fall through to SpeechSynthesis
          }
        }

        if (gen !== activeGeneration) return;

        // 7. Browser SpeechSynthesis fallback (strictly language-matched, never wrong language)
        await playWithSpeechSynthesis(
          cleanText,
          normalizedLang,
          gen,
          justCancelled,
          onStart,
          onEnd,
          options
        );
      } catch {
        if (gen === activeGeneration) {
          options?.onError?.("Audio pelafalan sedang mengalami kendala. Silakan coba ketuk lagi.");
          onEnd?.();
        }
      }
    })();

    return true;
  } catch {
    try {
      options?.onError?.("Audio pelafalan tidak dapat diputar.");
    } catch {
      // ignore
    }
    try {
      onEnd?.();
    } catch {
      // ignore
    }
    return false;
  }
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEvent extends Event {
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}
