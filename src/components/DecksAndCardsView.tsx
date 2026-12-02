"use client";

import React, { useState, useMemo } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Star,
  Volume2,
  Gamepad2,
  Layers,
  RotateCw,
  ArrowLeft,
  Sparkles,
  Check,
  X,
  Loader2,
  BookOpen,
} from "lucide-react";
import type { Deck, Card } from "@/db/schema";
import {
  DECK_ICONS,
  KYRGYZ_SPECIAL_CHARS,
  getAccentClasses,
  getTrackBadge,
  speakPhrase,
  type UiLang,
} from "@/lib/ui-helpers";

interface DecksAndCardsViewProps {
  decks: Deck[];
  cards: Card[];
  onCreateDeck: (data: {
    title: string;
    description: string;
    languageTrack: string;
    level: string;
    category: string;
    coverIcon: string;
    accentColor: string;
  }) => Promise<Deck | null>;
  onUpdateDeck: (
    id: number,
    data: Partial<Deck>
  ) => Promise<void>;
  onDeleteDeck: (id: number) => Promise<void>;
  onCreateCard: (data: {
    deckId: number;
    kyrgyzText: string;
    kyrgyzTranslit: string;
    englishText: string;
    russianMeaning: string;
    exampleSentence: string;
    partOfSpeech: string;
    difficulty: number;
    isFavorite: boolean;
  }) => Promise<Card | null>;
  onUpdateCard: (id: number, data: Partial<Card>) => Promise<void>;
  onDeleteCard: (id: number) => Promise<void>;
  onPlayDeckInArena: (deckId: number) => void;
  uiLang: UiLang;
}

