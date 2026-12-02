"use client";

import React, { useMemo } from "react";
import {
  Trophy,
  Flame,
  GraduationCap,
  Award,
  Clock,
  Sparkles,
} from "lucide-react";
import type {
  LeaderboardStudent,
  RecentGameItem,
} from "@/lib/bootstrap-data";
import {
  getDirectionLabel,
  getGameModeLabel,
  type UiLang,
} from "@/lib/ui-helpers";

interface LeaderboardViewProps {
  leaderboard: LeaderboardStudent[];
  recentGames: RecentGameItem[];
  currentUserId: number;
  uiLang: UiLang;
}

export function LeaderboardView({
  leaderboard,
  recentGames,
  currentUserId,
  uiLang,
}: LeaderboardViewProps) {
  const universityRanking = useMemo(() => {
    const map = new Map<
      string,
      { university: string; totalXp: number; studentsCount: number }
    >();
    for (const st of leaderboard) {
      const prev = map.get(st.university) ?? {
        university: st.university,
        totalXp: 0,
        studentsCount: 0,
      };
      map.set(st.university, {
        university: st.university,
        totalXp: prev.totalXp + st.xp,
        studentsCount: prev.studentsCount + 1,
      });
    }
    return Array.from(map.values()).sort((a, b) => b.totalXp - a.totalXp);
  }, [leaderboard]);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-950 p-6 text-white shadow-lg sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300">
          <Trophy className="h-3.5 w-3.5" />
          <span>Лига Университетов Кыргызстана</span>
        </div>
        <h2 className="mt-2 text-2xl font-black sm:text-3xl">
          {uiLang === "ru"
            ? "Рейтинг студентов и ВУЗов"
            : "Student & University Leaderboard"}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-indigo-200">
          Каждая сыгранная партия приносит очки опыта (XP) как лично вам, так и вашему университету в общем зачёте!
        </p>

        {/* Top 3 Podium */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {leaderboard.slice(0, 3).map((student, idx) => {
            const medals = ["🥇 1 место", "🥈 2 место", "🥉 3 место"];
            const ringStyles = [
              "border-amber-400/60 bg-amber-400/15",
              "border-slate-300/40 bg-white/10",
              "border-orange-400/40 bg-orange-400/10",
            ];
            return (
              <div
                key={student.id}
                className={`rounded-2xl border p-4 backdrop-blur-xs ${ringStyles[idx]}`}
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-amber-200">
                  <span>{medals[idx]}</span>
                  <span className="inline-flex items-center gap-1 text-orange-300">
                    <Flame className="h-3.5 w-3.5" />
                    {student.streakDays} дн.
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-2xl">
                    {student.avatarEmoji}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-base font-extrabold text-white">
                      {student.name}
                    </div>
                    <div className="truncate text-xs text-indigo-200">
                      {student.university}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
                  <span className="font-black text-amber-300">
                    {student.xp} XP
                  </span>
                  <span className="text-indigo-200">
                    Точность: {student.avgAccuracy}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Individual Student Table */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Award className="h-5 w-5 text-indigo-600" />
              <span>Индивидуальный зачёт студентов</span>
            </h3>
            <span className="text-xs font-semibold text-slate-400">
              Всего участников: {leaderboard.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {leaderboard.map((st, idx) => {
              const isMe = st.id === currentUserId;
              return (
                <div
                  key={st.id}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 transition ${
                    isMe
                      ? "border-indigo-400 bg-indigo-50/60 ring-1 ring-indigo-300"
                      : "border-slate-100 bg-slate-50/60 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                        idx === 0
                          ? "bg-amber-400 text-slate-950"
                          : idx === 1
                          ? "bg-slate-300 text-slate-900"
                          : idx === 2
                          ? "bg-orange-300 text-slate-950"
                          : "bg-white text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-xl">{st.avatarEmoji}</span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-slate-900">
                        {st.name}{" "}
                        {isMe && (
                          <span className="ml-1 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] text-white">
                            Вы
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-slate-500">
                        {st.university} • Стрик {st.streakDays} дн.
                      </div>
                    </div>
                  </div>

                  <div className="ml-3 text-right shrink-0">
                    <div className="text-sm font-black text-indigo-700">
                      {st.xp} XP
                    </div>
                    <div className="text-[11px] font-semibold text-slate-400">
                      {st.coins} 🪙 Алтын
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: University Ranking & Live Activity */}
        <div className="space-y-6 lg:col-span-5">
          {/* University Cup */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <GraduationCap className="h-5 w-5 text-rose-600" />
              <span>Кубок ВУЗов (суммарный XP)</span>
            </h3>

            <div className="space-y-3">
              {universityRanking.map((u, idx) => {
                const topXp = universityRanking[0]?.totalXp || 1;
                const barPct = Math.max(
                  12,
                  Math.round((u.totalXp / topXp) * 100)
                );
                return (
                  <div key={u.university}>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-800">
                        {idx + 1}. {u.university}{" "}
                        <span className="text-slate-400">
                          ({u.studentsCount} студ.)
                        </span>
                      </span>
                      <span className="font-extrabold text-rose-700">
                        {u.totalXp} XP
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-600 to-amber-500"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Games Feed */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Clock className="h-5 w-5 text-emerald-600" />
              <span>Лента недавних игр</span>
            </h3>

            {recentGames.length === 0 ? (
              <p className="text-xs text-slate-500">
                Пока нет завершённых матчей. Сыграйте первый раунд!
              </p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {recentGames.slice(0, 8).map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>
                        {g.userAvatar} {g.userName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Sparkles className="h-3 w-3" />+{g.xpEarned} XP
                      </span>
                    </div>
                    <div className="mt-1 text-slate-600">
                      {getGameModeLabel(g.gameMode, uiLang)} •{" "}
                      <span className="font-semibold">{g.accuracy}%</span>{" "}
                      точность (комбо x{g.maxCombo})
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {g.deckTitle} • {getDirectionLabel(g.languageDirection)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
