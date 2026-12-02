"use client";

import React, { useState } from "react";
import {
  LogIn,
  UserPlus,
  Sparkles,
  GraduationCap,
  Flame,
  X,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { DemoAccountOption } from "@/lib/bootstrap-data";
import {
  UNIVERSITIES,
  AVATAR_OPTIONS,
  type UiLang,
} from "@/lib/ui-helpers";

interface AuthPortalProps {
  demoAccounts: DemoAccountOption[];
  onAuthenticated: () => Promise<void>;
  isModal?: boolean;
  onCloseModal?: () => void;
  uiLang: UiLang;
}

export function AuthPortal({
  demoAccounts,
  onAuthenticated,
  isModal = false,
  onCloseModal,
  uiLang,
}: AuthPortalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [university, setUniversity] = useState(UNIVERSITIES[0]);
  const [avatarEmoji, setAvatarEmoji] = useState("🦅");
  const [preferredTrack, setPreferredTrack] = useState("both");
  const [loading, setLoading] = useState(false);
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              university,
              avatarEmoji,
              preferredTrack,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка авторизации");
        setLoading(false);
        return;
      }

      await onAuthenticated();
      if (onCloseModal) onCloseModal();
    } catch {
      setError("Сетевая ошибка. Попробуйте ещё раз.");
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickDemoLogin(demoEmail: string) {
    setError(null);
    setSwitchingEmail(demoEmail);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось войти в демо-аккаунт");
        setSwitchingEmail(null);
        return;
      }
      await onAuthenticated();
      if (onCloseModal) onCloseModal();
    } catch {
      setError("Ошибка соединения с сервером");
    } finally {
      setSwitchingEmail(null);
    }
  }

  const cardContent = (
    <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl">
      {isModal && onCloseModal && (
        <button
          onClick={onCloseModal}
          className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
          aria-label="Закрыть"
        >
          <X className="h-5 w-5" />
        </button>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand & Demo Student Picker */}
        <div className="relative flex flex-col justify-between bg-gradient-to-br from-slate-900 via-indigo-950 to-rose-950 p-6 text-white sm:p-8 lg:col-span-5">
          <div>
            <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white/10 px-3.5 py-2 backdrop-blur-sm">
              <span className="text-2xl">🦅</span>
              <div>
                <div className="text-base font-extrabold tracking-tight">
                  ТилОюн • TilOyun
                </div>
                <div className="text-[11px] text-indigo-200">
                  Кыргызча & English Quest Hub
                </div>
              </div>
            </div>

            <h2 className="mt-6 text-2xl font-extrabold leading-tight sm:text-3xl">
              {uiLang === "ru"
                ? "Учи кыргызский и английский в форме живой игры!"
                : "Master Kyrgyz & English Through Interactive Games!"}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-indigo-100/90">
              {uiLang === "ru"
                ? "Соревнуйся с друзьями из ВУЗов Кыргызстана, побеждай боссов сессии, собирай фразы и копи монеты Алтын."
                : "Compete with university peers, battle exam bosses, build trilingual phrases, and earn Altyn coins."}
            </p>
          </div>

          {demoAccounts.length > 0 && <div className="mt-6">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {uiLang === "ru"
                  ? "Быстрый вход демо-студента (1 клик)"
                  : "1-Click Demo Student Login"}
              </span>
            </div>
            <div className="space-y-2">
              {demoAccounts.slice(0, 4).map((acc) => {
                const isBusy = switchingEmail === acc.email;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={Boolean(switchingEmail) || loading}
                    onClick={() => handleQuickDemoLogin(acc.email)}
                    className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-left transition hover:border-amber-300/60 hover:bg-white/20 disabled:opacity-60"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-lg">
                        {acc.avatarEmoji}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-white">
                          {acc.name}
                        </div>
                        <div className="truncate text-xs text-indigo-200">
                          {acc.university}
                        </div>
                      </div>
                    </div>
                    <div className="ml-2 flex shrink-0 items-center gap-2 text-xs">
                      <span className="rounded-md bg-amber-400/20 px-2 py-0.5 font-bold text-amber-200">
                        {acc.xp} XP
                      </span>
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                      ) : (
                        <Flame className="h-4 w-4 text-orange-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>}
        </div>

        {/* Right Form */}
        <div className="p-6 sm:p-8 lg:col-span-7">
          <div className="mb-6 flex rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                mode === "login"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LogIn className="h-4 w-4" />
              <span>{uiLang === "ru" ? "Вход" : "Sign In"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setEmail("");
                setPassword("");
                setError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                mode === "register"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserPlus className="h-4 w-4" />
              <span>
                {uiLang === "ru" ? "Регистрация студента" : "Student Sign Up"}
              </span>
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    {uiLang === "ru" ? "Имя и фамилия" : "Full Name"}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Например: Эрмек Кадыров"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      <GraduationCap className="mr-1 inline h-3.5 w-3.5" />
                      {uiLang === "ru" ? "Университет / ВУЗ" : "University"}
                    </label>
                    <select
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {UNIVERSITIES.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                      {uiLang === "ru" ? "Фокус обучения" : "Learning Track"}
                    </label>
                    <select
                      value={preferredTrack}
                      onChange={(e) => setPreferredTrack(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="both">🇰🇬 + 🇬🇧 Кыргызча & English</option>
                      <option value="kyrgyz">🇰🇬 Упор на Кыргызча</option>
                      <option value="english">🇬🇧 Упор на English</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    {uiLang === "ru" ? "Выберите талисман" : "Choose Mascot"}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {AVATAR_OPTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setAvatarEmoji(emoji)}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                          avatarEmoji === emoji
                            ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/30"
                            : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@auca.kg"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                {uiLang === "ru" ? "Пароль" : "Password"}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading || Boolean(switchingEmail)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-indigo-500 active:translate-y-0.5 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "login" ? (
                <LogIn className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              <span>
                {mode === "login"
                  ? uiLang === "ru"
                    ? "Войти в академию ТилОюн"
                    : "Sign In to TilOyun"
                  : uiLang === "ru"
                  ? "Создать аккаунт (+100 Алтын бонус)"
                  : "Create Student Account (+100 Altyn)"}
              </span>
            </button>
          </form>

          <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-800">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              {uiLang === "ru"
                ? "Все достижения, созданные модули, карточки и результаты игр надёжно сохраняются в PostgreSQL."
                : "All XP, custom decks, trilingual cards, and game scores are persisted in PostgreSQL."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm overflow-y-auto">
        {cardContent}
      </div>
    );
  }

  return (
    <div className="kyrgyz-pattern-bg flex min-h-screen items-center justify-center p-4 sm:p-8">
      {cardContent}
    </div>
  );
}
