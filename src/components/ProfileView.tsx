"use client";

import React, { useState } from "react";
import {
  User,
  GraduationCap,
  Save,
  LogOut,
  Users,
  Loader2,
  Sparkles,
} from "lucide-react";
import type { SafeUser } from "@/lib/auth";
import {
  AVATAR_OPTIONS,
  UNIVERSITIES,
  getStudentLevelInfo,
  type UiLang,
} from "@/lib/ui-helpers";

interface ProfileViewProps {
  user: SafeUser;
  isAutoDemo: boolean;
  onUpdateProfile: (updates: {
    name: string;
    university: string;
    avatarEmoji: string;
    dailyGoalXp: number;
    preferredTrack: string;
  }) => Promise<void>;
  onOpenAuthModal: () => void;
  onLogout: () => Promise<void>;
  uiLang: UiLang;
}

export function ProfileView({
  user,
  isAutoDemo,
  onUpdateProfile,
  onOpenAuthModal,
  onLogout,
  uiLang,
}: ProfileViewProps) {
  const [name, setName] = useState(user.name);
  const [university, setUniversity] = useState(user.university);
  const [avatarEmoji, setAvatarEmoji] = useState(user.avatarEmoji);
  const [dailyGoalXp, setDailyGoalXp] = useState(user.dailyGoalXp);
  const [preferredTrack, setPreferredTrack] = useState(user.preferredTrack);
  const [saving, setSaving] = useState(false);

  const levelInfo = getStudentLevelInfo(user.xp, uiLang);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({
        name,
        university,
        avatarEmoji,
        dailyGoalXp,
        preferredTrack,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-4xl ring-2 ring-indigo-100">
              {avatarEmoji}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900">
                  {user.name}
                </h2>
                {isAutoDemo && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                    Демо-режим
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {user.email} • {user.university}
              </p>
              <p className="mt-1 text-xs font-bold text-indigo-700">
                <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                Уровень {levelInfo.level}: {levelInfo.title} ({user.xp} XP)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Users className="h-4 w-4 text-indigo-600" />
              <span>Сменить аккаунт / Регистрация</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" />
              <span>Выйти</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-7 space-y-5 border-t border-slate-100 pt-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                <User className="mr-1 inline h-3.5 w-3.5" />
                Имя студента
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                <GraduationCap className="mr-1 inline h-3.5 w-3.5" />
                Университет (ВУЗ)
              </label>
              <select
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              >
                {UNIVERSITIES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                Приоритетный языковой трек
              </label>
              <select
                value={preferredTrack}
                onChange={(e) => setPreferredTrack(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="both">🇰🇬 + 🇬🇧 Кыргызча & English (оба)</option>
                <option value="kyrgyz">🇰🇬 Кыргызча (акцент на разговорный)</option>
                <option value="english">🇬🇧 English (акцент на академический/IT)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                Дневная цель опыта: {dailyGoalXp} XP
              </label>
              <input
                type="range"
                min={50}
                max={300}
                step={10}
                value={dailyGoalXp}
                onChange={(e) => setDailyGoalXp(Number(e.target.value))}
                className="mt-2 w-full accent-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase text-slate-600">
              Аватар-талисман студента
            </label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_OPTIONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setAvatarEmoji(em)}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border text-xl transition ${
                    avatarEmoji === em
                      ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/30"
                      : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-6 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Сохранить профиль</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
