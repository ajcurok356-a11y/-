"use client";

import React, { useState, useCallback } from "react";
import {
  LayoutDashboard,
  Gamepad2,
  BookOpen,
  Target,
  Trophy,
  UserCircle,
  Menu,
  X,
  Flame,
  Coins,
  Sparkles,
  LogOut,
  Users,
  RefreshCw,
  Download,
} from "lucide-react";
import type { BootstrapPayload } from "@/lib/bootstrap-data";
import type { Deck, Card, Quest } from "@/db/schema";
import { AuthPortal } from "@/components/AuthPortal";
import { OverviewView } from "@/components/OverviewView";
import {
  GameArenaView,
  type CompleteGamePayload,
  type GameModeId,
} from "@/components/GameArenaView";
import { DecksAndCardsView } from "@/components/DecksAndCardsView";
import { QuestsView } from "@/components/QuestsView";
import { LeaderboardView } from "@/components/LeaderboardView";
import { ProfileView } from "@/components/ProfileView";
import { DownloadApkView } from "@/components/DownloadApkView";
import {
  getStudentLevelInfo,
  type NavTab,
  type UiLang,
} from "@/lib/ui-helpers";

interface TilOyunAppProps {
  initialData: BootstrapPayload;
}

interface ToastMessage {
  id: number;
  text: string;
  type: "success" | "error" | "info";
}

