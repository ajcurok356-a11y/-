"use client";

import React, { useMemo } from "react";
import {
  Flame,
  Coins,
  Sparkles,
  Volume2,
  Star,
  Zap,
  Grid,
  Hammer,
  Swords,
  ArrowRight,
  Target,
  CheckCircle2,
  BookOpen,
} from "lucide-react";
import type { Deck, Card, Quest } from "@/db/schema";
import type { SafeUser } from "@/lib/auth";
import type { RecentGameItem } from "@/lib/bootstrap-data";
import type { GameModeId } from "@/components/GameArenaView";
import {
  getGameModeLabel,
  getStudentLevelInfo,
  speakPhrase,
  type NavTab,
  type UiLang,
} from "@/lib/ui-helpers";

interface OverviewViewProps {
  user: SafeUser;
  decks: Deck[];
  cards: Card[];
  quests: Quest[];
  recentGames: RecentGameItem[];
  onNavigate: (tab: NavTab) => void;
  onQuickPlayGame: (mode: GameModeId, deckId?: number | null) => void;
  onToggleFavoriteCard: (card: Card) => void;
  uiLang: UiLang;
}

export function OverviewView({
  user,
  decks,
  cards,
  quests,
  recentGames,
  onNavigate,
  onQuickPlayGame,
  onToggleFavoriteCard,
  uiLang,
}: OverviewViewProps) {
  const levelInfo = getStudentLevelInfo(user.xp, uiLang);

  // Calculate today's / session XP earned by this student
  const userRecentXp = useMemo(() => {
    const mine = recentGames.filter((g) => g.userId === user.id);
    if (mine.length === 0) return 95;
    return Math.min(
      user.dailyGoalXp * 2,
      mine.slice(0, 3).reduce((acc, g) => acc + g.xpEarned, 0)
    );
  }, [recentGames, user.dailyGoalXp, user.id]);

  const dailyPct = Math.min(
    100,
    Math.round((userRecentXp / Math.max(30, user.dailyGoalXp)) * 100)
  );

  // Mastery by language track
  const trackStats = useMemo(() => {
    const kyDeckIds = new Set(
      decks
        .filter((d) => d.languageTrack === "kyrgyz" || d.languageTrack === "bridge")
        .map((d) => d.id)
    );
    const enDeckIds = new Set(
      decks
        .filter((d) => d.languageTrack === "english" || d.languageTrack === "bridge")
        .map((d) => d.id)
    );

    const kyCards = cards.filter((c) => kyDeckIds.has(c.deckId));
    const enCards = cards.filter((c) => enDeckIds.has(c.deckId));

    const kyAvg =
      kyCards.length > 0
        ? Math.round(
            kyCards.reduce((s, c) => s + c.masteryScore, 0) / kyCards.length
          )
        : 0;
    const enAvg =
      enCards.length > 0
        ? Math.round(
            enCards.reduce((s, c) => s + c.masteryScore, 0) / enCards.length
          )
        : 0;

    return {
      kyAvg,
      kyCount: kyCards.length,
      enAvg,
      enCount: enCards.length,
    };
  }, [cards, decks]);

  // Featured Phrase of the Day
  const phraseOfTheDay = useMemo(() => {
    if (cards.length === 0) return null;
    const proverbs = cards.filter((c) => c.partOfSpeech === "idiom");
    return proverbs[0] ?? cards[0];
  }, [cards]);

  const activeQuests = useMemo(
    () => quests.filter((q) => !q.completed).slice(0, 3),
    [quests]
  );

  return (
    <div className="space-y-6">
      {/* Hero Student Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-rose-950 p-6 text-white shadow-xl sm:p-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-indigo-100 backdrop-blur-xs">
              <span>{user.avatarEmoji}</span>
              <span>{user.university}</span>
              <span>•</span>
              <span className="text-amber-300">
                Уровень {levelInfo.level}: {levelInfo.title}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">
              {uiLang === "ru"
                ? `Салам, ${user.name.split(" ")[0]}! Готовы к языковому квесту?`
                : `Salam, ${user.name.split(" ")[0]}! Ready for today's language quest?`}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-indigo-100/90">
              {uiLang === "ru"
                ? "Прокачивайте разговорный кыргызский и академический английский одновременно — через блиц-игры, сборку фраз и дуэли с боссами сессии!"
                : "Level up conversational Kyrgyz and academic English together through arcade blitz rounds, phrase forging, and exam boss battles!"}
            </p>

            {/* Level XP Bar */}
            <div className="mt-5 max-w-md">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-200">
                <span>Прогресс до Уровня {levelInfo.level + 1}</span>
                <span>
                  {user.xp} / {levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-500"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onQuickPlayGame("blitz_sprint", null)}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-amber-600 bg-amber-400 px-5 py-3 text-xs font-black text-slate-950 shadow-md transition hover:bg-amber-300 active:translate-y-0.5"
              >
                <Zap className="h-4 w-4" />
                <span>Быстрый Блиц-Спринт</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("decks")}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-xs font-extrabold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <BookOpen className="h-4 w-4" />
                <span>Открыть 3D-карточки ({cards.length})</span>
              </button>
            </div>
          </div>

          {/* Right Stats Box */}
          <div className="grid grid-cols-3 gap-3 lg:col-span-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur-xs">
              <Flame className="mx-auto h-6 w-6 text-orange-400" />
              <div className="mt-1.5 text-2xl font-black">
                {user.streakDays}
              </div>
              <div className="text-[11px] font-semibold text-indigo-200">
                Дней подряд
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur-xs">
              <Coins className="mx-auto h-6 w-6 text-amber-300" />
              <div className="mt-1.5 text-2xl font-black">{user.coins}</div>
              <div className="text-[11px] font-semibold text-indigo-200">
                Алтын монет
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur-xs">
              <Sparkles className="mx-auto h-6 w-6 text-emerald-300" />
              <div className="mt-1.5 text-2xl font-black">{dailyPct}%</div>
              <div className="text-[11px] font-semibold text-indigo-200">
                Дневная цель
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Launch 4 Mini-Games Strip */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900">
            🎮 Выберите игру и начните зарабатывать XP
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("arena")}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-600 hover:text-indigo-800"
          >
            <span>Все настройки арены</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              mode: "blitz_sprint" as GameModeId,
              title: "Блиц «Акыл Таймаш»",
              desc: "45 сек • Верно или Ловушка",
              color: "border-indigo-200 bg-indigo-50/60 hover:bg-indigo-50 text-indigo-950",
              icon: <Zap className="h-5 w-5 text-indigo-600" />,
            },
            {
              mode: "memory_matrix" as GameModeId,
              title: "Тумар Мемори",
              desc: "Соедини пары KY ↔ EN",
              color: "border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50 text-emerald-950",
              icon: <Grid className="h-5 w-5 text-emerald-600" />,
            },
            {
              mode: "sentence_forge" as GameModeId,
              title: "Конструктор «Сөз Кура»",
              desc: "Сборка живых фраз",
              color: "border-amber-200 bg-amber-50/60 hover:bg-amber-50 text-amber-950",
              icon: <Hammer className="h-5 w-5 text-amber-600" />,
            },
            {
              mode: "quiz_battle" as GameModeId,
              title: "Босс-Дуэль Сессии",
              desc: "RPG битва с Драконом",
              color: "border-rose-200 bg-rose-50/60 hover:bg-rose-50 text-rose-950",
              icon: <Swords className="h-5 w-5 text-rose-600" />,
            },
          ].map((item) => (
            <button
              key={item.mode}
              type="button"
              onClick={() => onQuickPlayGame(item.mode, null)}
              className={`flex items-center gap-3.5 rounded-2xl border p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md ${item.color}`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-2xs">
                {item.icon}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold">
                  {item.title}
                </div>
                <div className="truncate text-xs opacity-75">{item.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Android APK promo banner */}
      <button
        type="button"
        data-apk-promo
        onClick={() => onNavigate("download")}
        className="flex w-full flex-col gap-3 rounded-3xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-rose-50 p-5 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-4">
          <div
            className="h-14 w-14 shrink-0 rounded-2xl bg-cover bg-center shadow-md ring-2 ring-white"
            style={{ backgroundImage: "url('/app-icon-192.png')" }}
            role="img"
            aria-label="Иконка Android приложения"
          />
          <div>
            <div className="text-sm font-extrabold text-slate-900">
              📱 Два отдельных Android-приложения ТилОюн
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Онлайн-клиент с общим рейтингом и полностью автономный APK без интернета — оба готовы к установке.
            </div>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white">
          <span>Выбрать APK →</span>
        </span>
      </button>

      {/* Middle Grid: Language Mastery + Phrase of the Day */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Dual Track Mastery */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
          <h3 className="text-base font-extrabold text-slate-900">
            Прогресс по двум языковым направлениям
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Средний индекс запоминания карточек по результатам ваших тренировок и игр
          </p>

          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🇰🇬</span>
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      Кыргыз тили (Кыргызский язык)
                    </div>
                    <div className="text-xs text-slate-500">
                      Активных фраз в базе: {trackStats.kyCount}
                    </div>
                  </div>
                </div>
                <span className="text-lg font-black text-rose-700">
                  {trackStats.kyAvg}%
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-600 to-amber-500"
                  style={{ width: `${trackStats.kyAvg}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🇬🇧</span>
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      English (Академический и IT)
                    </div>
                    <div className="text-xs text-slate-500">
                      Активных фраз в базе: {trackStats.enCount}
                    </div>
                  </div>
                </div>
                <span className="text-lg font-black text-indigo-700">
                  {trackStats.enAvg}%
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500"
                  style={{ width: `${trackStats.enAvg}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Phrase of the Day */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
          {phraseOfTheDay ? (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                    ✨ Крылатая фраза дня (Кыргызча + English)
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteCard(phraseOfTheDay)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-500"
                    title="В избранное"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        phraseOfTheDay.isFavorite
                          ? "fill-amber-400 text-amber-400"
                          : ""
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="text-xl font-black text-rose-700">
                    🇰🇬 «{phraseOfTheDay.kyrgyzText}»
                  </div>
                  {phraseOfTheDay.kyrgyzTranslit && (
                    <div className="text-xs text-slate-400">
                      Транслит: [{phraseOfTheDay.kyrgyzTranslit}]
                    </div>
                  )}
                  <div className="text-lg font-extrabold text-indigo-700">
                    🇬🇧 “{phraseOfTheDay.englishText}”
                  </div>
                  <div className="text-sm font-medium text-slate-700">
                    🇷🇺 {phraseOfTheDay.russianMeaning}
                  </div>
                </div>

                {phraseOfTheDay.exampleSentence && (
                  <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs italic text-slate-600">
                    {phraseOfTheDay.exampleSentence}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => speakPhrase(phraseOfTheDay.kyrgyzText, "ky")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Слушать Кыргызча</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakPhrase(phraseOfTheDay.englishText, "en")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Listen in English</span>
                </button>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-sm text-slate-500">
              Добавьте карточки в модули, чтобы видеть фразу дня!
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Active Quests & Recent Sessions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Target className="h-5 w-5 text-amber-500" />
              <span>Активные студенческие квесты</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("quests")}
              className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800"
            >
              Управление квестами →
            </button>
          </div>

          {activeQuests.length === 0 ? (
            <div className="rounded-2xl bg-emerald-50/70 p-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <div className="mt-2 text-sm font-extrabold text-emerald-900">
                Все текущие квесты закрыты!
              </div>
              <button
                type="button"
                onClick={() => onNavigate("quests")}
                className="mt-3 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                Создать новый квест
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeQuests.map((q) => {
                const pct = Math.min(
                  100,
                  Math.round((q.currentCount / Math.max(1, q.targetCount)) * 100)
                );
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {q.title}
                      </span>
                      <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-900">
                        +{q.rewardXp} XP
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-600">
                        {q.currentCount}/{q.targetCount}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Matches */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">
              Последние игры кампуса
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("leaderboard")}
              className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800"
            >
              Рейтинг ВУЗов →
            </button>
          </div>

          <div className="space-y-2.5">
            {recentGames.slice(0, 4).map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-slate-900">
                    {g.userAvatar} {g.userName} •{" "}
                    {getGameModeLabel(g.gameMode, uiLang)}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {g.deckTitle} • Точность {g.accuracy}%
                  </div>
                </div>
                <span className="ml-2 shrink-0 rounded-lg bg-emerald-100 px-2 py-1 text-xs font-extrabold text-emerald-800">
                  +{g.xpEarned} XP
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
