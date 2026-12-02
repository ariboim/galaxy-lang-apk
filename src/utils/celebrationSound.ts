// Synthesized 3-second New Year celebration fanfare + firework sparkles and retry audio via Web Audio API

export function playNewYearCelebrationSound(): () => void {
  if (typeof window === "undefined") return () => {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return () => {};

  let ctx: AudioContext | null = null;
  let closed = false;

  try {
    ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Master gain to keep celebration bright yet comfortable
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.85, now);
    master.connect(ctx.destination);

    // 1. Triumphant fanfare melody spanning 0.0s - 2.95s (C5 - E5 - G5 - C6 - G5 - A5 - B5 - C6!)
    const fanfareNotes: Array<{ freq: number; start: number; dur: number; vol: number; type: OscillatorType }> = [
      { freq: 523.25, start: 0.0, dur: 0.16, vol: 0.16, type: "triangle" }, // C5
      { freq: 659.25, start: 0.14, dur: 0.16, vol: 0.16, type: "triangle" }, // E5
      { freq: 783.99, start: 0.28, dur: 0.22, vol: 0.18, type: "triangle" }, // G5
      { freq: 1046.5, start: 0.48, dur: 0.45, vol: 0.22, type: "triangle" }, // C6
      { freq: 783.99, start: 0.98, dur: 0.16, vol: 0.16, type: "triangle" }, // G5
      { freq: 880.0, start: 1.15, dur: 0.16, vol: 0.16, type: "triangle" }, // A5
      { freq: 987.77, start: 1.32, dur: 0.16, vol: 0.17, type: "triangle" }, // B5
      { freq: 1046.5, start: 1.5, dur: 0.65, vol: 0.22, type: "triangle" }, // C6
      // Warm harmonic chord swell at 1.5s - 2.9s
      { freq: 523.25, start: 1.5, dur: 1.35, vol: 0.09, type: "sine" },
      { freq: 659.25, start: 1.5, dur: 1.35, vol: 0.09, type: "sine" },
      { freq: 783.99, start: 1.5, dur: 1.35, vol: 0.09, type: "sine" },
      // Final celebratory high chime at 2.25s - 2.98s
      { freq: 1318.51, start: 2.2, dur: 0.75, vol: 0.12, type: "sine" }, // E6
      { freq: 1567.98, start: 2.35, dur: 0.65, vol: 0.12, type: "sine" }, // G6
    ];

    for (const note of fanfareNotes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(note.vol, now + note.start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

      osc.connect(gain);
      gain.connect(master);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.03);
    }

    // 2. Firework sparkle & New Year bell glissando bursts across the 3 seconds
    const sparkleTimes = [0.45, 0.95, 1.5, 2.05, 2.55];
    const sparkleFreqs = [1567.98, 1760, 2093, 2349.32, 2637.02];

    sparkleTimes.forEach((baseTime, idx) => {
      for (let i = 0; i < 3; i++) {
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = now + baseTime + i * 0.07;
        const freq = sparkleFreqs[(idx + i) % sparkleFreqs.length];
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.06, startAt + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.24);
        osc.connect(gain);
        gain.connect(master);
        osc.start(startAt);
        osc.stop(startAt + 0.26);
      }
    });

    // Soft firework pop noise bursts
    const burstMoments = [0.48, 1.48, 2.28];
    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    for (const moment of burstMoments) {
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1600, now + moment);
      filter.Q.setValueAtTime(1.4, now + moment);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, now + moment);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + moment + 0.15);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      noise.start(now + moment);
    }

    // Auto-close AudioContext cleanly after 3.1 seconds
    const timer = window.setTimeout(() => {
      if (!closed && ctx && ctx.state !== "closed") {
        closed = true;
        void ctx.close().catch(() => {});
      }
    }, 3150);

    return () => {
      window.clearTimeout(timer);
      if (!closed && ctx && ctx.state !== "closed") {
        closed = true;
        void ctx.close().catch(() => {});
      }
    };
  } catch {
    return () => {};
  }
}

export function playQuizRetrySound(): () => void {
  if (typeof window === "undefined") return () => {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return () => {};

  let ctx: AudioContext | null = null;
  let closed = false;

  try {
    ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [
      { freq: 392.0, start: 0.0, dur: 0.25 }, // G4
      { freq: 349.23, start: 0.24, dur: 0.25 }, // F4
      { freq: 329.63, start: 0.48, dur: 0.45 }, // E4
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.11, now + note.start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.03);
    }

    const timer = window.setTimeout(() => {
      if (!closed && ctx && ctx.state !== "closed") {
        closed = true;
        void ctx.close().catch(() => {});
      }
    }, 1200);

    return () => {
      window.clearTimeout(timer);
      if (!closed && ctx && ctx.state !== "closed") {
        closed = true;
        void ctx.close().catch(() => {});
      }
    };
  } catch {
    return () => {};
  }
}
