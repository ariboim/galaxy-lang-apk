import { buildApiUrl } from "../lib/api";

export interface SpeakOptions {
  onLoading?: () => void;
  onError?: (message: string) => void;
}

let sharedAudioCtx: AudioContext | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeFallbackTimer: number | null = null;
let activeGeneration = 0;

const wavCache = new Map<string, ArrayBuffer>();
const blobUrlCache = new Map<string, string>();
const inFlightTts = new Map<string, Promise<ArrayBuffer>>();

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
    const el = new Audio();
    el.preload = "auto";
    el.setAttribute("playsinline", "true");
    el.setAttribute("webkit-playsinline", "true");
    sharedAudioEl = el;
  }
  return sharedAudioEl;
}

function unlockWebAudioSynchronously(): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;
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

function cleanupActiveAudio(): boolean {
  let cancelledSpeech = false;

  if (activeFallbackTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(activeFallbackTimer);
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

  if (sharedAudioEl) {
    try {
      sharedAudioEl.onplaying = null;
      sharedAudioEl.onended = null;
      sharedAudioEl.onerror = null;
      sharedAudioEl.pause();
      sharedAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        cancelledSpeech = true;
      }
    } catch {
      // ignore
    }
  }

  return cancelledSpeech;
}

export function stopSpeaking(): void {
  activeGeneration += 1;
  cleanupActiveAudio();
}

function cacheWavBuffer(key: string, buf: ArrayBuffer): void {
  if (wavCache.size >= 150) {
    const oldest = wavCache.keys().next().value;
    if (oldest) {
      wavCache.delete(oldest);
      const oldUrl = blobUrlCache.get(oldest);
      if (oldUrl) {
        URL.revokeObjectURL(oldUrl);
        blobUrlCache.delete(oldest);
      }
    }
  }
  wavCache.set(key, buf);
  try {
    const blob = new Blob([buf], { type: "audio/wav" });
    blobUrlCache.set(key, URL.createObjectURL(blob));
  } catch {
    // ignore blob URL failure
  }
}

