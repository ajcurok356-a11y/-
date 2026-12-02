"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Download,
  Smartphone,
  ShieldCheck,
  Copy,
  Check,
  Loader2,
  Server,
  Wifi,
  Package,
  Cpu,
  Fingerprint,
  Hammer,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import type { UiLang } from "@/lib/ui-helpers";

interface ApkFileInfo {
  exists: boolean;
  fileName: string;
  downloadUrl: string;
  sizeBytes: number;
  sha256: string;
  version: string;
  packageName: string;
  minSdk: number;
  targetSdk: number;
  signed: boolean;
  updatedAt: string | null;
}

interface ApkInfo extends ApkFileInfo {
  offline: ApkFileInfo;
}

const emptyFile = (fileName: string, packageName: string): ApkFileInfo => ({
  exists: false,
  fileName,
  downloadUrl: `/${fileName}`,
  sizeBytes: 0,
  sha256: "",
  version: "1.0.0",
  packageName,
  minSdk: 24,
  targetSdk: 34,
  signed: false,
  updatedAt: null,
});

interface DownloadApkViewProps {
  uiLang: UiLang;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}

export function DownloadApkView({ uiLang }: DownloadApkViewProps) {
  const [info, setInfo] = useState<ApkInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [isAndroidApp, setIsAndroidApp] = useState(false);
  const [androidVersion, setAndroidVersion] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    const bridge = (
      window as unknown as {
        TilOyunApp?: { platform?: () => string; version?: () => string };
      }
    ).TilOyunApp;
    if (bridge?.platform?.() === "android") {
      setIsAndroidApp(true);
      setAndroidVersion(bridge.version?.() ?? "");
    }

    let active = true;
    fetch("/api/apk-info", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: ApkInfo) => {
        if (active) setInfo(data);
      })
      .catch(() => {
        if (active) {
          setInfo({
            ...emptyFile("TilOyun.apk", "kg.tiloyun.app"),
            offline: emptyFile("TilOyun-Offline.apk", "kg.tiloyun.offline"),
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const copyText = useCallback(async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard may be unavailable in a WebView without a secure context
    }
  }, []);

  const specs = [
    {
      icon: <Package className="h-4 w-4" />,
      label: "Пакет",
      value: info?.packageName ?? "kg.tiloyun.app",
    },
    {
      icon: <Cpu className="h-4 w-4" />,
      label: "Android",
      value: `minSdk ${info?.minSdk ?? 24} (7.0) → ${info?.targetSdk ?? 34}`,
    },
    {
      icon: <ShieldCheck className="h-4 w-4" />,
      label: "Подпись",
      value: "APK Signature v2 + v3 (+v1)",
    },
    {
      icon: <Wifi className="h-4 w-4" />,
      label: "Разрешения",
      value: "INTERNET, NETWORK_STATE",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-rose-950 p-6 text-white shadow-xl sm:p-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
          <div className="md:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300">
              <Smartphone className="h-3.5 w-3.5" />
              <span>Онлайн-клиент платформы • APK 1.0.0</span>
            </div>

            <h2 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">
              {uiLang === "ru"
                ? "ТилОюн теперь у вас в телефоне 📱"
                : "TilOyun is now available on Android 📱"}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100/90">
              {uiLang === "ru"
                ? "Нативный APK-клиент с веб-платформой внутри: авторизация, все 4 языковые игры, 3D-карточки, квесты и рейтинг ВУЗов. Данные по-прежнему хранятся в PostgreSQL на сервере."
                : "A native APK client wrapping the full platform: auth, all 4 language games, 3D flashcards, quests and the university leaderboard. Data still lives in PostgreSQL."}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="/TilOyun.apk"
                download="TilOyun.apk"
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-amber-400 px-6 py-3 text-sm font-black text-slate-950 shadow-md transition hover:bg-amber-300 active:translate-y-0.5"
              >
                <Download className="h-5 w-5" />
                <span>Скачать TilOyun.apk</span>
              </a>

              <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-indigo-100 backdrop-blur-xs">
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Проверяем файл...
                  </span>
                ) : info?.exists ? (
                  <span>✅ Готов • {formatBytes(info.sizeBytes)} • подписан</span>
                ) : (
                  <span>⚠️ Файл пока не собран</span>
                )}
              </div>
            </div>
          </div>

          {/* App icon */}
          <div className="flex justify-center md:col-span-4">
            <div className="relative">
              <div className="h-32 w-32 rounded-[28px] bg-cover bg-center shadow-2xl ring-4 ring-white/20 sm:h-40 sm:w-40"
                style={{ backgroundImage: "url('/app-icon-512.png')" }}
                aria-label="Иконка приложения ТилОюн"
                role="img"
              />
              <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1 text-[11px] font-black text-slate-900 shadow-lg">
                🦅 kg.tiloyun.app
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SEPARATE standalone offline APK */}
      <div className="rounded-3xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 via-white to-teal-50 p-6 shadow-lg">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
          <div className="md:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white">
              <span>🆕 ОТДЕЛЬНОЕ АВТОНОМНОЕ ПРИЛОЖЕНИЕ</span>
            </div>
            <h2 className="mt-3 text-2xl font-black tracking-tight text-slate-900">
              ТилОюн Оффлайн — без сервера и без интернета
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">
              Это <strong>другой APK</strong> со встроенной автономной версией платформы: 4 языковые
              игры, 3D-карточки, модули, квесты и рейтинг ВУЗов работают прямо на телефоне.
              Профиль и весь прогресс хранятся локально, ни один запрос в сеть не отправляется.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                "📴 Нет разрешения INTERNET",
                "💾 6 модулей · 24 карточки",
                "🎮 Все 4 игры внутри",
                "✏️ Полный CRUD оффлайн",
                "🔐 Данные только на устройстве",
              ].map((f) => (
                <span key={f} className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-emerald-900">
                  {f}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="/TilOyun-Offline.apk"
                download="TilOyun-Offline.apk"
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-900 bg-emerald-600 px-6 py-3 text-sm font-black text-white shadow-md transition hover:bg-emerald-500 active:translate-y-0.5"
              >
                <Download className="h-5 w-5" />
                <span>Скачать TilOyun-Offline.apk</span>
              </a>
              <span className="rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-900">
                {loading
                  ? "⏳ Проверяем файл..."
                  : info?.offline?.exists
                  ? `✅ ${formatBytes(info.offline.sizeBytes)} · подписан`
                  : "⚠️ Файл пока не собран"}
              </span>
            </div>

            <p className="mt-3 text-[11px] font-semibold text-slate-600">
              Пакет <code className="rounded bg-white px-1 font-mono">kg.tiloyun.offline</code> отличается от онлайн-клиента —
              оба приложения можно установить на один телефон одновременно. SHA-256:{" "}
              <code className="rounded bg-white px-1 font-mono">
                {info?.offline?.sha256 ? info.offline.sha256.slice(0, 20) + "…" : "—"}
              </code>
            </p>
          </div>

          <div className="md:col-span-4">
            <div className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm">
              <div
                className="mx-auto h-24 w-24 rounded-[24px] bg-cover bg-center shadow-lg ring-4 ring-emerald-100"
                style={{ backgroundImage: "url('/offline-icon-512.png')" }}
                role="img"
                aria-label="Иконка ТилОюн Оффлайн"
              />
              <div className="mt-4 space-y-2 text-xs">
                {[
                  ["Онлайн APK", "нужен сервер PostgreSQL"],
                  ["Оффлайн APK", "работает автономно"],
                  ["Разрешения", "нет ни одного"],
                  ["Размер UI", "встроен в APK"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 last:border-0">
                    <span className="font-bold text-slate-500">{k}</span>
                    <span className="font-extrabold text-slate-900">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isAndroidApp && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-900">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>
            Вы уже внутри нативного Android-приложения ТилОюн
            {androidVersion ? ` v${androidVersion}` : ""}. Все игры и прогресс синхронизированы!
          </span>
        </div>
      )}

      {/* File metadata / loading / empty states */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <Fingerprint className="h-5 w-5 text-indigo-600" />
          <span>Информация о файле и целостность</span>
        </h3>

        {loading ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : !info?.exists ? (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
            <div className="text-sm text-amber-900">
              <div className="font-extrabold">APK ещё не собран в этом окружении</div>
              <p className="mt-1 text-xs">
                Выполните <code className="rounded bg-white px-1.5 py-0.5 font-mono">bash android/build.sh</code> в корне проекта — подписанный файл появится по адресу <code className="font-mono">/TilOyun.apk</code>.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
                <div className="text-xs font-bold uppercase text-indigo-600">Размер файла</div>
                <div className="mt-1 text-xl font-black text-indigo-950">
                  {formatBytes(info.sizeBytes)}
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                <div className="text-xs font-bold uppercase text-emerald-700">Версия</div>
                <div className="mt-1 text-xl font-black text-emerald-950">
                  v{info.version} ({info.signed ? "подписан" : "без подписи"})
                </div>
              </div>
              <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                <div className="text-xs font-bold uppercase text-amber-700">Обновлён</div>
                <div className="mt-1 text-sm font-black text-amber-950">
                  {info.updatedAt
                    ? new Date(info.updatedAt).toLocaleString("ru-RU")
                    : "—"}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  SHA-256 контрольная сумма
                </span>
                <button
                  type="button"
                  onClick={() => copyText(info.sha256, "sha")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200 hover:text-indigo-700"
                >
                  {copiedKey === "sha" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedKey === "sha" ? "Скопировано" : "Копировать"}</span>
                </button>
              </div>
              <code className="mt-2 block break-all font-mono text-[11px] leading-relaxed text-slate-700">
                {info.sha256 || "—"}
              </code>
            </div>
          </>
        )}
      </div>

      {/* Technical specs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {specs.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
              <span className="text-indigo-600">{s.icon}</span>
              <span>{s.label}</span>
            </div>
            <div className="mt-2 break-words text-sm font-extrabold text-slate-900">
              {s.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Install instructions */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Hammer className="h-5 w-5 text-rose-600" />
            <span>Как установить за 4 шага</span>
          </h3>

          <div className="mt-4 space-y-3">
            {[
              {
                n: 1,
                title: "Скачайте TilOyun.apk",
                text: "Нажмите кнопку выше или откройте прямую ссылку /TilOyun.apk на телефоне.",
              },
              {
                n: 2,
                title: "Разрешите установку из неизвестных источников",
                text: "Android спросит разрешение для браузера или «Файлов» — это нормально для self-signed APK вне Google Play.",
              },
              {
                n: 3,
                title: "Откройте «ТилОюн — Кыргызча & English»",
                text: "Войти можно под демо-студентом в 1 клик, по email/паролю или зарегистрировать новый аккаунт.",
              },
              {
                n: 4,
                title: "Если сервер поменялся — нажмите ⚙",
                text: "Введите адрес развёрнутой веб-версии; настройка сохраняется в приложении и работает даже для http://192.168.x.x:3000 в сети ВУЗа.",
              },
            ].map((step) => (
              <div key={step.n} className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-black text-white">
                  {step.n}
                </span>
                <div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {step.title}
                  </div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {step.text}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Server URL card */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Server className="h-5 w-5 text-indigo-600" />
              <span>Адрес сервера для ⚙</span>
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Если адрес preview изменился после пересборки, скопируйте текущий адрес и вставьте его в диалоге «Адрес сервера» внутри APK. Приложение также само переберёт известные резервные адреса и запомнит рабочий.
            </p>

            <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5">
              <code className="block break-all font-mono text-xs font-bold text-indigo-900">
                {origin || "загрузка..."}
              </code>
            </div>

            <button
              type="button"
              onClick={() => copyText(origin, "origin")}
              className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-600"
            >
              {copiedKey === "origin" ? (
                <Check className="h-4 w-4 text-emerald-300" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>
                {copiedKey === "origin" ? "Адрес скопирован" : "Скопировать адрес"}
              </span>
            </button>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-extrabold text-slate-900">
              Что умеет нативный клиент
            </h3>
            <ul className="mt-3 space-y-2 text-xs font-semibold text-slate-700">
              {[
                "🔐 Сохраняет сессию входа (HTTP-only cookie)",
                "⟳ Обновление страницы и ⚙ смена сервера",
                "🏔️ Экран оффлайн-ошибки с повтором",
                "🔄 Автоперебор резервных адресов сервера",
                "🎮 Web Audio, Web Speech и все 4 игры",
                "⬅️ История WebView на кнопку «Назад»",
                "🧩 JS-мост window.TilOyunApp",
              ].map((feat) => (
                <li key={feat} className="rounded-xl bg-slate-50 px-3 py-2">
                  {feat}
                </li>
              ))}
            </ul>

            <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
              <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Исходники, инструкция пересборки и keystore лежат в папке{" "}
                <code className="rounded bg-slate-100 px-1 font-mono">android/</code> проекта.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
