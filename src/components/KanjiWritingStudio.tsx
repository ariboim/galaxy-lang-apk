import { useEffect, useRef, useState } from "react";
import { Eraser, Eye, EyeOff, Loader2, Play, RotateCcw, Volume2 } from "lucide-react";
import type { BasicKanjiItem, LanguageItem } from "../types";
import { speakNativeText, stopSpeaking, unlockSpeechAudio } from "../utils/speech";

interface KanjiWritingStudioProps {
  items: BasicKanjiItem[];
  language: LanguageItem;
}

export function KanjiWritingStudio({ items, language }: KanjiWritingStudioProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeStrokeStep, setActiveStrokeStep] = useState<number>(0); // 0 = show all
  const [isPlayingAnim, setIsPlayingAnim] = useState(false);
  const [showTraceGuide, setShowTraceGuide] = useState(true);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [audioStatus, setAudioStatus] = useState<"idle" | "loading" | "playing">("idle");
  const [audioError, setAudioError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const animTimerRef = useRef<number | null>(null);

  const item = items[activeIdx] || items[0];

  useEffect(() => {
    setActiveIdx(0);
    setActiveStrokeStep(0);
    setIsPlayingAnim(false);
    setAudioStatus("idle");
    setAudioError(null);
    stopSpeaking();
  }, [language.code]);

  useEffect(() => {
    clearCanvas();
    setActiveStrokeStep(0);
    setIsPlayingAnim(false);
    setAudioStatus("idle");
    setAudioError(null);
    stopSpeaking();
    return () => {
      if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
      stopSpeaking();
    };
  }, [activeIdx]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const playStrokeAnimation = () => {
    if (!item) return;
    if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
    setIsPlayingAnim(true);
    let step = 1;
    setActiveStrokeStep(1);

    const advance = () => {
      if (step < item.strokes.length) {
        step += 1;
        setActiveStrokeStep(step);
        animTimerRef.current = window.setTimeout(advance, 850);
      } else {
        animTimerRef.current = window.setTimeout(() => {
          setIsPlayingAnim(false);
          setActiveStrokeStep(0);
        }, 900);
      }
    };

    animTimerRef.current = window.setTimeout(advance, 850);
  };

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPointerPos(e);
    drawingRef.current = true;
    setHasDrawn(true);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getPointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  if (!item) return null;

  const currentDirection =
    activeStrokeStep > 0
      ? item.strokes.find((s) => s.step === activeStrokeStep)?.directionId
      : "Ketuk nomor langkah di bawah atau Putar Animasi untuk melihat urutan goresan.";

  return (
    <div className="space-y-5 pb-6">
      {/* Intro Banner */}
      <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold text-indigo-800">
            {item.scriptLabel} · {items.length} Karakter Inti
          </p>
          <p className="text-sm text-slate-700 mt-0.5">
            Pelajari arti, cara baca, urutan goresan, dan langsung latihan menulis di kanvas!
          </p>
        </div>
      </div>

      {/* Character Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {items.map((k, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={k.character}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`min-w-[68px] px-3 py-2.5 rounded-2xl border-2 text-center transition-all shrink-0 cursor-pointer ${
                active
                  ? "bg-indigo-500 border-indigo-600 text-white shadow-sm"
                  : "bg-white border-slate-200 text-slate-800 hover:border-indigo-300"
              }`}
            >
              <p className="text-xl font-extrabold leading-none">{k.character}</p>
              <p
                className={`text-[11px] font-semibold mt-1 truncate ${
                  active ? "text-indigo-100" : "text-slate-500"
                }`}
              >
                {k.meaningId.split("/")[0].trim()}
              </p>
            </button>
          );
        })}
      </div>

      {/* Character Details Card */}
      <div className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-white space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-3xl bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center text-5xl font-extrabold text-indigo-800 shrink-0">
              {item.character}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-extrabold text-slate-900">
                  Arti: {item.meaningId}
                </h3>
                <span className="text-xs font-bold text-slate-500">
                  · {item.strokeCount} goresan
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-indigo-700">
                Cara baca: {item.nativeReading}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">{item.mnemonicId}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              try {
                unlockSpeechAudio();
                if (audioStatus === "playing" || audioStatus === "loading") {
                  stopSpeaking();
                  setAudioStatus("idle");
                  return;
                }
                setAudioError(null);
                speakNativeText(
                  item.exampleWord || item.character,
                  language.speechLang,
                  () => setAudioStatus("playing"),
                  () => setAudioStatus("idle"),
                  {
                    onLoading: () => setAudioStatus("loading"),
                    onError: (msg) => {
                      setAudioStatus("idle");
                      setAudioError(msg);
                    },
                  }
                );
              } catch {
                setAudioStatus("idle");
                setAudioError("Audio pelafalan sedang mengalami kendala.");
              }
            }}
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl border text-xs font-bold shrink-0 self-start sm:self-center cursor-pointer transition-colors ${
              audioStatus === "playing"
                ? "bg-sky-500 border-sky-600 text-white"
                : audioStatus === "loading"
                  ? "bg-sky-100 border-sky-300 text-sky-800"
                  : "bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-700"
            }`}
          >
            {audioStatus === "loading" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
            <span>
              {audioStatus === "loading"
                ? "Memuat suara..."
                : audioStatus === "playing"
                  ? "Memutar..."
                  : `Cara Pengucapan (${item.exampleWord})`}
            </span>
          </button>
        </div>

        {audioError && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
            {audioError}
          </div>
        )}

        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            <strong className="text-slate-900">Contoh kata:</strong>{" "}
            <span className="font-bold text-indigo-700">{item.exampleWord}</span>{" "}
            <span className="text-slate-600">({item.exampleReading})</span>
          </span>
          <span className="font-bold text-emerald-700">
            Translate: {item.exampleMeaningId}
          </span>
        </div>
      </div>

      {/* Stroke Order + Interactive Writing Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Animated Stroke Order */}
        <div className="p-4 rounded-3xl border border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-slate-900">
              Urutan Penulisan ({item.strokeCount} Goresan)
            </h4>
            <button
              type="button"
              onClick={playStrokeAnimation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isPlayingAnim ? "Memutar..." : "Putar Urutan"}</span>
            </button>
          </div>

          <div className="w-48 h-48 mx-auto rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 relative overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Tianzige guide lines */}
              <line x1="50" y1="0" x2="50" y2="100" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />

              {item.strokes.map((st) => {
                const isRevealed = activeStrokeStep === 0 || st.step <= activeStrokeStep;
                const isCurrent = st.step === activeStrokeStep;
                return (
                  <g key={st.step}>
                    <path
                      d={st.path}
                      fill="none"
                      stroke={
                        isCurrent
                          ? "#4f46e5"
                          : isRevealed
                            ? "#0f172a"
                            : "#e2e8f0"
                      }
                      strokeWidth={isCurrent ? 7 : 6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={st.startX}
                      cy={st.startY}
                      r={6.5}
                      fill={isCurrent ? "#4f46e5" : isRevealed ? "#0284c7" : "#94a3b8"}
                    />
                    <text
                      x={st.startX}
                      y={st.startY + 2.5}
                      textAnchor="middle"
                      fontSize="7"
                      fontWeight="bold"
                      fill="#ffffff"
                    >
                      {st.step}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Clickable stroke steps */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsPlayingAnim(false);
                setActiveStrokeStep(0);
              }}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                activeStrokeStep === 0
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Semua
            </button>
            {item.strokes.map((st) => (
              <button
                key={st.step}
                type="button"
                onClick={() => {
                  setIsPlayingAnim(false);
                  setActiveStrokeStep(st.step);
                }}
                className={`w-7 h-7 rounded-xl text-xs font-bold cursor-pointer ${
                  activeStrokeStep === st.step
                    ? "bg-indigo-500 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-indigo-50"
                }`}
              >
                {st.step}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5 leading-relaxed min-h-[44px]">
            {currentDirection}
          </p>
        </div>

        {/* Right: Interactive Tracing / Writing Canvas */}
        <div className="p-4 rounded-3xl border border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-slate-900">
              Latihan Tulis Langsung
            </h4>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowTraceGuide((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {showTraceGuide ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showTraceGuide ? "Sembunyikan Jiplakan" : "Jiplakan"}</span>
              </button>
              <button
                type="button"
                onClick={clearCanvas}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {hasDrawn ? <Eraser className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                <span>Hapus</span>
              </button>
            </div>
          </div>

          <div className="w-48 h-48 mx-auto rounded-2xl border-2 border-indigo-200 bg-sky-50/30 relative overflow-hidden select-none">
            {/* Cross grid & optional character trace watermark */}
            <svg
              viewBox="0 0 100 100"
              className="w-full h-full absolute inset-0 pointer-events-none"
            >
              <line x1="50" y1="0" x2="50" y2="100" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
              {showTraceGuide &&
                item.strokes.map((st) => (
                  <path
                    key={st.step}
                    d={st.path}
                    fill="none"
                    stroke="#c7d2fe"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
            </svg>

            <canvas
              ref={canvasRef}
              width={240}
              height={240}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-full relative z-10 touch-none cursor-crosshair"
            />
          </div>

          <p className="text-xs text-center text-slate-500">
            Tulis karakter <strong className="text-slate-800">{item.character}</strong> mengikuti urutan nomor goresan 1 → {item.strokeCount} menggunakan jari atau mouse.
          </p>
        </div>
      </div>
    </div>
  );
}
