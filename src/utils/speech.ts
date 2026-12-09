import { buildApiUrl } from "../lib/api";

export interface SpeakOptions {
  onLoading?: () => void;
  onError?: (message: string) => void;
  rate?: number;
}

let sharedAudioCtx: AudioContext | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeStreamSources: AudioBufferSourceNode[] = [];
let activeAbortController: AbortController | null = null;
let activeFallbackTimer: number | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeGeneration = 0;
let serverTtsUnavailable = false;
let cachedSpeechVoices: SpeechSynthesisVoice[] = [];

const wavCache = new Map<string, ArrayBuffer>();
const decodedBufferCache = new Map<string, AudioBuffer>();
const blobUrlCache = new Map<string, string>();
const inFlightTts = new Map<string, Promise<ArrayBuffer>>();

const voiceWaiterListeners = new Set<() => void>();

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

export function unlockSpeechAudio(): void {
  unlockWebAudioSynchronously();
  readSystemSpeechVoices();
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
  const key = `${speechLang}::${text}`;
  const cached = wavCache.get(key);
  if (cached) return cached;

  const existing = inFlightTts.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const controller = new AbortController();
    const timer =
      typeof window !== "undefined"
        ? window.setTimeout(() => controller.abort(), 5500)
        : null;
    try {
      const res = await fetch(buildApiUrl("/api/tts"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, speechLang }),
        signal: controller.signal,
      });
      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || contentType.includes("text/html")) {
        if (res.status === 404 || res.status === 405 || contentType.includes("text/html")) {
          serverTtsUnavailable = true;
        }
        throw new Error(`TTS failed with status ${res.status}`);
      }
      const buf = await res.arrayBuffer();
      if (!buf || buf.byteLength < 44) {
        throw new Error("Invalid audio buffer returned.");
      }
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
  if (typeof window === "undefined" || serverTtsUnavailable) return;
  const seen = new Set<string>();
  const queue = items
    .map((item) => ({
      text: item.text.trim(),
      speechLang: item.speechLang,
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
      while (nextIdx < queue.length && !serverTtsUnavailable) {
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
  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate;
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
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    if (ctx.state !== "running") {
      return false;
    }

    let decoded: AudioBuffer | null =
      decodedBufferCache.get(cacheKey) || decodeWavPcmToAudioBuffer(ctx, wavBuffer);
    if (!decoded) {
      decoded = await ctx.decodeAudioData(wavBuffer.slice(0));
    }
    if (decoded) {
      cacheDecodedBuffer(cacheKey, decoded);
    }
    if (gen !== activeGeneration || !decoded) return true;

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
  onStart?: () => void,
  onEnd?: () => void
): Promise<"played" | "aborted" | "fallback" | "server_error"> {
  if (gen !== activeGeneration) return "aborted";
  if (serverTtsUnavailable) return "fallback";

  const ctx = getSharedAudioContext();
  if (!ctx) return "fallback";

  const controller = new AbortController();
  activeAbortController = controller;
  let timedOut = false;
  const streamTimer =
    typeof window !== "undefined"
      ? window.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, 5500)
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

    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !res.body || contentType.includes("text/html")) {
      if (res.status === 404 || res.status === 405 || contentType.includes("text/html")) {
        serverTtsUnavailable = true;
      }
      return "server_error";
    }

    const sampleRate = Number(res.headers.get("X-Audio-Sample-Rate")) || 24000;
    const channels = Math.max(1, Number(res.headers.get("X-Audio-Channels")) || 1);
    const bytesPerFrame = channels * 2;

    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    if (ctx.state !== "running") {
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
      source.connect(ctx.destination);
      activeStreamSources.push(source);

      const startAt = Math.max(ctx.currentTime + 0.008, nextStartTime);
      source.start(startAt);
      nextStartTime = startAt + audioBuffer.duration;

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

    // Cache full audio in RAM so replays start in <5ms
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
        activeStreamSources = [];
        if (gen === activeGeneration) {
          onEnd?.();
        }
      };
      finalSource.onended = finishStream;
      const remainingMs = Math.max(150, Math.ceil((nextStartTime - ctx.currentTime) * 1000) + 250);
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

function getVoicesWithWait(timeoutMs = 300): Promise<SpeechSynthesisVoice[]> {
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
    if (label.includes("natural")) score += 40;
    if (label.includes("neural")) score += 35;
    if (label.includes("google")) score += 30;
    if (label.includes("microsoft")) score += 25;
    if (voice.localService === false) score += 5;
    return score;
  } catch {
    return 0;
  }
}

function selectNaturalVoice(
  voices: SpeechSynthesisVoice[],
  speechLang: string
): SpeechSynthesisVoice | undefined {
  try {
    if (!Array.isArray(voices) || voices.length === 0) {
      return undefined;
    }

    const normalizedTarget = speechLang.trim().toLowerCase().replace(/_/g, "-");
    const baseLang = normalizedTarget.split("-")[0];

    const exactMatches: SpeechSynthesisVoice[] = [];
    const baseMatches: SpeechSynthesisVoice[] = [];

    for (const voice of voices) {
      const vLang = (voice.lang || "").trim().toLowerCase().replace(/_/g, "-");
      if (!vLang) continue;
      if (vLang === normalizedTarget) {
        exactMatches.push(voice);
      } else if (vLang === baseLang || vLang.startsWith(`${baseLang}-`)) {
        baseMatches.push(voice);
      }
    }

    const sortByQuality = (list: SpeechSynthesisVoice[]) =>
      [...list].sort((a, b) => {
        const diff = getNaturalVoiceScore(b) - getNaturalVoiceScore(a);
        if (diff !== 0) return diff;
        return Number(Boolean(b.default)) - Number(Boolean(a.default));
      });

    const rankedExact = sortByQuality(exactMatches);
    const rankedBase = sortByQuality(baseMatches);

    const bestExactNatural = rankedExact.find((v) => getNaturalVoiceScore(v) > 0);
    if (bestExactNatural) return bestExactNatural;

    const bestBaseNatural = rankedBase.find((v) => getNaturalVoiceScore(v) > 0);
    if (bestBaseNatural) return bestBaseNatural;

    if (rankedExact.length > 0) return rankedExact[0];
    if (rankedBase.length > 0) return rankedBase[0];

    return voices.find((v) => v.default) || voices[0];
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

  let blobUrl = blobUrlCache.get(cacheKey);
  if (!blobUrl) {
    try {
      const blob = new Blob([wavBuffer], { type: "audio/wav" });
      blobUrl = URL.createObjectURL(blob);
      blobUrlCache.set(cacheKey, blobUrl);
    } catch {
      return false;
    }
  }

  return await new Promise<boolean>((resolve) => {
    let settled = false;
    const finishPlay = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    audioEl.onplaying = () => {
      if (gen === activeGeneration) {
        onStart?.();
      }
      finishPlay(true);
    };
    audioEl.onended = () => {
      if (gen === activeGeneration) {
        onEnd?.();
      }
      finishPlay(true);
    };
    audioEl.onerror = () => {
      finishPlay(false);
    };

    try {
      audioEl.muted = false;
      audioEl.volume = 1;
      audioEl.playbackRate = playbackRate;
      audioEl.src = blobUrl!;
      audioEl.load();
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (gen === activeGeneration) {
              onStart?.();
            }
            finishPlay(true);
          })
          .catch(() => {
            finishPlay(false);
          });
      } else {
        finishPlay(true);
      }
    } catch {
      finishPlay(false);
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

    if (justCancelled) {
      await new Promise((r) => window.setTimeout(r, 40));
    }
    if (gen !== activeGeneration) return false;

    const voices = await getVoicesWithWait(320);
    if (gen !== activeGeneration) return false;

    // Ensure any pending/previous utterance is cancelled before queuing the new one
    try {
      const wasActiveBeforeSpeak = Boolean(synth.speaking || synth.pending);
      synth.cancel();
      if (wasActiveBeforeSpeak) {
        await new Promise((r) => window.setTimeout(r, 35));
      }
    } catch {
      // ignore cancel failure
    }
    if (gen !== activeGeneration) return false;

    const matchedVoice = selectNaturalVoice(voices, speechLang);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = matchedVoice?.lang || speechLang;
    utterance.rate = typeof options?.rate === "number" ? options.rate : 0.92;
    utterance.pitch = 1.0;
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      if (activeFallbackTimer !== null) {
        try {
          window.clearTimeout(activeFallbackTimer);
        } catch {
          // ignore timer clear failure
        }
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

    activeUtterance = utterance;
    onStart?.();
    synth.speak(utterance);
    try {
      if (synth.paused) {
        synth.resume();
      }
    } catch {
      // ignore resume errors
    }

    const maxWaitMs = Math.min(12000, Math.max(2600, text.length * 170));
    activeFallbackTimer = window.setTimeout(done, maxWaitMs);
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
  const ctx = getSharedAudioContext();
  const playbackRate = typeof options?.rate === "number" ? options.rate : 1;

  // 1. Instant <5ms path: decoded AudioBuffer already in RAM (or synchronous PCM decode from wavCache)
  if (ctx) {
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
    if (buffered && playDecodedBufferSynchronously(ctx, buffered, gen, playbackRate, onStart, onEnd)) {
      return true;
    }
  }

  // 2. Cached blob fallback when AudioContext is unavailable
  const cachedBlobUrl = blobUrlCache.get(cacheKey);
  const audioEl = getSharedAudioElement();
  if (cachedBlobUrl && audioEl) {
    let settled = false;
    onStart?.();
    audioEl.onplaying = () => {
      if (gen === activeGeneration) onStart?.();
    };
    audioEl.onended = () => {
      if (settled) return;
      settled = true;
      if (gen === activeGeneration) onEnd?.();
    };
    audioEl.onerror = () => {
      if (settled) return;
      settled = true;
      if (gen === activeGeneration) {
        void playWithSpeechSynthesis(
          cleanText,
          speechLang,
          gen,
          justCancelled,
          onStart,
          onEnd,
          options
        );
      }
    };
    try {
      audioEl.muted = false;
      audioEl.volume = 1;
      audioEl.src = cachedBlobUrl;
      audioEl.load();
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          if (settled || gen !== activeGeneration) return;
          settled = true;
          void playWithSpeechSynthesis(
            cleanText,
            speechLang,
            gen,
            justCancelled,
            onStart,
            onEnd,
            options
          );
        });
      }
      return true;
    } catch {
      // fall through below
    }
  }

  // Indicate loading immediately on click if uncached
  if (options?.onLoading) {
    options.onLoading();
  } else {
    onStart?.();
  }

  void (async () => {
    if (gen !== activeGeneration) return;

    // 3. If a prefetch is already in flight for this exact text, await it rather than starting a second request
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
        if (playedCtx) return;
        const playedEl = await playWavViaAudioElement(
          cacheKey,
          wavBuf,
          gen,
          playbackRate,
          onStart,
          onEnd
        );
        if (playedEl) return;
      } catch {
        // continue to stream / fallback
      }
    }

    if (gen !== activeGeneration) return;

    // 4. Real-time progressive streaming PCM from /api/tts/stream
    let streamResult: "played" | "aborted" | "fallback" | "server_error" = "fallback";
    if (!serverTtsUnavailable) {
      streamResult = await playStreamedTtsPcm(
        cleanText,
        speechLang,
        cacheKey,
        gen,
        onStart,
        onEnd
      );
      if (streamResult === "played" || streamResult === "aborted") {
        return;
      }
    }

    if (gen !== activeGeneration) return;

    // 5. Unary /api/tts fallback via AudioContext or HTMLAudioElement (only if stream didn't hit a server error)
    if (!serverTtsUnavailable && streamResult !== "server_error") {
      try {
        const wavBuf = await fetchTtsWav(cleanText, speechLang);
        if (gen !== activeGeneration) return;
        const playedCtx = await playWavViaAudioContext(
          cacheKey,
          wavBuf,
          gen,
          playbackRate,
          onStart,
          onEnd
        );
        if (playedCtx) return;
        const playedEl = await playWavViaAudioElement(
          cacheKey,
          wavBuf,
          gen,
          playbackRate,
          onStart,
          onEnd
        );
        if (playedEl) return;
      } catch {
        // fall through to SpeechSynthesis
      }
    }

    if (gen !== activeGeneration) return;

    // 6. Fast browser SpeechSynthesis fallback (single hop, no duplicate network requests)
    await playWithSpeechSynthesis(
      cleanText,
      speechLang,
      gen,
      justCancelled,
      onStart,
      onEnd,
      options
    );
  })();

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
