import { useMemo } from "react";
import { Check, Flame, Trophy, Zap } from "lucide-react";
import { LEADERBOARD_SEED, WEEK_DAYS } from "../data/languages";
import type { LanguageItem, LeaderboardEntry } from "../types";

interface StreakAndLeaderboardProps {
  streak: number;
  xp: number;
  weekStreak: boolean[];
  language: LanguageItem;
  compact?: boolean;
}

export function StreakAndLeaderboard({
  streak,
  xp,
  weekStreak,
  language,
  compact = false,
}: StreakAndLeaderboardProps) {
  const todayIdx = new Date().getDay();

  const rankedLearners: LeaderboardEntry[] = useMemo(() => {
    const you: LeaderboardEntry = {
      id: "you",
      name: "You",
      handle: "@learner",
      languageFlag: language.flag,
      languageName: language.name,
      xp,
      streak,
      isCurrentUser: true,
    };

    return [...LEADERBOARD_SEED, you].sort((a, b) => b.xp - a.xp);
  }, [language.flag, language.name, streak, xp]);

  return (
    <div className="space-y-5">
      {/* Build Your Daily Streak */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Build Your Daily Streak
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Practice daily to keep your momentum going
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-amber-600 font-extrabold text-lg tabular-nums shrink-0">
            <Flame className="w-5 h-5 fill-amber-500 text-amber-500" />
            <span>{streak}d</span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {WEEK_DAYS.map((day, idx) => {
            const active = Boolean(weekStreak[idx]);
            const isToday = idx === todayIdx;
            return (
              <div key={day} className="flex flex-col items-center gap-1.5">
                <span
                  className={`text-[11px] font-bold ${
                    isToday ? "text-sky-600" : "text-slate-400"
                  }`}
                >
                  {day}
                </span>
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-colors ${
                    active
                      ? "bg-amber-500 border-amber-600 text-white"
                      : isToday
                        ? "bg-sky-50 border-sky-400 text-sky-600"
                        : "bg-slate-50 border-slate-200 text-slate-300"
                  }`}
                >
                  {active ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Join Learners Leaderboard */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Join Learners
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sky League · Live Weekly XP
            </p>
          </div>
          <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
        </div>

        <div className="divide-y divide-slate-100">
          {(compact ? rankedLearners.slice(0, 5) : rankedLearners).map((entry, idx) => {
            const rank = idx + 1;
            return (
              <div
                key={entry.id}
                className={`py-2.5 px-2.5 -mx-2.5 rounded-2xl flex items-center justify-between gap-3 ${
                  entry.isCurrentUser ? "bg-sky-50/90" : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 text-center text-xs font-extrabold tabular-nums shrink-0 ${
                      rank === 1
                        ? "text-amber-600"
                        : rank === 2
                          ? "text-slate-500"
                          : rank === 3
                            ? "text-orange-600"
                            : "text-slate-400"
                    }`}
                  >
                    {rank}
                  </span>
                  <span className="text-xl leading-none shrink-0" aria-hidden="true">
                    {entry.languageFlag}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold truncate ${
                        entry.isCurrentUser ? "text-sky-800" : "text-slate-900"
                      }`}
                    >
                      {entry.name} {entry.isCurrentUser ? "(You)" : ""}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {entry.languageName} · {entry.streak}d streak
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs font-extrabold text-slate-700 tabular-nums shrink-0">
                  <Zap className="w-3.5 h-3.5 text-sky-500 fill-sky-500" />
                  <span>{entry.xp.toLocaleString()} XP</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
