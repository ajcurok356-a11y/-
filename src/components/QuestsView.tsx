"use client";

import React, { useState, useMemo } from "react";
import {
  Target,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Coins,
  Sparkles,
  Calendar,
  Gamepad2,
  X,
  Loader2,
  PlusCircle,
} from "lucide-react";
import type { Quest } from "@/db/schema";
import {
  getGameModeLabel,
  getTrackBadge,
  type UiLang,
} from "@/lib/ui-helpers";
import type { GameModeId } from "@/components/GameArenaView";

interface QuestsViewProps {
  quests: Quest[];
  onCreateQuest: (data: {
    title: string;
    targetLanguage: string;
    gameMode: string;
    targetCount: number;
    rewardXp: number;
    rewardCoins: number;
    dueDate: string;
  }) => Promise<void>;
  onUpdateQuest: (id: number, data: Partial<Quest>) => Promise<void>;
  onDeleteQuest: (id: number) => Promise<void>;
  onLaunchGameMode: (mode: GameModeId) => void;
  uiLang: UiLang;
}

export function QuestsView({
  quests,
  onCreateQuest,
  onUpdateQuest,
  onDeleteQuest,
  onLaunchGameMode,
  uiLang,
}: QuestsViewProps) {
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "completed"
  >("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [title, setTitle] = useState("");
  const [targetLanguage, setTargetLanguage] = useState("bridge");
  const [gameMode, setGameMode] = useState("blitz_sprint");
  const [targetCount, setTargetCount] = useState(3);
  const [rewardXp, setRewardXp] = useState(80);
  const [rewardCoins, setRewardCoins] = useState(25);
  const [dueDate, setDueDate] = useState("2026-05-30");
  const [submitting, setSubmitting] = useState(false);

  const filteredQuests = useMemo(() => {
    return quests.filter((q) => {
      if (statusFilter === "active") return !q.completed;
      if (statusFilter === "completed") return q.completed;
      return true;
    });
  }, [quests, statusFilter]);

  function openNewModal() {
    setEditingQuest(null);
    setTitle("");
    setTargetLanguage("bridge");
    setGameMode("blitz_sprint");
    setTargetCount(3);
    setRewardXp(85);
    setRewardCoins(30);
    setDueDate("2026-05-30");
    setModalOpen(true);
  }

  function openEditModal(q: Quest) {
    setEditingQuest(q);
    setTitle(q.title);
    setTargetLanguage(q.targetLanguage);
    setGameMode(q.gameMode);
    setTargetCount(q.targetCount);
    setRewardXp(q.rewardXp);
    setRewardCoins(q.rewardCoins);
    setDueDate(q.dueDate);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      if (editingQuest) {
        await onUpdateQuest(editingQuest.id, {
          title,
          targetLanguage,
          gameMode,
          targetCount,
          rewardXp,
          rewardCoins,
          dueDate,
        });
      } else {
        await onCreateQuest({
          title,
          targetLanguage,
          gameMode,
          targetCount,
          rewardXp,
          rewardCoins,
          dueDate,
        });
      }
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200">
              <Target className="h-3.5 w-3.5" />
              <span>Студенческие Квесты и Цели</span>
            </div>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900">
              {uiLang === "ru"
                ? "Доска учебных квестов"
                : "Student Quests & Study Goals"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Ставьте личные цели по кыргызскому и английскому — прогресс растёт автоматически во время игр или вручную!
            </p>
          </div>

          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            <span>Создать новый квест</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { id: "all", label: `Все квесты (${quests.length})` },
            {
              id: "active",
              label: `В процессе (${quests.filter((q) => !q.completed).length})`,
            },
            {
              id: "completed",
              label: `Выполнено (${quests.filter((q) => q.completed).length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setStatusFilter(tab.id as "all" | "active" | "completed")
              }
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === tab.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quests List */}
      {filteredQuests.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-2xl">
            🎯
          </div>
          <h3 className="mt-4 text-lg font-extrabold text-slate-900">
            Квестов в этой категории пока нет
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Создайте личный челлендж на неделю — например, пройти 3 раунда Конструктора Фраз или подготовиться к IELTS!
          </p>
          <button
            type="button"
            onClick={openNewModal}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить квест</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredQuests.map((quest) => {
            const pct = Math.min(
              100,
              Math.round((quest.currentCount / Math.max(1, quest.targetCount)) * 100)
            );
            const trackBadge = getTrackBadge(quest.targetLanguage, uiLang);

            return (
              <div
                key={quest.id}
                className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
                  quest.completed
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-200 bg-white shadow-sm hover:border-indigo-200"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${trackBadge.className}`}
                      >
                        {trackBadge.label}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                        {getGameModeLabel(quest.gameMode, uiLang)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(quest)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Редактировать квест"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteQuest(quest.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Удалить квест"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3
                    className={`mt-3 text-base font-extrabold ${
                      quest.completed
                        ? "text-emerald-900 line-through decoration-emerald-400"
                        : "text-slate-900"
                    }`}
                  >
                    {quest.title}
                  </h3>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">
                        Прогресс: {quest.currentCount} / {quest.targetCount}
                      </span>
                      <span className="text-indigo-700">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          quest.completed
                            ? "bg-emerald-500"
                            : "bg-gradient-to-r from-indigo-600 to-violet-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
                      <Sparkles className="h-3.5 w-3.5" />+{quest.rewardXp} XP
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-amber-800">
                      <Coins className="h-3.5 w-3.5 text-amber-600" />+
                      {quest.rewardCoins} Алтын
                    </span>
                    <span className="hidden items-center gap-1 text-slate-400 sm:inline-flex">
                      <Calendar className="h-3.5 w-3.5" />
                      {quest.dueDate}
                    </span>
                  </div>

                  {quest.completed ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Награда получена!</span>
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuest(quest.id, {
                            currentCount: Math.min(
                              quest.targetCount,
                              quest.currentCount + 1
                            ),
                            completed:
                              quest.currentCount + 1 >= quest.targetCount,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <PlusCircle className="h-3.5 w-3.5 text-indigo-600" />
                        <span>+1 шаг</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onLaunchGameMode(
                            quest.gameMode === "any"
                              ? "blitz_sprint"
                              : (quest.gameMode as GameModeId)
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-indigo-600"
                      >
                        <Gamepad2 className="h-3.5 w-3.5" />
                        <span>В игру</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Quest Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingQuest ? "Редактировать квест" : "Новый учебный квест"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Цель квеста
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Пройти 3 раунда Мемори без ошибок"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Языковой фокус
                  </label>
                  <select
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="bridge">🇰🇬 ↔ 🇬🇧 Оба языка</option>
                    <option value="kyrgyz">🇰🇬 Кыргызча</option>
                    <option value="english">🇬🇧 English</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Игровой режим
                  </label>
                  <select
                    value={gameMode}
                    onChange={(e) => setGameMode(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="any">🎮 Любая игра</option>
                    <option value="blitz_sprint">⚡ Блиц-Спринт</option>
                    <option value="memory_matrix">🧩 Матрица Памяти</option>
                    <option value="sentence_forge">🏗️ Конструктор Фраз</option>
                    <option value="quiz_battle">🏹 Босс-Дуэль</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Кол-во игр
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={targetCount}
                    onChange={(e) => setTargetCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Награда XP
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    step={5}
                    value={rewardXp}
                    onChange={(e) => setRewardXp(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Алтын 🪙
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    step={5}
                    value={rewardCoins}
                    onChange={(e) => setRewardCoins(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Дедлайн
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {submitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>{editingQuest ? "Сохранить" : "Создать квест"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
