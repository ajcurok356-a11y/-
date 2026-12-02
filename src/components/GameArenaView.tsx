"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Zap,
  Grid,
  Hammer,
  Swords,
  Volume2,
  VolumeX,
  ArrowLeft,
  Sparkles,
  Heart,
  Flame,
  Trophy,
  Lightbulb,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Shield,
  Coins,
  BookOpen,
} from "lucide-react";
import type { Deck, Card } from "@/db/schema";
import {
  getDirectionLabel,
  getGameModeLabel,
  playGameTone,
  speakPhrase,
  type UiLang,
} from "@/lib/ui-helpers";

export type GameModeId =
  | "blitz_sprint"
  | "memory_matrix"
  | "sentence_forge"
  | "quiz_battle";

export type LanguageDirection =
  | "ru_to_ky"
  | "ru_to_en"
  | "ky_to_en"
  | "en_to_ky";

export interface CompleteGamePayload {
  deckId: number | null;
  gameMode: GameModeId;
  languageDirection: LanguageDirection;
  score: number;
  xpEarned: number;
  coinsEarned: number;
  coinsSpent: number;
  accuracy: number;
  maxCombo: number;
  cardsReviewed: number;
  durationSeconds: number;
  practicedCardIds: number[];
}

interface GameArenaViewProps {
  decks: Deck[];
  cards: Card[];
  userCoins: number;
  initialDeckId?: number | null;
  initialGameMode?: GameModeId | null;
  onCompleteGame: (payload: CompleteGamePayload) => Promise<{
    bonusXp: number;
    bonusCoins: number;
    questCompletedTitles: string[];
  } | null>;
  onNavigateToDecks: () => void;
  uiLang: UiLang;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getPromptAndAnswer(card: Card, dir: LanguageDirection) {
  switch (dir) {
    case "ru_to_ky":
      return {
        prompt: card.russianMeaning,
        promptSub: `EN: ${card.englishText}`,
        promptLang: "ru" as const,
        promptBadge: "🇷🇺 Русский",
        answer: card.kyrgyzText,
        answerSub: card.kyrgyzTranslit ? `[${card.kyrgyzTranslit}]` : "",
        answerLang: "ky" as const,
        answerBadge: "🇰🇬 Кыргызча",
      };
    case "ru_to_en":
      return {
        prompt: card.russianMeaning,
        promptSub: `KY: ${card.kyrgyzText}`,
        promptLang: "ru" as const,
        promptBadge: "🇷🇺 Русский",
        answer: card.englishText,
        answerSub: "",
        answerLang: "en" as const,
        answerBadge: "🇬🇧 English",
      };
    case "ky_to_en":
      return {
        prompt: card.kyrgyzText,
        promptSub: card.kyrgyzTranslit ? `[${card.kyrgyzTranslit}]` : card.russianMeaning,
        promptLang: "ky" as const,
        promptBadge: "🇰🇬 Кыргызча",
        answer: card.englishText,
        answerSub: card.russianMeaning,
        answerLang: "en" as const,
        answerBadge: "🇬🇧 English",
      };
    case "en_to_ky":
    default:
      return {
        prompt: card.englishText,
        promptSub: card.russianMeaning,
        promptLang: "en" as const,
        promptBadge: "🇬🇧 English",
        answer: card.kyrgyzText,
        answerSub: card.kyrgyzTranslit ? `[${card.kyrgyzTranslit}]` : "",
        answerLang: "ky" as const,
        answerBadge: "🇰🇬 Кыргызча",
      };
  }
}

interface MemoryTile {
  uid: string;
  cardId: number;
  side: "prompt" | "answer";
  text: string;
  badge: string;
  matched: boolean;
}

interface GameSummaryState {
  gameMode: GameModeId;
  score: number;
  xpEarned: number;
  coinsEarned: number;
  bonusXp: number;
  bonusCoins: number;
  questCompletedTitles: string[];
  accuracy: number;
  maxCombo: number;
  durationSeconds: number;
  practicedCards: Card[];
  bossDefeated?: boolean;
}

export function GameArenaView({
  decks,
  cards,
  userCoins,
  initialDeckId = null,
  initialGameMode = null,
  onCompleteGame,
  onNavigateToDecks,
  uiLang,
}: GameArenaViewProps) {
  const [selectedDeckId, setSelectedDeckId] = useState<number | null>(
    initialDeckId
  );
  const [direction, setDirection] = useState<LanguageDirection>("ky_to_en");
  const [activeGame, setActiveGame] = useState<GameModeId | null>(
    initialGameMode
  );
  const [muted, setMuted] = useState(false);
  const [savingResult, setSavingResult] = useState(false);
  const [summary, setSummary] = useState<GameSummaryState | null>(null);

  // Shared game telemetry
  const startTimeRef = useRef<number>(Date.now());
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(1);
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const [coinsSpent, setCoinsSpent] = useState(0);
  const [shakeTrigger, setShakeTrigger] = useState(false);
  const [practicedIds, setPracticedIds] = useState<number[]>([]);

  // 1) Blitz Sprint state
  const [blitzSeconds, setBlitzSeconds] = useState(45);
  const [blitzRound, setBlitzRound] = useState(0);
  const [blitzQuestions, setBlitzQuestions] = useState<
    Array<{
      card: Card;
      shownAnswer: string;
      shownSub: string;
      isTrue: boolean;
    }>
  >([]);
  const [blitzFeedback, setBlitzFeedback] = useState<"right" | "wrong" | null>(
    null
  );

  // 2) Memory Matrix state
  const [memoryTiles, setMemoryTiles] = useState<MemoryTile[]>([]);
  const [selectedTileUids, setSelectedTileUids] = useState<string[]>([]);
  const [mismatchPair, setMismatchPair] = useState<string[]>([]);
  const [memoryElapsed, setMemoryElapsed] = useState(0);

  // 3) Sentence Forge state
  const [forgeQueue, setForgeQueue] = useState<Card[]>([]);
  const [forgeIndex, setForgeIndex] = useState(0);
  const [forgeBank, setForgeBank] = useState<Array<{ id: string; token: string }>>([]);
  const [forgePlaced, setForgePlaced] = useState<Array<{ id: string; token: string }>>([]);
  const [forgeSolved, setForgeSolved] = useState(false);

  // 4) Boss Battle Quiz state
  const [bossQueue, setBossQueue] = useState<
    Array<{
      card: Card;
      options: string[];
      correctAnswer: string;
    }>
  >([]);
  const [bossIndex, setBossIndex] = useState(0);
  const [bossHp, setBossHp] = useState(100);
  const [playerHearts, setPlayerHearts] = useState(3);
  const [hiddenOptions, setHiddenOptions] = useState<string[]>([]);
  const [bossPicked, setBossPicked] = useState<string | null>(null);
  const [battleLog, setBattleLog] = useState<string>(
    "Дракон Экзаменационной Сессии преградил путь! Отвечай точно, чтобы нанести урон!"
  );

  useEffect(() => {
    if (initialDeckId !== undefined && initialDeckId !== null) {
      setSelectedDeckId(initialDeckId);
    }
  }, [initialDeckId]);

  const poolCards = useMemo(() => {
    if (!selectedDeckId) return cards;
    const deckCards = cards.filter((c) => c.deckId === selectedDeckId);
    // If deck has very few cards, supplement from global pool so games stay fun
    if (deckCards.length >= 4) return deckCards;
    const extras = cards.filter((c) => c.deckId !== selectedDeckId);
    return [...deckCards, ...extras.slice(0, Math.max(0, 6 - deckCards.length))];
  }, [cards, selectedDeckId]);

  const triggerShake = () => {
    setShakeTrigger(true);
    setTimeout(() => setShakeTrigger(false), 380);
  };

  const finishGame = useCallback(
    async (
      mode: GameModeId,
      finalScore: number,
      finalCorrect: number,
      finalAttempts: number,
      finalMaxCombo: number,
      reviewedCardIds: number[],
      spent: number,
      bossWon?: boolean
    ) => {
      const durationSeconds = Math.max(
        6,
        Math.round((Date.now() - startTimeRef.current) / 1000)
      );
      const accuracy =
        finalAttempts > 0
          ? Math.min(100, Math.round((finalCorrect / finalAttempts) * 100))
          : 100;

      const baseXp =
        Math.round(finalScore / 10) +
        (bossWon ? 35 : 15) +
        Math.min(25, finalMaxCombo * 3);
      const xpEarned = Math.max(20, Math.min(220, baseXp));
      const coinsEarned = Math.max(
        8,
        Math.min(80, Math.round(xpEarned / 3) + (bossWon ? 12 : 0))
      );

      const uniqueIds = Array.from(new Set(reviewedCardIds));
      const practicedCards = cards.filter((c) => uniqueIds.includes(c.id));

      playGameTone("victory", muted);
      setSavingResult(true);

      const res = await onCompleteGame({
        deckId: selectedDeckId,
        gameMode: mode,
        languageDirection: direction,
        score: finalScore,
        xpEarned,
        coinsEarned,
        coinsSpent: spent,
        accuracy,
        maxCombo: finalMaxCombo,
        cardsReviewed: Math.max(1, uniqueIds.length),
        durationSeconds,
        practicedCardIds: uniqueIds,
      });

      setSavingResult(false);
      setSummary({
        gameMode: mode,
        score: finalScore,
        xpEarned,
        coinsEarned,
        bonusXp: res?.bonusXp ?? 0,
        bonusCoins: res?.bonusCoins ?? 0,
        questCompletedTitles: res?.questCompletedTitles ?? [],
        accuracy,
        maxCombo: finalMaxCombo,
        durationSeconds,
        practicedCards,
        bossDefeated: bossWon,
      });
    },
    [cards, direction, muted, onCompleteGame, selectedDeckId]
  );

  // Setup tokens for Phrase Forge round
  const setupForgeRound = useCallback(
    (card: Card, allCards: Card[], dir: LanguageDirection) => {
      const { answer } = getPromptAndAnswer(card, dir);
      const rawWords = answer
        .replace(/[!?.,]/g, "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      let targetTokens: string[];
      if (rawWords.length >= 2) {
        targetTokens = rawWords;
      } else {
        // Split single word into 2-char chunks
        const word = rawWords[0] || answer;
        targetTokens = [];
        for (let i = 0; i < word.length; i += 2) {
          targetTokens.push(word.slice(i, i + 2));
        }
      }

      // Add 2 decoy tokens from other cards
      const otherWords = shuffleArray(
        allCards
          .filter((c) => c.id !== card.id)
          .flatMap((c) =>
            getPromptAndAnswer(c, dir)
              .answer.replace(/[!?.,]/g, "")
              .split(/\s+/)
              .filter((w) => w.length > 1 && !targetTokens.includes(w))
          )
      ).slice(0, 2);

      const bankTokens = shuffleArray([...targetTokens, ...otherWords]).map(
        (token, idx) => ({
          id: `tok-${card.id}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          token,
        })
      );

      setForgePlaced([]);
      setForgeBank(bankTokens);
      setForgeSolved(false);
    },
    []
  );

  // Start any of the 4 games
  const startGame = useCallback(
    (mode: GameModeId) => {
      if (poolCards.length === 0) return;

      startTimeRef.current = Date.now();
      setSummary(null);
      setScore(0);
      setCombo(0);
      setMaxCombo(1);
      setCorrectCount(0);
      setAttemptCount(0);
      setCoinsSpent(0);
      setPracticedIds([]);
      setActiveGame(mode);

      if (mode === "blitz_sprint") {
        const rounds: Array<{
          card: Card;
          shownAnswer: string;
          shownSub: string;
          isTrue: boolean;
        }> = [];
        const base = shuffleArray(poolCards);
        for (let i = 0; i < 16; i++) {
          const card = base[i % base.length];
          const qa = getPromptAndAnswer(card, direction);
          const isTrue = Math.random() < 0.55 || poolCards.length < 2;
          if (isTrue) {
            rounds.push({
              card,
              shownAnswer: qa.answer,
              shownSub: qa.answerSub,
              isTrue: true,
            });
          } else {
            const distractors = poolCards.filter((c) => c.id !== card.id);
            const wrongCard =
              distractors[Math.floor(Math.random() * distractors.length)] ??
              card;
            const wrongQa = getPromptAndAnswer(wrongCard, direction);
            rounds.push({
              card,
              shownAnswer: wrongQa.answer,
              shownSub: wrongQa.answerSub,
              isTrue: wrongCard.id === card.id,
            });
          }
        }
        setBlitzQuestions(rounds);
        setBlitzRound(0);
        setBlitzSeconds(45);
        setBlitzFeedback(null);
      } else if (mode === "memory_matrix") {
        const chosen = shuffleArray(poolCards).slice(
          0,
          Math.min(6, poolCards.length)
        );
        const tiles: MemoryTile[] = [];
        chosen.forEach((c) => {
          const qa = getPromptAndAnswer(c, direction);
          tiles.push({
            uid: `p-${c.id}`,
            cardId: c.id,
            side: "prompt",
            text: qa.prompt,
            badge: qa.promptBadge.split(" ")[0],
            matched: false,
          });
          tiles.push({
            uid: `a-${c.id}`,
            cardId: c.id,
            side: "answer",
            text: qa.answer,
            badge: qa.answerBadge.split(" ")[0],
            matched: false,
          });
        });
        setMemoryTiles(shuffleArray(tiles));
        setSelectedTileUids([]);
        setMismatchPair([]);
        setMemoryElapsed(0);
      } else if (mode === "sentence_forge") {
        const queue = shuffleArray(poolCards).slice(
          0,
          Math.min(5, poolCards.length)
        );
        setForgeQueue(queue);
        setForgeIndex(0);
        if (queue[0]) {
          setupForgeRound(queue[0], poolCards, direction);
        }
      } else if (mode === "quiz_battle") {
        const queueCards = shuffleArray(poolCards).slice(
          0,
          Math.min(6, poolCards.length)
        );
        const questions = queueCards.map((card) => {
          const qa = getPromptAndAnswer(card, direction);
          const wrongAnswers = shuffleArray(
            poolCards
              .filter((c) => c.id !== card.id)
              .map((c) => getPromptAndAnswer(c, direction).answer)
              .filter((ans) => ans !== qa.answer)
          ).slice(0, 3);
          return {
            card,
            correctAnswer: qa.answer,
            options: shuffleArray([qa.answer, ...wrongAnswers]),
          };
        });
        setBossQueue(questions);
        setBossIndex(0);
        setBossHp(100);
        setPlayerHearts(3);
        setHiddenOptions([]);
        setBossPicked(null);
        setBattleLog(
          "🐉 Дракон Сессии рычит: «Проверим твой Кыргызча и English!»"
        );
      }
    },
    [direction, poolCards, setupForgeRound]
  );

  // Auto-launch if initialGameMode passed
  useEffect(() => {
    if (initialGameMode && poolCards.length > 0 && !activeGame) {
      startGame(initialGameMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialGameMode]);

  // Blitz timer effect
  useEffect(() => {
    if (activeGame !== "blitz_sprint" || summary) return;
    if (blitzSeconds <= 0) {
      finishGame(
        "blitz_sprint",
        score,
        correctCount,
        attemptCount,
        maxCombo,
        practicedIds,
        coinsSpent
      );
      return;
    }
    const timer = setInterval(() => {
      setBlitzSeconds((s) => s - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [
    activeGame,
    attemptCount,
    blitzSeconds,
    coinsSpent,
    correctCount,
    finishGame,
    maxCombo,
    practicedIds,
    score,
    summary,
  ]);

  // Memory elapsed timer
  useEffect(() => {
    if (activeGame !== "memory_matrix" || summary) return;
    const timer = setInterval(() => {
      setMemoryElapsed((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeGame, summary]);

  // Blitz answer handler
  const handleBlitzAnswer = useCallback(
    (choiceIsTrue: boolean) => {
      if (
        activeGame !== "blitz_sprint" ||
        summary ||
        blitzFeedback !== null ||
        !blitzQuestions[blitzRound]
      ) {
        return;
      }

      const current = blitzQuestions[blitzRound];
      const isRight = choiceIsTrue === current.isTrue;
      const nextAttempts = attemptCount + 1;
      const nextCorrect = isRight ? correctCount + 1 : correctCount;
      const nextCombo = isRight ? combo + 1 : 0;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const deltaScore = isRight ? 50 + nextCombo * 15 : 0;
      const nextScore = score + deltaScore;
      const nextIds = [...practicedIds, current.card.id];

      setAttemptCount(nextAttempts);
      setCorrectCount(nextCorrect);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setScore(nextScore);
      setPracticedIds(nextIds);
      setBlitzFeedback(isRight ? "right" : "wrong");

      if (isRight) {
        playGameTone("correct", muted);
        if (nextCombo > 0 && nextCombo % 4 === 0) {
          setBlitzSeconds((s) => Math.min(60, s + 3));
        }
      } else {
        playGameTone("wrong", muted);
        triggerShake();
      }

      setTimeout(() => {
        setBlitzFeedback(null);
        if (blitzRound + 1 >= blitzQuestions.length) {
          finishGame(
            "blitz_sprint",
            nextScore,
            nextCorrect,
            nextAttempts,
            nextMaxCombo,
            nextIds,
            coinsSpent
          );
        } else {
          setBlitzRound((r) => r + 1);
        }
      }, 280);
    },
    [
      activeGame,
      attemptCount,
      blitzFeedback,
      blitzQuestions,
      blitzRound,
      coinsSpent,
      combo,
      correctCount,
      finishGame,
      maxCombo,
      muted,
      practicedIds,
      score,
      summary,
    ]
  );

  // Keyboard shortcuts for Blitz Sprint
  useEffect(() => {
    if (activeGame !== "blitz_sprint" || summary) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleBlitzAnswer(true);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleBlitzAnswer(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeGame, handleBlitzAnswer, summary]);

  // Memory Matrix tile click
  function handleMemoryTileClick(tile: MemoryTile) {
    if (
      tile.matched ||
      selectedTileUids.includes(tile.uid) ||
      selectedTileUids.length >= 2 ||
      mismatchPair.length > 0
    ) {
      return;
    }

    playGameTone("click", muted);
    const nextSelected = [...selectedTileUids, tile.uid];
    setSelectedTileUids(nextSelected);

    if (nextSelected.length === 2) {
      const first = memoryTiles.find((t) => t.uid === nextSelected[0]);
      const second = memoryTiles.find((t) => t.uid === nextSelected[1]);
      if (!first || !second) return;

      const nextAttempts = attemptCount + 1;
      setAttemptCount(nextAttempts);

      if (first.cardId === second.cardId && first.side !== second.side) {
        playGameTone("correct", muted);
        const nextCorrect = correctCount + 1;
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const speedBonus = Math.max(0, 35 - memoryElapsed);
        const nextScore = score + 85 + nextCombo * 20 + speedBonus;
        const nextIds = [...practicedIds, first.cardId];

        const updatedTiles = memoryTiles.map((t) =>
          t.cardId === first.cardId ? { ...t, matched: true } : t
        );

        setMemoryTiles(updatedTiles);
        setSelectedTileUids([]);
        setCorrectCount(nextCorrect);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setScore(nextScore);
        setPracticedIds(nextIds);

        if (updatedTiles.every((t) => t.matched)) {
          setTimeout(() => {
            finishGame(
              "memory_matrix",
              nextScore,
              nextCorrect,
              nextAttempts,
              nextMaxCombo,
              nextIds,
              coinsSpent
            );
          }, 420);
        }
      } else {
        playGameTone("wrong", muted);
        setCombo(0);
        setMismatchPair(nextSelected);
        triggerShake();
        setTimeout(() => {
          setSelectedTileUids([]);
          setMismatchPair([]);
        }, 650);
      }
    }
  }

  // Phrase Forge handlers
  const currentForgeCard = forgeQueue[forgeIndex];
  const currentForgeTargetTokens = useMemo(() => {
    if (!currentForgeCard) return [];
    const { answer } = getPromptAndAnswer(currentForgeCard, direction);
    const rawWords = answer
      .replace(/[!?.,]/g, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (rawWords.length >= 2) return rawWords;
    const word = rawWords[0] || answer;
    const chunks: string[] = [];
    for (let i = 0; i < word.length; i += 2) {
      chunks.push(word.slice(i, i + 2));
    }
    return chunks;
  }, [currentForgeCard, direction]);

  function handleForgePickToken(item: { id: string; token: string }) {
    if (forgeSolved || !currentForgeCard) return;
    playGameTone("click", muted);
    const nextPlaced = [...forgePlaced, item];
    const nextBank = forgeBank.filter((b) => b.id !== item.id);
    setForgePlaced(nextPlaced);
    setForgeBank(nextBank);

    if (nextPlaced.length === currentForgeTargetTokens.length) {
      const built = nextPlaced.map((x) => x.token).join(" ");
      const expected = currentForgeTargetTokens.join(" ");
      const nextAttempts = attemptCount + 1;
      setAttemptCount(nextAttempts);

      if (built.toLowerCase() === expected.toLowerCase()) {
        playGameTone("correct", muted);
        const nextCorrect = correctCount + 1;
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const nextScore = score + 110 + nextCombo * 25;
        const nextIds = [...practicedIds, currentForgeCard.id];

        setCorrectCount(nextCorrect);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setScore(nextScore);
        setPracticedIds(nextIds);
        setForgeSolved(true);
      } else {
        playGameTone("wrong", muted);
        setCombo(0);
        triggerShake();
      }
    }
  }

  function handleForgeRemoveToken(item: { id: string; token: string }) {
    if (forgeSolved) return;
    setForgePlaced((prev) => prev.filter((p) => p.id !== item.id));
    setForgeBank((prev) => [...prev, item]);
  }

  function handleForgeHint() {
    if (
      forgeSolved ||
      !currentForgeCard ||
      userCoins - coinsSpent < 5 ||
      forgePlaced.length >= currentForgeTargetTokens.length
    ) {
      return;
    }
    // Find first mismatch or next needed token
    let validPrefixLen = 0;
    while (
      validPrefixLen < forgePlaced.length &&
      forgePlaced[validPrefixLen].token.toLowerCase() ===
        currentForgeTargetTokens[validPrefixLen].toLowerCase()
    ) {
      validPrefixLen++;
    }

    const keptPlaced = forgePlaced.slice(0, validPrefixLen);
    const returned = forgePlaced.slice(validPrefixLen);
    const availableBank = [...forgeBank, ...returned];

    const neededToken = currentForgeTargetTokens[validPrefixLen];
    const matchingItem = availableBank.find(
      (b) => b.token.toLowerCase() === neededToken.toLowerCase()
    );

    if (!matchingItem) return;

    setCoinsSpent((c) => c + 5);
    const updatedPlaced = [...keptPlaced, matchingItem];
    const updatedBank = availableBank.filter((b) => b.id !== matchingItem.id);
    setForgePlaced(updatedPlaced);
    setForgeBank(updatedBank);
    playGameTone("click", muted);

    if (updatedPlaced.length === currentForgeTargetTokens.length) {
      playGameTone("correct", muted);
      setCorrectCount((c) => c + 1);
      setAttemptCount((a) => a + 1);
      setCombo((c) => c + 1);
      setScore((s) => s + 95);
      setPracticedIds((ids) => [...ids, currentForgeCard.id]);
      setForgeSolved(true);
    }
  }

  function handleNextForgeRound() {
    if (forgeIndex + 1 >= forgeQueue.length) {
      finishGame(
        "sentence_forge",
        score,
        correctCount,
        attemptCount,
        maxCombo,
        practicedIds,
        coinsSpent
      );
    } else {
      const nextIdx = forgeIndex + 1;
      setForgeIndex(nextIdx);
      setupForgeRound(forgeQueue[nextIdx], poolCards, direction);
    }
  }

  // Boss Battle Quiz handlers
  function handleBoss5050() {
    const current = bossQueue[bossIndex];
    if (
      !current ||
      bossPicked !== null ||
      hiddenOptions.length > 0 ||
      userCoins - coinsSpent < 8
    ) {
      return;
    }
    const wrongOpts = current.options.filter(
      (o) => o !== current.correctAnswer
    );
    setHiddenOptions(wrongOpts.slice(0, 2));
    setCoinsSpent((c) => c + 8);
    playGameTone("click", muted);
  }

  function handleBossPickOption(option: string) {
    const current = bossQueue[bossIndex];
    if (!current || bossPicked !== null) return;

    setBossPicked(option);
    const isRight = option === current.correctAnswer;
    const nextAttempts = attemptCount + 1;
    const nextCorrect = isRight ? correctCount + 1 : correctCount;
    const nextCombo = isRight ? combo + 1 : 0;
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    const damage = isRight
      ? Math.ceil(100 / Math.max(1, bossQueue.length)) + 4
      : 0;
    const nextBossHp = Math.max(0, bossHp - damage);
    const nextHearts = isRight ? playerHearts : Math.max(0, playerHearts - 1);
    const nextScore = isRight ? score + 120 + nextCombo * 25 : score;
    const nextIds = [...practicedIds, current.card.id];

    setAttemptCount(nextAttempts);
    setCorrectCount(nextCorrect);
    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);
    setBossHp(nextBossHp);
    setPlayerHearts(nextHearts);
    setScore(nextScore);
    setPracticedIds(nextIds);

    if (isRight) {
      playGameTone("correct", muted);
      setBattleLog(
        `💥 Критический удар знанием! -${damage} HP Дракону Сессии!`
      );
    } else {
      playGameTone("wrong", muted);
      triggerShake();
      setBattleLog(
        `🔥 Дракон контратакует! Верный ответ: «${current.correctAnswer}»`
      );
    }

    setTimeout(() => {
      if (
        nextBossHp <= 0 ||
        nextHearts <= 0 ||
        bossIndex + 1 >= bossQueue.length
      ) {
        finishGame(
          "quiz_battle",
          nextScore,
          nextCorrect,
          nextAttempts,
          nextMaxCombo,
          nextIds,
          coinsSpent,
          nextBossHp <= 0 || (nextHearts > 0 && nextCorrect >= Math.ceil(bossQueue.length * 0.6))
        );
      } else {
        setBossIndex((i) => i + 1);
        setBossPicked(null);
        setHiddenOptions([]);
      }
    }, 1050);
  }

  if (cards.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-3xl">
          🎮
        </div>
        <h3 className="mt-4 text-xl font-extrabold text-slate-900">
          Для запуска игр нужны карточки слов
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          Добавьте хотя бы несколько карточек на кыргызском и английском языках в разделе модулей, чтобы начать игру!
        </p>
        <button
          onClick={onNavigateToDecks}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-indigo-500"
        >
          <BookOpen className="h-4 w-4" />
          <span>Перейти к модулям и карточкам</span>
        </button>
      </div>
    );
  }

  // Post-Game Celebration Screen
  if (summary) {
    return (
      <div className="animate-pop mx-auto max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-600 px-6 py-8 text-center text-white sm:px-10">
          <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 text-4xl backdrop-blur-sm">
            {summary.gameMode === "quiz_battle"
              ? summary.bossDefeated
                ? "🏆"
                : "🛡️"
              : "🎉"}
          </div>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            {summary.gameMode === "quiz_battle" && summary.bossDefeated
              ? "Босс Сессии повержен! Баракелде!"
              : "Отличный раунд! Азаматсың!"}
          </h2>
          <p className="mt-1 text-sm text-indigo-100">
            {getGameModeLabel(summary.gameMode, uiLang)} •{" "}
            {getDirectionLabel(direction)}
          </p>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-center">
              <div className="text-xs font-bold uppercase text-indigo-600">
                Опыт (XP)
              </div>
              <div className="mt-1 text-2xl font-black text-indigo-900">
                +{summary.xpEarned + summary.bonusXp}
              </div>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-center">
              <div className="text-xs font-bold uppercase text-amber-700">
                Монеты Алтын
              </div>
              <div className="mt-1 text-2xl font-black text-amber-900">
                +{summary.coinsEarned + summary.bonusCoins} 🪙
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
              <div className="text-xs font-bold uppercase text-emerald-700">
                Точность
              </div>
              <div className="mt-1 text-2xl font-black text-emerald-900">
                {summary.accuracy}%
              </div>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-center">
              <div className="text-xs font-bold uppercase text-rose-700">
                Макс. Комбо
              </div>
              <div className="mt-1 text-2xl font-black text-rose-900">
                x{summary.maxCombo} 🔥
              </div>
            </div>
          </div>

          {summary.questCompletedTitles.length > 0 && (
            <div className="mt-5 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 p-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
                <Trophy className="h-5 w-5 text-amber-600" />
                <span>Выполнен студенческий квест! Бонус начислен:</span>
              </div>
              <ul className="mt-1.5 list-inside list-disc text-xs font-semibold text-amber-800">
                {summary.questCompletedTitles.map((t, idx) => (
                  <li key={idx}>{t}</li>
                ))}
              </ul>
            </div>
          )}

          {summary.practicedCards.length > 0 && (
            <div className="mt-6">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Отработанные фразы в этом раунде (+мастерство):
              </h4>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {summary.practicedCards.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-rose-700">
                          🇰🇬 {c.kyrgyzText}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-sm font-bold text-indigo-700">
                          🇬🇧 {c.englishText}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {c.russianMeaning}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakPhrase(c.englishText, "en")}
                      className="shrink-0 rounded-lg bg-white p-2 text-slate-600 shadow-xs ring-1 ring-slate-200 hover:text-indigo-600"
                      title="Прослушать English"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSummary(null);
                setActiveGame(null);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>К выбору игр</span>
            </button>

            <button
              type="button"
              disabled={savingResult}
              onClick={() => startGame(summary.gameMode)}
              className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-indigo-500 active:translate-y-0.5"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Сыграть ещё раз</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Game Views
  if (activeGame) {
    return (
      <div
        className={`mx-auto max-w-4xl space-y-5 ${
          shakeTrigger ? "animate-shake" : ""
        }`}
      >
        {/* Top Game HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveGame(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Выйти в лобби</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-700">
              <Sparkles className="h-4 w-4" />
              <span>Счёт: {score}</span>
            </div>

            <div
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                combo >= 3
                  ? "bg-orange-500 text-white shadow-sm"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <Flame className="h-4 w-4" />
              <span>Комбо x{Math.max(1, combo)}</span>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800">
              <Coins className="h-4 w-4 text-amber-600" />
              <span>{Math.max(0, userCoins - coinsSpent)} Алтын</span>
            </div>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
              title={muted ? "Включить звук" : "Выключить звук"}
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* GAME 1: BLITZ SPRINT */}
        {activeGame === "blitz_sprint" && blitzQuestions[blitzRound] && (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-400" />
                <span className="font-extrabold">
                  Блиц-Спринт «Акыл Таймаш»
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-300">
                   Карточка {blitzRound + 1} / {blitzQuestions.length}
                </span>
                <span
                  className={`rounded-xl px-3 py-1 text-sm font-black ${
                    blitzSeconds <= 10
                      ? "animate-pulse bg-rose-600 text-white"
                      : "bg-amber-400 text-slate-950"
                  }`}
                >
                  ⏱ {blitzSeconds} сек
                </span>
              </div>
            </div>

            {(() => {
              const q = blitzQuestions[blitzRound];
              const qa = getPromptAndAnswer(q.card, direction);
              return (
                <div className="p-6 text-center sm:p-10">
                  <div className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                    {qa.promptBadge} → {qa.answerBadge}
                  </div>

                  <div className="mt-5 text-2xl font-black text-slate-900 sm:text-3xl">
                    {qa.prompt}
                  </div>
                  {qa.promptSub && (
                    <div className="mt-1 text-xs font-medium text-slate-500">
                      {qa.promptSub}
                    </div>
                  )}

                  <div className="my-6 flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-widest text-slate-400">
                    <span className="h-px w-12 bg-slate-200" />
                    <span>Совпадает ли перевод?</span>
                    <span className="h-px w-12 bg-slate-200" />
                  </div>

                  <div
                    className={`mx-auto max-w-lg rounded-2xl border-2 px-6 py-5 transition ${
                      blitzFeedback === "right"
                        ? "border-emerald-500 bg-emerald-50"
                        : blitzFeedback === "wrong"
                        ? "border-rose-500 bg-rose-50"
                        : "border-indigo-100 bg-indigo-50/50"
                    }`}
                  >
                    <div className="text-xl font-extrabold text-indigo-950 sm:text-2xl">
                      {q.shownAnswer}
                    </div>
                    {q.shownSub && (
                      <div className="mt-1 text-xs text-indigo-600/80">
                        {q.shownSub}
                      </div>
                    )}
                  </div>

                  <div className="mt-8 grid grid-cols-2 gap-4 max-w-lg mx-auto">
                    <button
                      type="button"
                      onClick={() => handleBlitzAnswer(true)}
                      className="flex items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-800 bg-emerald-600 px-5 py-4 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-500 active:translate-y-0.5"
                    >
                      <CheckCircle2 className="h-5 w-5" />
                      <span>ВЕРНО (←)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBlitzAnswer(false)}
                      className="flex items-center justify-center gap-2 rounded-2xl border-b-4 border-rose-800 bg-rose-600 px-5 py-4 text-base font-extrabold text-white shadow-md transition hover:bg-rose-500 active:translate-y-0.5"
                    >
                      <XCircle className="h-5 w-5" />
                      <span>ЛОВУШКА (→)</span>
                    </button>
                  </div>

                  <p className="mt-4 text-xs text-slate-400">
                    Совет: можно отвечать клавишами стрелок ⬅️ и ➡️ на клавиатуре! Каждые 4 комбо дают +3 сек.
                  </p>
                </div>
              );
            })()}
          </div>
        )}

        {/* GAME 2: MEMORY MATRIX */}
        {activeGame === "memory_matrix" && (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between bg-gradient-to-r from-emerald-700 to-teal-700 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Grid className="h-5 w-5 text-amber-300" />
                <span className="font-extrabold">
                  Матрица Памяти «Тумар Мемори»
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold">
                <span>
                  Найдено пар:{" "}
                  {memoryTiles.filter((t) => t.matched).length / 2} /{" "}
                  {memoryTiles.length / 2}
                </span>
                <span className="rounded-lg bg-white/20 px-2.5 py-1">
                  ⏱ {memoryElapsed} сек
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <p className="mb-4 text-center text-xs font-semibold text-slate-500">
                Соединяйте пары карточек ({getDirectionLabel(direction)})! Чем быстрее и точнее — тем выше бонус.
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {memoryTiles.map((tile) => {
                  const isSelected = selectedTileUids.includes(tile.uid);
                  const isMismatch = mismatchPair.includes(tile.uid);

                  return (
                    <button
                      key={tile.uid}
                      type="button"
                      disabled={tile.matched}
                      onClick={() => handleMemoryTileClick(tile)}
                      className={`group relative flex min-h-[104px] flex-col items-center justify-center rounded-2xl border-2 p-3 text-center transition-all ${
                        tile.matched
                          ? "border-emerald-300 bg-emerald-50/70 text-emerald-800 opacity-65 scale-95"
                          : isMismatch
                          ? "border-rose-500 bg-rose-50 text-rose-900"
                          : isSelected
                          ? "border-indigo-600 bg-indigo-50 text-indigo-950 shadow-md -translate-y-0.5"
                          : "border-slate-200 bg-white text-slate-800 shadow-xs hover:border-indigo-300 hover:bg-slate-50"
                      }`}
                    >
                      <span className="mb-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {tile.badge}{" "}
                        {tile.matched ? "✓" : ""}
                      </span>
                      <span className="text-xs font-extrabold leading-snug sm:text-sm">
                        {tile.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* GAME 3: PHRASE FORGE (CONSTRUCTOR) */}
        {activeGame === "sentence_forge" && currentForgeCard && (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
            <div className="flex items-center justify-between bg-gradient-to-r from-amber-600 to-rose-600 px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Hammer className="h-5 w-5 text-yellow-200" />
                <span className="font-extrabold">
                  Конструктор Фраз «Сөз Кура»
                </span>
              </div>
              <span className="rounded-xl bg-white/20 px-3 py-1 text-xs font-extrabold">
                Раунд {forgeIndex + 1} / {forgeQueue.length}
              </span>
            </div>

            {(() => {
              const qa = getPromptAndAnswer(currentForgeCard, direction);
              return (
                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                      Соберите перевод: {qa.promptBadge} → {qa.answerBadge}
                    </span>
                    <button
                      type="button"
                      disabled={
                        forgeSolved || userCoins - coinsSpent < 5
                      }
                      onClick={handleForgeHint}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-45"
                    >
                      <Lightbulb className="h-4 w-4 text-amber-600" />
                      <span>Подсказка (-5 Алтын)</span>
                    </button>
                  </div>

                  <div className="mt-4 rounded-2xl bg-slate-50 p-5 border border-slate-200/80">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xl font-black text-slate-900 sm:text-2xl">
                          {qa.prompt}
                        </div>
                        {qa.promptSub && (
                          <div className="mt-1 text-xs font-medium text-slate-500">
                            {qa.promptSub}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakPhrase(qa.answer, qa.answerLang)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-indigo-700 shadow-xs ring-1 ring-slate-200 hover:bg-indigo-50"
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>Озвучить цель</span>
                      </button>
                    </div>
                  </div>

                  {/* Answer Assembly Tray */}
                  <div className="mt-5">
                    <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Ваша собранная фраза (нажмите на плитку, чтобы убрать):
                    </div>
                    <div
                      className={`flex min-h-[68px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-3.5 transition ${
                        forgeSolved
                          ? "border-emerald-500 bg-emerald-50"
                          : "border-slate-300 bg-slate-50/50"
                      }`}
                    >
                      {forgePlaced.length === 0 && (
                        <span className="text-xs text-slate-400">
                          Выберите плитки со словами ниже в правильном порядке...
                        </span>
                      )}
                      {forgePlaced.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleForgeRemoveToken(item)}
                          className="rounded-xl border-b-2 border-indigo-800 bg-indigo-600 px-3.5 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-500"
                        >
                          {item.token}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Word Bank */}
                  {!forgeSolved && (
                    <div className="mt-5">
                      <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Банк слов (включая 2 лишних слова-ловушки):
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {forgeBank.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleForgePickToken(item)}
                            className="rounded-xl border-b-3 border-slate-300 bg-white px-4 py-2.5 text-sm font-extrabold text-slate-800 ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:border-indigo-400 hover:text-indigo-700"
                          >
                            {item.token}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Solved Feedback Card */}
                  {forgeSolved && (
                    <div className="animate-pop mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-extrabold text-emerald-900">
                            ✓ Блестяще собрано!
                          </div>
                          <div className="mt-1 text-xs text-emerald-800">
                            🇰🇬 <strong>{currentForgeCard.kyrgyzText}</strong>{" "}
                            {currentForgeCard.kyrgyzTranslit
                              ? `[${currentForgeCard.kyrgyzTranslit}]`
                              : ""}{" "}
                            • 🇬🇧 <strong>{currentForgeCard.englishText}</strong>
                          </div>
                          {currentForgeCard.exampleSentence && (
                            <div className="mt-1 text-xs italic text-emerald-700">
                              Пример: {currentForgeCard.exampleSentence}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={handleNextForgeRound}
                          className="rounded-2xl border-b-4 border-emerald-800 bg-emerald-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-500"
                        >
                          {forgeIndex + 1 >= forgeQueue.length
                            ? "Завершить и забрать награду →"
                            : "Следующая фраза →"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* GAME 4: BOSS BATTLE QUIZ */}
        {activeGame === "quiz_battle" && bossQueue[bossIndex] && (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
            {/* Boss Arena Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-violet-950 to-rose-950 p-6 text-white">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
                {/* Student HP */}
                <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>🛡️ Студент ТилОюн</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3].map((h) => (
                        <Heart
                          key={h}
                          className={`h-4 w-4 ${
                            h <= playerHearts
                              ? "fill-rose-500 text-rose-500"
                              : "text-slate-600"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] text-indigo-200">
                    Вопрос {bossIndex + 1} из {bossQueue.length}
                  </div>
                </div>

                {/* Boss HP */}
                <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>🐉 Дракон Сессии</span>
                    <span className="text-rose-300">{bossHp} / 100 HP</span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-500"
                      style={{ width: `${bossHp}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3 rounded-xl bg-black/25 px-3.5 py-2 text-xs font-semibold text-amber-200">
                {battleLog}
              </div>
            </div>

            {(() => {
              const current = bossQueue[bossIndex];
              const qa = getPromptAndAnswer(current.card, direction);

              return (
                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700 ring-1 ring-violet-200">
                      {qa.promptBadge} → {qa.answerBadge}
                    </span>

                    <button
                      type="button"
                      disabled={
                        bossPicked !== null ||
                        hiddenOptions.length > 0 ||
                        userCoins - coinsSpent < 8 ||
                        current.options.length <= 2
                      }
                      onClick={handleBoss5050}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-800 transition hover:bg-violet-100 disabled:opacity-40"
                    >
                      <Shield className="h-4 w-4 text-violet-600" />
                      <span>Щит 50/50 (-8 Алтын)</span>
                    </button>
                  </div>

                  <div className="mt-5 text-center">
                    <div className="text-2xl font-black text-slate-900 sm:text-3xl">
                      {qa.prompt}
                    </div>
                    {qa.promptSub && (
                      <div className="mt-1 text-xs text-slate-500">
                        {qa.promptSub}
                      </div>
                    )}
                  </div>

                  <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {current.options.map((opt, idx) => {
                      if (hiddenOptions.includes(opt)) {
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs font-semibold text-slate-300"
                          >
                            Убрано щитом 50/50
                          </div>
                        );
                      }

                      const isCorrect = opt === current.correctAnswer;
                      const isChosen = bossPicked === opt;

                      let btnStyle =
                        "border-slate-200 bg-white text-slate-900 hover:border-indigo-400 hover:bg-indigo-50/40";
                      if (bossPicked !== null) {
                        if (isCorrect) {
                          btnStyle =
                            "border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400";
                        } else if (isChosen) {
                          btnStyle =
                            "border-rose-500 bg-rose-50 text-rose-900 ring-2 ring-rose-400";
                        } else {
                          btnStyle =
                            "border-slate-200 bg-slate-50 text-slate-400 opacity-65";
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={bossPicked !== null}
                          onClick={() => handleBossPickOption(opt)}
                          className={`flex items-center justify-between rounded-2xl border-2 px-5 py-4 text-left text-sm font-extrabold shadow-xs transition ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {bossPicked !== null && isCorrect && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                          )}
                          {bossPicked !== null && isChosen && !isCorrect && (
                            <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    );
  }

  // GAME ARENA LOBBY
  const gameModes: Array<{
    id: GameModeId;
    title: string;
    subtitle: string;
    badge: string;
    xpRange: string;
    gradient: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "blitz_sprint",
      title: "Блиц-Спринт «Акыл Таймаш»",
      subtitle:
        "45 секунд драйва! Отличай точный перевод от хитрых ловушек, копи комбо и получай бонусные секунды.",
      badge: "⚡ Скорость и реакция",
      xpRange: "+45..110 XP",
      gradient: "from-indigo-600 to-blue-600",
      icon: <Zap className="h-6 w-6 text-amber-300" />,
    },
    {
      id: "memory_matrix",
      title: "Матрица Памяти «Тумар Мемори»",
      subtitle:
        "Интерактивное поле парных карточек: соединяй кыргызские и английские эквиваленты на время!",
      badge: "🧩 Визуальная память",
      xpRange: "+55..130 XP",
      gradient: "from-emerald-600 to-teal-600",
      icon: <Grid className="h-6 w-6 text-emerald-100" />,
    },
    {
      id: "sentence_forge",
      title: "Конструктор Фраз «Сөз Кура»",
      subtitle:
        "Собирай живые университетские и разговорные предложения из плиток слов с озвучкой и подсказками.",
      badge: "🏗️ Грамматика и речь",
      xpRange: "+65..140 XP",
      gradient: "from-amber-500 to-rose-600",
      icon: <Hammer className="h-6 w-6 text-yellow-100" />,
    },
    {
      id: "quiz_battle",
      title: "Босс-Дуэль «Ала-Тоо Квест»",
      subtitle:
        "RPG-сражение со Змеем Экзаменационной Сессии! Используй Щит 50/50, наноси критический урон знаниями.",
      badge: "🏹 RPG Битва с Боссом",
      xpRange: "+80..170 XP",
      gradient: "from-violet-600 to-rose-700",
      icon: <Swords className="h-6 w-6 text-rose-200" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Arena Header & Filters */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-extrabold text-rose-700 ring-1 ring-rose-200">
              <span>🎮 Оюн Ордо • Game Arena</span>
            </div>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900">
              {uiLang === "ru"
                ? "Игровая Арена Кыргызча & English"
                : "Kyrgyz & English Interactive Game Arena"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Выберите учебный модуль и направление языка — каждый раунд прокачивает мастерство карточек и продвигает ваши квесты!
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Модуль слов
              </label>
              <select
                value={selectedDeckId ?? ""}
                onChange={(e) =>
                  setSelectedDeckId(
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-indigo-500 sm:w-56"
              >
                <option value="">🌟 Микс всех модулей ({cards.length})</option>
                {decks.map((d) => {
                  const cnt = cards.filter((c) => c.deckId === d.id).length;
                  return (
                    <option key={d.id} value={d.id}>
                      {d.coverIcon} {d.title} ({cnt})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Направление перевода
              </label>
              <select
                value={direction}
                onChange={(e) =>
                  setDirection(e.target.value as LanguageDirection)
                }
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-indigo-500 sm:w-56"
              >
                <option value="ky_to_en">🇰🇬 Кыргызча → 🇬🇧 English (Мост)</option>
                <option value="en_to_ky">🇬🇧 English → 🇰🇬 Кыргызча (Мост)</option>
                <option value="ru_to_ky">🇷🇺 Русский → 🇰🇬 Кыргызча</option>
                <option value="ru_to_en">🇷🇺 Русский → 🇬🇧 English</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Game Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {gameModes.map((g) => (
          <div
            key={g.id}
            className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <div>
              <div
                className={`flex items-center justify-between bg-gradient-to-r ${g.gradient} px-6 py-5 text-white`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
                    {g.icon}
                  </div>
                  <div>
                    <span className="inline-block rounded-full bg-black/20 px-2.5 py-0.5 text-[11px] font-bold">
                      {g.badge}
                    </span>
                    <h3 className="mt-1 text-lg font-extrabold leading-snug">
                      {g.title}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <p className="text-sm leading-relaxed text-slate-600">
                  {g.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <span className="text-xs font-extrabold text-indigo-700">
                Награда: {g.xpRange} + 🪙 Алтын
              </span>

              <button
                type="button"
                onClick={() => startGame(g.id)}
                className="inline-flex items-center gap-2 rounded-2xl border-b-4 border-slate-950 bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white transition group-hover:border-indigo-800 group-hover:bg-indigo-600"
              >
                <span>Играть сейчас →</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