export function TilOyunApp({ initialData }: TilOyunAppProps) {
  const [data, setData] = useState<BootstrapPayload>(initialData);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [uiLang, setUiLang] = useState<UiLang>("ru");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Arena quick-launch params
  const [arenaDeckId, setArenaDeckId] = useState<number | null>(null);
  const [arenaGameMode, setArenaGameMode] = useState<GameModeId | null>(null);
  const [arenaLaunchKey, setArenaLaunchKey] = useState(0);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (text: string, type: ToastMessage["type"] = "success") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, text, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const refreshAllData = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (res.ok) {
        const next: BootstrapPayload = await res.json();
        setData(next);
      }
    } catch {
      pushToast("Не удалось обновить данные", "error");
    } finally {
      setRefreshing(false);
    }
  }, [pushToast]);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await refreshAllData();
      pushToast("Вы вышли из аккаунта", "info");
    } catch {
      pushToast("Ошибка при выходе", "error");
    }
  }

  // If logged out, show full-screen AuthPortal
  if (!data.user) {
    return (
      <AuthPortal
        demoAccounts={data.demoAccounts}
        onAuthenticated={async () => {
          await refreshAllData();
          setActiveTab("overview");
        }}
        uiLang={uiLang}
      />
    );
  }

  const user = data.user;
  const levelInfo = getStudentLevelInfo(user.xp, uiLang);

  // Optimistic Profile Update
  async function handleUpdateProfile(updates: {
    name: string;
    university: string;
    avatarEmoji: string;
    dailyGoalXp: number;
    preferredTrack: string;
  }) {
    const prevUser = data.user;
    if (!prevUser) return;

    setData((prev) => ({
      ...prev,
      user: prev.user ? { ...prev.user, ...updates } : null,
      leaderboard: prev.leaderboard.map((st) =>
        st.id === prevUser.id
          ? {
              ...st,
              name: updates.name,
              university: updates.university,
              avatarEmoji: updates.avatarEmoji,
              preferredTrack: updates.preferredTrack,
            }
          : st
      ),
    }));

    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed");
      const json = await res.json();
      setData((prev) => ({ ...prev, user: json.user }));
      pushToast("Профиль студента обновлён!");
    } catch {
      setData((prev) => ({ ...prev, user: prevUser }));
      pushToast("Ошибка сохранения профиля", "error");
    }
  }

  // Optimistic Decks CRUD
  async function handleCreateDeck(payload: {
    title: string;
    description: string;
    languageTrack: string;
    level: string;
    category: string;
    coverIcon: string;
    accentColor: string;
  }): Promise<Deck | null> {
    const tempId = -Date.now();
    const optimisticDeck: Deck = {
      id: tempId,
      title: payload.title,
      description: payload.description,
      languageTrack: payload.languageTrack,
      level: payload.level,
      category: payload.category,
      coverIcon: payload.coverIcon,
      accentColor: payload.accentColor,
      authorId: user.id,
      isPublic: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setData((prev) => ({ ...prev, decks: [...prev.decks, optimisticDeck] }));

    try {
      const res = await fetch("/api/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");

      setData((prev) => ({
        ...prev,
        decks: prev.decks.map((d) => (d.id === tempId ? json.deck : d)),
      }));
      pushToast(`Модуль «${json.deck.title}» создан!`);
      return json.deck as Deck;
    } catch {
      setData((prev) => ({
        ...prev,
        decks: prev.decks.filter((d) => d.id !== tempId),
      }));
      pushToast("Не удалось создать модуль", "error");
      return null;
    }
  }

  async function handleUpdateDeck(id: number, updates: Partial<Deck>) {
    const prevDecks = data.decks;
    setData((prev) => ({
      ...prev,
      decks: prev.decks.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    }));

    try {
      const res = await fetch(`/api/decks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed");
      const json = await res.json();
      setData((prev) => ({
        ...prev,
        decks: prev.decks.map((d) => (d.id === id ? json.deck : d)),
      }));
      pushToast("Модуль сохранён");
    } catch {
      setData((prev) => ({ ...prev, decks: prevDecks }));
      pushToast("Ошибка обновления модуля", "error");
    }
  }

  async function handleDeleteDeck(id: number) {
    const prevDecks = data.decks;
    const prevCards = data.cards;

    setData((prev) => ({
      ...prev,
      decks: prev.decks.filter((d) => d.id !== id),
      cards: prev.cards.filter((c) => c.deckId !== id),
    }));

    try {
      const res = await fetch(`/api/decks/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      pushToast("Модуль удалён", "info");
    } catch {
      setData((prev) => ({ ...prev, decks: prevDecks, cards: prevCards }));
      pushToast("Ошибка удаления модуля", "error");
    }
  }

  // Optimistic Cards CRUD
  async function handleCreateCard(payload: {
    deckId: number;
    kyrgyzText: string;
    kyrgyzTranslit: string;
    englishText: string;
    russianMeaning: string;
    exampleSentence: string;
    partOfSpeech: string;
    difficulty: number;
    isFavorite: boolean;
  }): Promise<Card | null> {
    const tempId = -Date.now();
    const optimisticCard: Card = {
      id: tempId,
      ...payload,
      masteryScore: 25,
      timesPracticed: 0,
      createdAt: new Date(),
    };

    setData((prev) => ({ ...prev, cards: [...prev.cards, optimisticCard] }));

    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");

      setData((prev) => ({
        ...prev,
        cards: prev.cards.map((c) => (c.id === tempId ? json.card : c)),
      }));
      pushToast("Трёхъязычная карточка добавлена!");
      return json.card as Card;
    } catch {
      setData((prev) => ({
        ...prev,
        cards: prev.cards.filter((c) => c.id !== tempId),
      }));
      pushToast("Не удалось добавить карточку", "error");
      return null;
    }
  }

  async function handleUpdateCard(id: number, updates: Partial<Card>) {
    const prevCards = data.cards;
    setData((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));

    try {
      const res = await fetch(`/api/cards/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed");
      const json = await res.json();
      setData((prev) => ({
        ...prev,
        cards: prev.cards.map((c) => (c.id === id ? json.card : c)),
      }));
    } catch {
      setData((prev) => ({ ...prev, cards: prevCards }));
      pushToast("Не удалось обновить карточку", "error");
    }
  }

  async function handleDeleteCard(id: number) {
    const prevCards = data.cards;
    setData((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== id),
    }));

    try {
      const res = await fetch(`/api/cards/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      pushToast("Карточка удалена", "info");
    } catch {
      setData((prev) => ({ ...prev, cards: prevCards }));
      pushToast("Ошибка удаления карточки", "error");
    }
  }

  // Optimistic Quests CRUD
  async function handleCreateQuest(payload: {
    title: string;
    targetLanguage: string;
    gameMode: string;
    targetCount: number;
    rewardXp: number;
    rewardCoins: number;
    dueDate: string;
  }) {
    const tempId = -Date.now();
    const optimisticQuest: Quest = {
      id: tempId,
      userId: user.id,
      ...payload,
      currentCount: 0,
      completed: false,
      createdAt: new Date(),
    };

    setData((prev) => ({
      ...prev,
      quests: [optimisticQuest, ...prev.quests],
    }));

    try {
      const res = await fetch("/api/quests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error("Failed");

      setData((prev) => ({
        ...prev,
        quests: prev.quests.map((q) => (q.id === tempId ? json.quest : q)),
      }));
      pushToast("Новый учебный квест создан!");
    } catch {
      setData((prev) => ({
        ...prev,
        quests: prev.quests.filter((q) => q.id !== tempId),
      }));
      pushToast("Не удалось создать квест", "error");
    }
  }

  async function handleUpdateQuest(id: number, updates: Partial<Quest>) {
    const prevQuests = data.quests;
    const prevUser = data.user;
    const targetQuest = prevQuests.find((q) => q.id === id);

    setData((prev) => ({
      ...prev,
      quests: prev.quests.map((q) => (q.id === id ? { ...q, ...updates } : q)),
    }));

    try {
      const res = await fetch(`/api/quests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed");
      const json = await res.json();

      setData((prev) => ({
        ...prev,
        user: json.user ?? prev.user,
        quests: prev.quests.map((q) => (q.id === id ? json.quest : q)),
        leaderboard: prev.leaderboard
          .map((st) =>
            st.id === user.id && json.user
              ? { ...st, xp: json.user.xp, coins: json.user.coins }
              : st
          )
          .sort((a, b) => b.xp - a.xp),
      }));

      if (targetQuest && !targetQuest.completed && json.quest.completed) {
        pushToast(
          `🎉 Квест выполнен! +${json.quest.rewardXp} XP и +${json.quest.rewardCoins} Алтын!`
        );
      }
    } catch {
      setData((prev) => ({ ...prev, quests: prevQuests, user: prevUser }));
      pushToast("Ошибка обновления квеста", "error");
    }
  }

  async function handleDeleteQuest(id: number) {
    const prevQuests = data.quests;
    setData((prev) => ({
      ...prev,
      quests: prev.quests.filter((q) => q.id !== id),
    }));

    try {
      const res = await fetch(`/api/quests/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      pushToast("Квест удалён", "info");
    } catch {
      setData((prev) => ({ ...prev, quests: prevQuests }));
      pushToast("Ошибка удаления квеста", "error");
    }
  }

  // Game Completion Persistence + Optimistic State Update
  async function handleCompleteGame(payload: CompleteGamePayload) {
    const masteryDelta =
      payload.accuracy >= 80 ? 12 : payload.accuracy >= 50 ? 6 : 3;

    // Optimistic update of cards & user XP
    setData((prev) => {
      if (!prev.user) return prev;
      const nextXp = prev.user.xp + payload.xpEarned;
      const nextCoins = Math.max(
        0,
        prev.user.coins - payload.coinsSpent + payload.coinsEarned
      );

      return {
        ...prev,
        user: {
          ...prev.user,
          xp: nextXp,
          coins: nextCoins,
        },
        cards: prev.cards.map((c) =>
          payload.practicedCardIds.includes(c.id)
            ? {
                ...c,
                timesPracticed: c.timesPracticed + 1,
                masteryScore: Math.min(100, c.masteryScore + masteryDelta),
              }
            : c
        ),
      };
    });

    try {
      const res = await fetch("/api/games/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed");
      const json = await res.json();

      const deckObj = payload.deckId
        ? data.decks.find((d) => d.id === payload.deckId)
        : undefined;

      setData((prev) => ({
        ...prev,
        user: json.user,
        quests: json.quests,
        recentGames: [
          {
            id: json.session.id,
            userId: user.id,
            userName: json.user.name,
            userAvatar: json.user.avatarEmoji,
            deckId: payload.deckId,
            deckTitle: deckObj?.title ?? "Микс всех модулей",
            gameMode: payload.gameMode,
            languageDirection: payload.languageDirection,
            score: payload.score,
            xpEarned: payload.xpEarned,
            coinsEarned: payload.coinsEarned,
            accuracy: payload.accuracy,
            maxCombo: payload.maxCombo,
            cardsReviewed: payload.cardsReviewed,
            durationSeconds: payload.durationSeconds,
            createdAt: json.session.createdAt,
          },
          ...prev.recentGames,
        ],
        leaderboard: prev.leaderboard
          .map((st) =>
            st.id === user.id
              ? {
                  ...st,
                  xp: json.user.xp,
                  coins: json.user.coins,
                  gamesPlayed: st.gamesPlayed + 1,
                }
              : st
          )
          .sort((a, b) => b.xp - a.xp),
      }));

      pushToast(
        `+${payload.xpEarned + (json.bonusXp ?? 0)} XP сохранено в рейтинг!`
      );

      return {
        bonusXp: json.bonusXp ?? 0,
        bonusCoins: json.bonusCoins ?? 0,
        questCompletedTitles: json.questCompletedTitles ?? [],
      };
    } catch {
      pushToast("Не удалось синхронизировать результат игры", "error");
      return null;
    }
  }

  const navItems: Array<{
    id: NavTab;
    labelRu: string;
    labelEn: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: "overview",
      labelRu: "Главная",
      labelEn: "Dashboard",
      icon: <LayoutDashboard className="h-5 w-5" />,
    },
    {
      id: "arena",
      labelRu: "Игровая Арена",
      labelEn: "Game Arena",
      icon: <Gamepad2 className="h-5 w-5" />,
      badge: "4 игры",
    },
    {
      id: "decks",
      labelRu: "Модули и 3D-Словарь",
      labelEn: "Decks & Cards",
      icon: <BookOpen className="h-5 w-5" />,
      badge: String(data.cards.length),
    },
    {
      id: "quests",
      labelRu: "Квесты и Цели",
      labelEn: "Student Quests",
      icon: <Target className="h-5 w-5" />,
      badge: String(data.quests.filter((q) => !q.completed).length),
    },
    {
      id: "leaderboard",
      labelRu: "Рейтинг ВУЗов",
      labelEn: "Leaderboard",
      icon: <Trophy className="h-5 w-5" />,
    },
    {
      id: "download",
      labelRu: "Android APK",
      labelEn: "Android APK",
      icon: <Download className="h-5 w-5" />,
      badge: "2 APK",
    },
    {
      id: "profile",
      labelRu: "Профиль студента",
      labelEn: "Profile",
      icon: <UserCircle className="h-5 w-5" />,
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand Logo */}
        <div className="flex items-center justify-between px-2 py-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("overview");
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 via-indigo-600 to-amber-500 text-xl text-white shadow-md">
              🦅
            </div>
            <div>
              <div className="text-lg font-black tracking-tight text-slate-900">
                ТилОюн
              </div>
              <div className="text-[11px] font-bold text-indigo-600">
                Кыргызча & English Game
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="mt-6 space-y-1.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "arena") {
                    setArenaGameMode(null);
                  }
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-sm font-extrabold transition ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={active ? "text-amber-300" : "text-slate-400"}>
                    {item.icon}
                  </span>
                  <span>
                    {uiLang === "ru" ? item.labelRu : item.labelEn}
                  </span>
                </div>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-indigo-50 text-indigo-700"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Student Summary Card */}
      <div className="mt-6 space-y-3 border-t border-slate-200/80 pt-4">
        <button
          type="button"
          data-apk-promo
          onClick={() => {
            setActiveTab("download");
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-rose-50 px-3.5 py-3 text-left transition hover:border-indigo-400"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg shadow-xs ring-1 ring-indigo-100">
              📱
            </span>
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                Скачать Android APK
              </div>
              <div className="text-[11px] font-semibold text-indigo-600">
                Онлайн + отдельная оффлайн-версия
              </div>
            </div>
          </div>
          <Download className="h-4 w-4 shrink-0 text-indigo-600" />
        </button>

        <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-2xs ring-1 ring-slate-200">
              {user.avatarEmoji}
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-slate-900">
                {user.name}
              </div>
              <div className="truncate text-[11px] text-slate-500">
                {user.university}
              </div>
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
              <span>Ур. {levelInfo.level}</span>
              <span>{user.xp} XP</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-indigo-600"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAuthModalOpen(true);
              }}
              className="flex items-center justify-center gap-1 rounded-xl bg-white py-1.5 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Аккаунты</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center gap-1 rounded-xl bg-white py-1.5 text-[11px] font-bold text-rose-600 ring-1 ring-slate-200 hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Выход</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="kyrgyz-pattern-bg flex min-h-screen">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-slate-200/90 bg-white/95 backdrop-blur-md lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarContent()}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden"
                aria-label="Открыть меню"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="hidden sm:block">
                {data.isAutoDemo ? (
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3 py-1 text-xs font-bold text-indigo-800 transition hover:bg-indigo-100"
                  >
                    <span>✨ Демо-студент: {user.name.split(" ")[0]}</span>
                    <span className="underline">Войти / Свой аккаунт</span>
                  </button>
                ) : (
                  <span className="text-xs font-bold text-slate-500">
                    🎓 {user.university}
                  </span>
                )}
              </div>
            </div>

            {/* Right Gamification Pills & UI Switcher */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="inline-flex items-center gap-1 rounded-xl bg-orange-50 px-2.5 py-1.5 text-xs font-extrabold text-orange-700 ring-1 ring-orange-200/80">
                <Flame className="h-4 w-4 fill-orange-500 text-orange-500" />
                <span>{user.streakDays}</span>
              </div>

              <div className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-1.5 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200/80">
                <Coins className="h-4 w-4 text-amber-600" />
                <span>{user.coins}</span>
              </div>

              <div className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-2.5 py-1.5 text-xs font-extrabold text-indigo-700 ring-1 ring-indigo-200/80">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <span>{user.xp} XP</span>
              </div>

              <button
                type="button"
                onClick={refreshAllData}
                disabled={refreshing}
                className="hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 sm:inline-flex"
                title="Обновить данные"
              >
                <RefreshCw
                  className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>

              {/* RU / EN UI Toggle */}
              <div className="flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-extrabold">
                <button
                  type="button"
                  onClick={() => setUiLang("ru")}
                  className={`rounded-lg px-2 py-1 transition ${
                    uiLang === "ru"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500"
                  }`}
                >
                  РУС
                </button>
                <button
                  type="button"
                  onClick={() => setUiLang("en")}
                  className={`rounded-lg px-2 py-1 transition ${
                    uiLang === "en"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500"
                  }`}
                >
                  ENG
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main View Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8">
          {activeTab === "overview" && (
            <OverviewView
              user={user}
              decks={data.decks}
              cards={data.cards}
              quests={data.quests}
              recentGames={data.recentGames}
              onNavigate={setActiveTab}
              onQuickPlayGame={(mode, deckId = null) => {
                setArenaDeckId(deckId);
                setArenaGameMode(mode);
                setArenaLaunchKey((k) => k + 1);
                setActiveTab("arena");
              }}
              onToggleFavoriteCard={(card) =>
                handleUpdateCard(card.id, { isFavorite: !card.isFavorite })
              }
              uiLang={uiLang}
            />
          )}

          {activeTab === "arena" && (
            <GameArenaView
              key={arenaLaunchKey}
              decks={data.decks}
              cards={data.cards}
              userCoins={user.coins}
              initialDeckId={arenaDeckId}
              initialGameMode={arenaGameMode}
              onCompleteGame={handleCompleteGame}
              onNavigateToDecks={() => setActiveTab("decks")}
              uiLang={uiLang}
            />
          )}

          {activeTab === "decks" && (
            <DecksAndCardsView
              decks={data.decks}
              cards={data.cards}
              onCreateDeck={handleCreateDeck}
              onUpdateDeck={handleUpdateDeck}
              onDeleteDeck={handleDeleteDeck}
              onCreateCard={handleCreateCard}
              onUpdateCard={handleUpdateCard}
              onDeleteCard={handleDeleteCard}
              onPlayDeckInArena={(deckId) => {
                setArenaDeckId(deckId);
                setArenaGameMode(null);
                setArenaLaunchKey((k) => k + 1);
                setActiveTab("arena");
              }}
              uiLang={uiLang}
            />
          )}

          {activeTab === "quests" && (
            <QuestsView
              quests={data.quests}
              onCreateQuest={handleCreateQuest}
              onUpdateQuest={handleUpdateQuest}
              onDeleteQuest={handleDeleteQuest}
              onLaunchGameMode={(mode) => {
                setArenaDeckId(null);
                setArenaGameMode(mode);
                setArenaLaunchKey((k) => k + 1);
                setActiveTab("arena");
              }}
              uiLang={uiLang}
            />
          )}

          {activeTab === "leaderboard" && (
            <LeaderboardView
              leaderboard={data.leaderboard}
              recentGames={data.recentGames}
              currentUserId={user.id}
              uiLang={uiLang}
            />
          )}

          {activeTab === "download" && <DownloadApkView uiLang={uiLang} />}

          {activeTab === "profile" && (
            <ProfileView
              user={user}
              isAutoDemo={data.isAutoDemo}
              onUpdateProfile={handleUpdateProfile}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              onLogout={handleLogout}
              uiLang={uiLang}
            />
          )}
        </main>
      </div>

      {/* Auth / Switch Account Modal */}
      {authModalOpen && (
        <AuthPortal
          isModal
          onCloseModal={() => setAuthModalOpen(false)}
          demoAccounts={data.demoAccounts}
          onAuthenticated={async () => {
            await refreshAllData();
            pushToast("Добро пожаловать в ТилОюн!");
          }}
          uiLang={uiLang}
        />
      )}

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-pop pointer-events-auto rounded-2xl px-4 py-3 text-xs font-extrabold text-white shadow-xl ${
              t.type === "error"
                ? "bg-rose-600"
                : t.type === "info"
                ? "bg-slate-900"
                : "bg-emerald-600"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
