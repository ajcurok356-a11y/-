export type UiLang = "ru" | "en";

export type NavTab =
  | "overview"
  | "arena"
  | "decks"
  | "quests"
  | "leaderboard"
  | "download"
  | "profile";

export const UNIVERSITIES = [
  "АУЦА (AUCA)",
  "КТУ «Манас»",
  "КРСУ",
  "КНУ им. Ж. Баласагына",
  "ОшГУ",
  "КГТУ им. И. Раззакова",
  "КГМА",
  "Ala-Too International University",
];

export const AVATAR_OPTIONS = [
  "🦅",
  "🏔️",
  "🐆",
  "🎓",
  "🌷",
  "🚀",
  "⚡",
  "🦊",
  "🐉",
  "🎯",
];

export const DECK_ICONS = [
  "🎓",
  "☕",
  "💻",
  "🏔️",
  "📚",
  "🦅",
  "✈️",
  "🎭",
  "🔬",
  "💬",
];

export const KYRGYZ_SPECIAL_CHARS = ["Ө", "ө", "Ү", "ү", "Ң", "ң"];

export function getStudentLevelInfo(xp: number, uiLang: UiLang = "ru") {
  const level = Math.max(1, Math.floor(xp / 250) + 1);
  const currentLevelStart = (level - 1) * 250;
  const nextLevelXp = level * 250;
  const progressInLevel = xp - currentLevelStart;
  const progressPercent = Math.min(
    100,
    Math.round((progressInLevel / 250) * 100)
  );

  const titlesRu = [
    "Первокурсник • Жаңы кадам",
    "Искатель Слов • Сөз Издегич",
    "Хранитель Речи • Тил Сакчысы",
    "Мастер Диалога • Чечен",
    "Амбассадор Ала-Тоо • Тил Чебери",
    "Легенда Кампуса • Акылман",
  ];
  const titlesEn = [
    "Freshman Explorer • Жаңы кадам",
    "Word Seeker • Сөз Издегич",
    "Speech Guardian • Тил Сакчысы",
    "Dialogue Master • Чечен",
    "Ala-Too Ambassador • Тил Чебери",
    "Campus Legend • Акылман",
  ];

  const idx = Math.min(titlesRu.length - 1, level - 1);
  return {
    level,
    title: uiLang === "ru" ? titlesRu[idx] : titlesEn[idx],
    progressInLevel,
    neededForNext: 250,
    nextLevelXp,
    progressPercent,
  };
}

export function getTrackBadge(track: string, uiLang: UiLang = "ru") {
  switch (track) {
    case "kyrgyz":
      return {
        label: uiLang === "ru" ? "🇰🇬 Кыргызча" : "🇰🇬 Kyrgyz",
        className:
          "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
      };
    case "english":
      return {
        label: "🇬🇧 English",
        className:
          "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200",
      };
    default:
      return {
        label:
          uiLang === "ru" ? "🇰🇬 ↔ 🇬🇧 Мост KY+EN" : "🇰🇬 ↔ 🇬🇧 KY+EN Bridge",
        className:
          "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
      };
  }
}

export function getAccentClasses(color: string) {
  switch (color) {
    case "crimson":
      return {
        gradient: "from-rose-600 to-amber-500",
        softBg: "bg-rose-50",
        border: "border-rose-200",
        text: "text-rose-700",
        badge: "bg-rose-100 text-rose-800",
      };
    case "emerald":
      return {
        gradient: "from-emerald-600 to-teal-500",
        softBg: "bg-emerald-50",
        border: "border-emerald-200",
        text: "text-emerald-700",
        badge: "bg-emerald-100 text-emerald-800",
      };
    case "amber":
      return {
        gradient: "from-amber-500 to-orange-500",
        softBg: "bg-amber-50",
        border: "border-amber-200",
        text: "text-amber-800",
        badge: "bg-amber-100 text-amber-800",
      };
    case "violet":
      return {
        gradient: "from-violet-600 to-fuchsia-600",
        softBg: "bg-violet-50",
        border: "border-violet-200",
        text: "text-violet-700",
        badge: "bg-violet-100 text-violet-800",
      };
    default:
      return {
        gradient: "from-indigo-600 to-blue-500",
        softBg: "bg-indigo-50",
        border: "border-indigo-200",
        text: "text-indigo-700",
        badge: "bg-indigo-100 text-indigo-800",
      };
  }
}

export function getGameModeLabel(mode: string, uiLang: UiLang = "ru") {
  const map: Record<string, { ru: string; en: string; icon: string }> = {
    blitz_sprint: {
      ru: "Блиц-Спринт «Акыл Таймаш»",
      en: "Blitz Sprint «Akyl Taimash»",
      icon: "⚡",
    },
    memory_matrix: {
      ru: "Матрица Памяти «Тумар»",
      en: "Memory Matrix «Tumar»",
      icon: "🧩",
    },
    sentence_forge: {
      ru: "Конструктор Фраз «Сөз Кура»",
      en: "Phrase Forge «Soz Kura»",
      icon: "🏗️",
    },
    quiz_battle: {
      ru: "Босс-Дуэль «Ала-Тоо Квест»",
      en: "Boss Duel «Ala-Too Quest»",
      icon: "🏹",
    },
    any: {
      ru: "Любой игровой режим",
      en: "Any Game Mode",
      icon: "🎮",
    },
  };

  const item = map[mode] ?? map.any;
  return `${item.icon} ${uiLang === "ru" ? item.ru : item.en}`;
}

export function getDirectionLabel(dir: string) {
  switch (dir) {
    case "ru_to_ky":
      return "Русский → Кыргызча";
    case "ru_to_en":
      return "Русский → English";
    case "ky_to_en":
      return "Кыргызча → English";
    case "en_to_ky":
      return "English → Кыргызча";
    default:
      return "Кыргызча ↔ English";
  }
}

export function speakPhrase(text: string, lang: "en" | "ky" | "ru") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang =
      lang === "en" ? "en-US" : lang === "ky" ? "ru-RU" : "ru-RU";
    utterance.rate = lang === "en" ? 0.95 : 0.9;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
  }
}

export function playGameTone(
  type: "correct" | "wrong" | "victory" | "click",
  muted = false
) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === "correct") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === "wrong") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(155, now + 0.18);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === "victory") {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.08, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.3);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  } catch {
    // Ignore audio context restriction
  }
}