async function fetchTtsWav(text: string, speechLang: string): Promise<ArrayBuffer> {
  const key = `${speechLang}::${text}`;
  const cached = wavCache.get(key);
  if (cached) return cached;

  const existing = inFlightTts.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const res = await fetch(buildApiUrl("/api/tts"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, speechLang }),
    });
    if (!res.ok) {
      throw new Error(`TTS failed with status ${res.status}`);
    }
    const buf = await res.arrayBuffer();
    if (!buf || buf.byteLength < 44) {
      throw new Error("Invalid audio buffer returned.");
    }
    cacheWavBuffer(key, buf);
    return buf;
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
  if (typeof window === "undefined") return;
  const queue = items
    .map((item) => ({
      text: item.text.trim(),
      speechLang: item.speechLang,
    }))
    .filter((item) => item.text.length > 0 && !wavCache.has(`${item.speechLang}::${item.text}`))
    .slice(0, limit);

  if (queue.length === 0) return;

  void (async () => {
    for (const item of queue) {
      try {
        await fetchTtsWav(item.text, item.speechLang);
      } catch {
        // ignore prefetch failure
      }
    }
  })();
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

    // Locate "data" subchunk cleanly
    let offset = 12;
    let dataOffset = 44;
    let dataSize = wavBuffer.byteLength - 44;
    while (offset + 8 <= wavBuffer.byteLength) {
      const id =
        String.fromCharCode(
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

async function playWavViaAudioContext(
  wavBuffer: ArrayBuffer,
  gen: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  if (gen !== activeGeneration) return true;

  const ctx = getSharedAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    if (ctx.state !== "running") {
      return false;
    }

    let decoded = decodeWavPcmToAudioBuffer(ctx, wavBuffer);
    if (!decoded) {
      decoded = await ctx.decodeAudioData(wavBuffer.slice(0));
    }
    if (gen !== activeGeneration) return true;

    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.connect(ctx.destination);
    activeBufferSource = source;

    onStart?.();
    source.onended = () => {
      if (activeBufferSource === source) {
        activeBufferSource = null;
      }
      if (gen === activeGeneration) {
        onEnd?.();
      }
    };
    source.start(0);
    return true;
  } catch {
    return false;
  }
}

function getVoicesWithWait(timeoutMs = 150): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve([]);
      return;
    }
    const current = window.speechSynthesis.getVoices();
    if (current.length > 0) {
      resolve(current);
      return;
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.("voiceschanged", finish);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener?.("voiceschanged", finish);
    window.setTimeout(finish, timeoutMs);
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
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options?.onError?.("Audio pelafalan tidak tersedia saat ini. Pastikan koneksi internet aktif.");
    onEnd?.();
    return false;
  }

  try {
    if (justCancelled) {
      await new Promise((r) => window.setTimeout(r, 60));
    }
    if (gen !== activeGeneration) return false;

    const voices = await getVoicesWithWait(150);
    if (gen !== activeGeneration) return false;

    const baseLang = speechLang.split("-")[0].toLowerCase();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === speechLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(baseLang));

    if (voices.length > 0 && !matchedVoice) {
      options?.onError?.(
        "Gagal memutar suara server dan perangkat belum memiliki suara untuk bahasa ini."
      );
      onEnd?.();
      return false;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang;
    utterance.rate = 0.9;
    utterance.pitch = 1;
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (activeFallbackTimer !== null) {
        window.clearTimeout(activeFallbackTimer);
        activeFallbackTimer = null;
      }
      if (gen === activeGeneration) {
        onEnd?.();
      }
    };

    utterance.onstart = () => {
      if (gen === activeGeneration) onStart?.();
    };
    utterance.onend = done;
    utterance.onerror = () => {
      if (gen === activeGeneration) {
        options?.onError?.("Audio pelafalan gagal diputar di browser ini.");
      }
      done();
    };

    onStart?.();
    window.speechSynthesis.speak(utterance);

    const maxWaitMs = Math.min(8000, Math.max(2200, text.length * 160));
    activeFallbackTimer = window.setTimeout(done, maxWaitMs);
    return true;
  } catch {
    options?.onError?.("Audio pelafalan tidak dapat diputar.");
    onEnd?.();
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
  const cleanText = text.trim();
  if (!cleanText) {
    onEnd?.();
    return false;
  }

  activeGeneration += 1;
  const gen = activeGeneration;
  const justCancelled = cleanupActiveAudio();

  // Synchronously unlock Web Audio inside click gesture before any async step
  unlockWebAudioSynchronously();

  const cacheKey = `${speechLang}::${cleanText}`;
  const cachedBlobUrl = blobUrlCache.get(cacheKey);
  const audioEl = getSharedAudioElement();

  const runAsyncFallbacks = async () => {
    if (gen !== activeGeneration) return;
    try {
      const wavBuf = await fetchTtsWav(cleanText, speechLang);
      if (gen !== activeGeneration) return;
      const playedCtx = await playWavViaAudioContext(wavBuf, gen, onStart, onEnd);
      if (playedCtx) return;
    } catch {
      // fall through to browser SpeechSynthesis
    }
    if (gen !== activeGeneration) return;
    await playWithSpeechSynthesis(
      cleanText,
      speechLang,
      gen,
      justCancelled,
      onStart,
      onEnd,
      options
    );
  };

  if (audioEl) {
    let settled = false;
    const targetUrl =
      cachedBlobUrl ||
      buildApiUrl(
        `/api/tts?text=${encodeURIComponent(cleanText)}&speechLang=${encodeURIComponent(speechLang)}`
      );

    if (cachedBlobUrl) {
      onStart?.();
    } else if (options?.onLoading) {
      options.onLoading();
    } else {
      onStart?.();
    }

    audioEl.onplaying = () => {
      if (gen !== activeGeneration) return;
      onStart?.();
    };

    audioEl.onended = () => {
      if (settled) return;
      settled = true;
      if (gen === activeGeneration) {
        onEnd?.();
      }
    };

    audioEl.onerror = () => {
      if (settled) return;
      settled = true;
      if (gen === activeGeneration) {
        void runAsyncFallbacks();
      }
    };

    try {
      audioEl.muted = false;
      audioEl.volume = 1;
      audioEl.src = targetUrl;
      audioEl.load();
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          if (settled || gen !== activeGeneration) return;
          settled = true;
          void runAsyncFallbacks();
        });
      }
      return true;
    } catch {
      // fall through to async fallback below
    }
  }

  if (options?.onLoading) {
    options.onLoading();
  } else {
    onStart?.();
  }
  void runAsyncFallbacks();
  return true;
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