export function DecksAndCardsView({
  decks,
  cards,
  onCreateDeck,
  onUpdateDeck,
  onDeleteDeck,
  onCreateCard,
  onUpdateCard,
  onDeleteCard,
  onPlayDeckInArena,
  uiLang,
}: DecksAndCardsViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [trackFilter, setTrackFilter] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [activeDeckId, setActiveDeckId] = useState<number | null>(null);
  const [studyMode, setStudyMode] = useState<"list" | "flipper">("list");
  const [flipIndex, setFlipIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Deck Modal State
  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [editingDeck, setEditingDeck] = useState<Deck | null>(null);
  const [deckTitle, setDeckTitle] = useState("");
  const [deckDesc, setDeckDesc] = useState("");
  const [deckTrack, setDeckTrack] = useState("bridge");
  const [deckLevel, setDeckLevel] = useState("A1");
  const [deckCategory, setDeckCategory] = useState("campus");
  const [deckIcon, setDeckIcon] = useState("🎓");
  const [deckColor, setDeckColor] = useState("indigo");
  const [deckSubmitting, setDeckSubmitting] = useState(false);
  const [confirmDeleteDeckId, setConfirmDeleteDeckId] = useState<number | null>(
    null
  );

  // Card Modal State
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [cardDeckId, setCardDeckId] = useState<number>(decks[0]?.id ?? 1);
  const [kyrgyzText, setKyrgyzText] = useState("");
  const [kyrgyzTranslit, setKyrgyzTranslit] = useState("");
  const [englishText, setEnglishText] = useState("");
  const [russianMeaning, setRussianMeaning] = useState("");
  const [exampleSentence, setExampleSentence] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState("phrase");
  const [difficulty, setDifficulty] = useState(1);
  const [isFavorite, setIsFavorite] = useState(false);
  const [cardSubmitting, setCardSubmitting] = useState(false);

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) ?? null,
    [decks, activeDeckId]
  );

  const filteredDecks = useMemo(() => {
    return decks.filter((d) => {
      if (trackFilter !== "all" && d.languageTrack !== trackFilter) {
        return false;
      }
      if (favoritesOnly) {
        const hasFav = cards.some((c) => c.deckId === d.id && c.isFavorite);
        if (!hasFav) return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const inDeck =
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q);
      const inCards = cards.some(
        (c) =>
          c.deckId === d.id &&
          (c.kyrgyzText.toLowerCase().includes(q) ||
            c.englishText.toLowerCase().includes(q) ||
            c.russianMeaning.toLowerCase().includes(q))
      );
      return inDeck || inCards;
    });
  }, [cards, decks, favoritesOnly, searchQuery, trackFilter]);

  const activeDeckCards = useMemo(() => {
    if (!activeDeckId) return [];
    return cards.filter((c) => {
      if (c.deckId !== activeDeckId) return false;
      if (favoritesOnly && !c.isFavorite) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.kyrgyzText.toLowerCase().includes(q) ||
        c.englishText.toLowerCase().includes(q) ||
        c.russianMeaning.toLowerCase().includes(q)
      );
    });
  }, [activeDeckId, cards, favoritesOnly, searchQuery]);

  function openNewDeckModal() {
    setEditingDeck(null);
    setDeckTitle("");
    setDeckDesc("");
    setDeckTrack("bridge");
    setDeckLevel("A1");
    setDeckCategory("campus");
    setDeckIcon("🎓");
    setDeckColor("indigo");
    setDeckModalOpen(true);
  }

  function openEditDeckModal(deck: Deck) {
    setEditingDeck(deck);
    setDeckTitle(deck.title);
    setDeckDesc(deck.description);
    setDeckTrack(deck.languageTrack);
    setDeckLevel(deck.level);
    setDeckCategory(deck.category);
    setDeckIcon(deck.coverIcon);
    setDeckColor(deck.accentColor);
    setDeckModalOpen(true);
  }

  async function handleDeckSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!deckTitle.trim()) return;
    setDeckSubmitting(true);
    try {
      if (editingDeck) {
        await onUpdateDeck(editingDeck.id, {
          title: deckTitle,
          description: deckDesc,
          languageTrack: deckTrack,
          level: deckLevel,
          category: deckCategory,
          coverIcon: deckIcon,
          accentColor: deckColor,
        });
      } else {
        const created = await onCreateDeck({
          title: deckTitle,
          description: deckDesc,
          languageTrack: deckTrack,
          level: deckLevel,
          category: deckCategory,
          coverIcon: deckIcon,
          accentColor: deckColor,
        });
        if (created) {
          setActiveDeckId(created.id);
        }
      }
      setDeckModalOpen(false);
    } finally {
      setDeckSubmitting(false);
    }
  }

  function openNewCardModal(targetDeckId?: number) {
    setEditingCard(null);
    setCardDeckId(targetDeckId ?? activeDeckId ?? decks[0]?.id ?? 1);
    setKyrgyzText("");
    setKyrgyzTranslit("");
    setEnglishText("");
    setRussianMeaning("");
    setExampleSentence("");
    setPartOfSpeech("phrase");
    setDifficulty(1);
    setIsFavorite(false);
    setCardModalOpen(true);
  }

  function openEditCardModal(card: Card) {
    setEditingCard(card);
    setCardDeckId(card.deckId);
    setKyrgyzText(card.kyrgyzText);
    setKyrgyzTranslit(card.kyrgyzTranslit);
    setEnglishText(card.englishText);
    setRussianMeaning(card.russianMeaning);
    setExampleSentence(card.exampleSentence);
    setPartOfSpeech(card.partOfSpeech);
    setDifficulty(card.difficulty);
    setIsFavorite(card.isFavorite);
    setCardModalOpen(true);
  }

  async function handleCardSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!kyrgyzText.trim() || !englishText.trim() || !russianMeaning.trim()) {
      return;
    }
    setCardSubmitting(true);
    try {
      if (editingCard) {
        await onUpdateCard(editingCard.id, {
          deckId: cardDeckId,
          kyrgyzText,
          kyrgyzTranslit,
          englishText,
          russianMeaning,
          exampleSentence,
          partOfSpeech,
          difficulty,
          isFavorite,
        });
      } else {
        await onCreateCard({
          deckId: cardDeckId,
          kyrgyzText,
          kyrgyzTranslit,
          englishText,
          russianMeaning,
          exampleSentence,
          partOfSpeech,
          difficulty,
          isFavorite,
        });
      }
      setCardModalOpen(false);
    } finally {
      setCardSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            {activeDeck ? (
              <button
                type="button"
                onClick={() => {
                  setActiveDeckId(null);
                  setStudyMode("list");
                }}
                className="mb-2 inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Назад ко всем модулям</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700 ring-1 ring-indigo-200">
                <Layers className="h-3.5 w-3.5" />
                <span>База знаний • Кыргызча + English + Русский</span>
              </div>
            )}

            <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
              {activeDeck
                ? `${activeDeck.coverIcon} ${activeDeck.title}`
                : uiLang === "ru"
                ? "Учебные модули и 3D-карточки"
                : "Study Modules & Trilingual Flashcards"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {activeDeck
                ? activeDeck.description
                : "Создавайте собственные модули, добавляйте слова с буквами Ө/Ү/Ң, тренируйтесь в 3D-флиппере и запускайте игры!"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeDeck && (
              <>
                <button
                  type="button"
                  onClick={() => onPlayDeckInArena(activeDeck.id)}
                  className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-rose-800 bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-rose-500"
                >
                  <Gamepad2 className="h-4 w-4" />
                  <span>Играть по модулю</span>
                </button>
                <button
                  type="button"
                  onClick={() => openNewCardModal(activeDeck.id)}
                  className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  <span>Добавить карточку</span>
                </button>
              </>
            )}

            {!activeDeck && (
              <>
                {decks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openNewCardModal(decks[0].id)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-800 transition hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4 text-indigo-600" />
                    <span>Новая карточка</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={openNewDeckModal}
                  className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  <span>Создать модуль</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск на кыргызском, английском или русском..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!activeDeck &&
              [
                { id: "all", label: "Все" },
                { id: "kyrgyz", label: "🇰🇬 Кыргызча" },
                { id: "english", label: "🇬🇧 English" },
                { id: "bridge", label: "🇰🇬 ↔ 🇬🇧 Мост" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTrackFilter(t.id)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                    trackFilter === t.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t.label}
                </button>
              ))}

            <button
              type="button"
              onClick={() => setFavoritesOnly((f) => !f)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                favoritesOnly
                  ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  favoritesOnly ? "fill-amber-500 text-amber-500" : ""
                }`}
              />
              <span>Избранное</span>
            </button>

            {activeDeck && activeDeckCards.length > 0 && (
              <div className="flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setStudyMode("list")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    studyMode === "list"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  📋 Список ({activeDeckCards.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudyMode("flipper");
                    setFlipIndex(0);
                    setIsFlipped(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    studyMode === "flipper"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  🃏 3D-Трейнер
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* VIEW A: DECKS GRID */}
      {!activeDeck && (
        <>
          {filteredDecks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                📚
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                Модули не найдены
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Попробуйте сбросить фильтры поиска или создайте свой собственный учебный модуль!
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setTrackFilter("all");
                    setFavoritesOnly(false);
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Сбросить фильтры
                </button>
                <button
                  type="button"
                  onClick={openNewDeckModal}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  + Создать модуль
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredDecks.map((deck) => {
                const deckCards = cards.filter((c) => c.deckId === deck.id);
                const avgMastery =
                  deckCards.length > 0
                    ? Math.round(
                        deckCards.reduce((acc, c) => acc + c.masteryScore, 0) /
                          deckCards.length
                      )
                    : 0;
                const accent = getAccentClasses(deck.accentColor);
                const trackBadge = getTrackBadge(deck.languageTrack, uiLang);

                return (
                  <div
                    key={deck.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${accent.gradient} text-2xl text-white shadow-sm`}
                          >
                            {deck.coverIcon}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${trackBadge.className}`}
                              >
                                {trackBadge.label}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-700">
                                {deck.level}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditDeckModal(deck)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            title="Редактировать модуль"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {confirmDeleteDeckId === deck.id ? (
                            <div className="flex items-center gap-1 rounded-lg bg-rose-50 px-1.5 py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteDeck(deck.id);
                                  setConfirmDeleteDeckId(null);
                                }}
                                className="text-rose-700 hover:text-rose-900"
                                title="Подтвердить удаление"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDeckId(null)}
                                className="text-slate-500 hover:text-slate-800"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDeckId(deck.id)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Удалить модуль"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                        {deck.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {deck.description}
                      </p>

                      {/* Mastery Bar */}
                      <div className="mt-5">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-500">
                            Карточек: {deckCards.length}
                          </span>
                          <span className={accent.text}>
                            Мастерство: {avgMastery}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${accent.gradient} transition-all duration-500`}
                            style={{ width: `${avgMastery}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-slate-50/70 p-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDeckId(deck.id);
                          setStudyMode("list");
                        }}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-extrabold text-slate-800 transition hover:border-indigo-300 hover:text-indigo-700"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Карточки ({deckCards.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onPlayDeckInArena(deck.id)}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-extrabold text-white transition hover:bg-indigo-600"
                      >
                        <Gamepad2 className="h-3.5 w-3.5" />
                        <span>В игру!</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* VIEW B: INSIDE SELECTED DECK */}
      {activeDeck && (
        <>
          {activeDeckCards.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl">
                ✨
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                В этом модуле пока нет карточек
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                Добавьте первую фразу на кыргызском, английском и русском языках, чтобы учить её в 3D-трейнере и в игровых режимах!
              </p>
              <button
                type="button"
                onClick={() => openNewCardModal(activeDeck.id)}
                className="mt-5 inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-3 text-xs font-extrabold text-white hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                <span>Добавить первую карточку</span>
              </button>
            </div>
          ) : studyMode === "flipper" ? (
            /* 3D FLASHCARD FLIPPER */
            (() => {
              const current =
                activeDeckCards[flipIndex % activeDeckCards.length];
              return (
                <div className="mx-auto max-w-2xl space-y-5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>
                      Карточка {(flipIndex % activeDeckCards.length) + 1} из{" "}
                      {activeDeckCards.length}
                    </span>
                    <span>Мастерство: {current.masteryScore}%</span>
                  </div>

                  <div
                    onClick={() => setIsFlipped((f) => !f)}
                    className="perspective-1000 cursor-pointer"
                  >
                    <div
                      className={`preserve-3d relative min-h-[300px] w-full transition-transform duration-500 ${
                        isFlipped ? "rotate-y-180" : ""
                      }`}
                    >
                      {/* Front Side: Kyrgyz */}
                      <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-2 border-rose-200 bg-gradient-to-br from-white via-rose-50/40 to-amber-50/40 p-8 text-center shadow-lg">
                        <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-extrabold text-rose-800">
                          🇰🇬 Кыргызча (нажмите, чтобы перевернуть)
                        </span>
                        <div className="mt-5 text-3xl font-black text-slate-900">
                          {current.kyrgyzText}
                        </div>
                        {current.kyrgyzTranslit && (
                          <div className="mt-2 text-sm font-medium text-slate-500">
                            [{current.kyrgyzTranslit}]
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakPhrase(current.kyrgyzText, "ky");
                          }}
                          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-rose-700 shadow-xs ring-1 ring-rose-200 hover:bg-rose-50"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>Озвучить</span>
                        </button>
                      </div>

                      {/* Back Side: English + Russian + Example */}
                      <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-2 border-indigo-200 bg-gradient-to-br from-white via-indigo-50/40 to-emerald-50/40 p-8 text-center shadow-lg">
                        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-extrabold text-indigo-800">
                          🇬🇧 English & 🇷🇺 Значение
                        </span>
                        <div className="mt-4 text-2xl font-black text-indigo-950 sm:text-3xl">
                          {current.englishText}
                        </div>
                        <div className="mt-2 text-base font-bold text-slate-700">
                          {current.russianMeaning}
                        </div>
                        {current.exampleSentence && (
                          <p className="mt-4 max-w-lg rounded-xl bg-white/80 px-4 py-2.5 text-xs italic text-slate-600 ring-1 ring-slate-200/70">
                            {current.exampleSentence}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakPhrase(current.englishText, "en");
                          }}
                          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 shadow-xs ring-1 ring-indigo-200 hover:bg-indigo-50"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>Speak English</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFlipped(false);
                        setFlipIndex((i) => i + 1);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCw className="h-4 w-4" />
                      <span>Повторить позже</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onUpdateCard(current.id, {
                          masteryScore: Math.min(100, current.masteryScore + 15),
                          timesPracticed: current.timesPracticed + 1,
                        });
                        setIsFlipped(false);
                        setFlipIndex((i) => i + 1);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white hover:bg-emerald-500"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Знаю отлично! (+15% мастерства)</span>
                    </button>
                  </div>
                </div>
              );
            })()
          ) : (
            /* CARDS LIST CRUD */
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {activeDeckCards.map((card) => (
                <div
                  key={card.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-extrabold text-rose-700">
                            🇰🇬 {card.kyrgyzText}
                          </span>
                          {card.kyrgyzTranslit && (
                            <span className="text-xs text-slate-400">
                              [{card.kyrgyzTranslit}]
                            </span>
                          )}
                        </div>
                        <div className="text-base font-extrabold text-indigo-700">
                          🇬🇧 {card.englishText}
                        </div>
                        <div className="text-sm font-medium text-slate-700">
                          🇷🇺 {card.russianMeaning}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCard(card.id, {
                              isFavorite: !card.isFavorite,
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-500"
                          title="В избранное"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              card.isFavorite
                                ? "fill-amber-400 text-amber-400"
                                : ""
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => speakPhrase(card.englishText, "en")}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                          title="Прослушать English"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCardModal(card)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title="Редактировать карточку"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCard(card.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Удалить карточку"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {card.exampleSentence && (
                      <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs italic text-slate-600">
                        {card.exampleSentence}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                      {card.partOfSpeech} • Сложность {card.difficulty}/3
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-700">
                        Освоено: {card.masteryScore}%
                      </span>
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${card.masteryScore}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* MODAL: CREATE / EDIT DECK */}
      {deckModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingDeck ? "Редактировать модуль" : "Новый учебный модуль"}
              </h3>
              <button
                type="button"
                onClick={() => setDeckModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleDeckSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Название модуля
                </label>
                <input
                  type="text"
                  required
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                  placeholder="Например: Сленг кампуса и презентации"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Описание
                </label>
                <textarea
                  rows={2}
                  value={deckDesc}
                  onChange={(e) => setDeckDesc(e.target.value)}
                  placeholder="О чём этот модуль и для каких ситуаций..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Языковой трек
                  </label>
                  <select
                    value={deckTrack}
                    onChange={(e) => setDeckTrack(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="bridge">🇰🇬 ↔ 🇬🇧 Мост KY + EN</option>
                    <option value="kyrgyz">🇰🇬 Кыргызча</option>
                    <option value="english">🇬🇧 English</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Уровень CEFR
                  </label>
                  <select
                    value={deckLevel}
                    onChange={(e) => setDeckLevel(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="A1">A1 (Базовый)</option>
                    <option value="A2">A2 (Предсредний)</option>
                    <option value="B1">B1 (Средний)</option>
                    <option value="B2">B2 (Продвинутый)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                  Иконка и цвет обложки
                </label>
                <div className="flex flex-wrap gap-2">
                  {DECK_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setDeckIcon(ic)}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border text-lg ${
                        deckIcon === ic
                          ? "border-indigo-600 bg-indigo-50"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
                <div className="mt-2.5 flex gap-2">
                  {[
                    { id: "indigo", cls: "bg-indigo-600" },
                    { id: "crimson", cls: "bg-rose-600" },
                    { id: "emerald", cls: "bg-emerald-600" },
                    { id: "amber", cls: "bg-amber-500" },
                    { id: "violet", cls: "bg-violet-600" },
                  ].map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setDeckColor(col.id)}
                      className={`h-7 w-7 rounded-full ${col.cls} ${
                        deckColor === col.id
                          ? "ring-2 ring-slate-900 ring-offset-2"
                          : "opacity-70"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeckModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={deckSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {deckSubmitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>{editingDeck ? "Сохранить" : "Создать модуль"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT TRILINGUAL CARD */}
      {cardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingCard
                  ? "Редактировать карточку"
                  : "Новая трёхъязычная карточка"}
              </h3>
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCardSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Учебный модуль
                </label>
                <select
                  value={cardDeckId}
                  onChange={(e) => setCardDeckId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {decks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.coverIcon} {d.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kyrgyz input + special letters helper */}
              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase text-rose-700">
                    🇰🇬 Фраза на кыргызском (Кыргызча) *
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-400 mr-1">
                      Спецбуквы:
                    </span>
                    {KYRGYZ_SPECIAL_CHARS.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setKyrgyzText((prev) => prev + ch)}
                        className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-extrabold text-rose-800 hover:bg-rose-100"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  required
                  value={kyrgyzText}
                  onChange={(e) => setKyrgyzText(e.target.value)}
                  placeholder="Например: Билим — түгөнбөс кенч"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-indigo-700">
                    🇬🇧 Перевод на English *
                  </label>
                  <input
                    type="text"
                    required
                    value={englishText}
                    onChange={(e) => setEnglishText(e.target.value)}
                    placeholder="Knowledge is an endless treasure"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    🇷🇺 Значение на русском *
                  </label>
                  <input
                    type="text"
                    required
                    value={russianMeaning}
                    onChange={(e) => setRussianMeaning(e.target.value)}
                    placeholder="Знание — неиссякаемое сокровище"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Транслитерация
                  </label>
                  <input
                    type="text"
                    value={kyrgyzTranslit}
                    onChange={(e) => setKyrgyzTranslit(e.target.value)}
                    placeholder="bilim — tügönbös kench"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Тип речи
                  </label>
                  <select
                    value={partOfSpeech}
                    onChange={(e) => setPartOfSpeech(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="phrase">Фраза</option>
                    <option value="noun">Существительное</option>
                    <option value="verb">Глагол</option>
                    <option value="idiom">Пословица / Идиома</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                    Сложность
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value={1}>1 — Легко</option>
                    <option value={2}>2 — Средне</option>
                    <option value={3}>3 — Продвинуто</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                  Контекстный пример (по желанию)
                </label>
                <input
                  type="text"
                  value={exampleSentence}
                  onChange={(e) => setExampleSentence(e.target.value)}
                  placeholder="Пример предложения на кыргызском и английском..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={isFavorite}
                  onChange={(e) => setIsFavorite(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Добавить в Избранное ⭐</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCardModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={cardSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {cardSubmitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {editingCard ? "Сохранить изменения" : "Добавить карточку"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
