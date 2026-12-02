import { NextResponse } from "next/server";
import { db, gameSessions, users, cards, quests } from "@/db";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { requireUser, sanitizeUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await request.json();

    const deckId =
      typeof body.deckId === "number" && body.deckId > 0 ? body.deckId : null;
    const gameMode = [
      "blitz_sprint",
      "memory_matrix",
      "sentence_forge",
      "quiz_battle",
    ].includes(body.gameMode)
      ? body.gameMode
      : "blitz_sprint";
    const languageDirection = [
      "ru_to_ky",
      "ru_to_en",
      "ky_to_en",
      "en_to_ky",
    ].includes(body.languageDirection)
      ? body.languageDirection
      : "ru_to_ky";

    const score = Math.max(0, Math.round(Number(body.score ?? 0)));
    const xpEarned = Math.min(
      400,
      Math.max(10, Math.round(Number(body.xpEarned ?? 35)))
    );
    const coinsEarned = Math.min(
      150,
      Math.max(5, Math.round(Number(body.coinsEarned ?? 10)))
    );
    const coinsSpent = Math.max(0, Math.round(Number(body.coinsSpent ?? 0)));
    const accuracy = Math.min(
      100,
      Math.max(0, Math.round(Number(body.accuracy ?? 85)))
    );
    const maxCombo = Math.max(1, Math.round(Number(body.maxCombo ?? 1)));
    const cardsReviewed = Math.max(
      1,
      Math.round(Number(body.cardsReviewed ?? 5))
    );
    const durationSeconds = Math.max(
      5,
      Math.round(Number(body.durationSeconds ?? 35))
    );
    const practicedCardIds: number[] = Array.isArray(body.practicedCardIds)
      ? body.practicedCardIds
          .map((n: unknown) => Number(n))
          .filter((n: number) => Number.isInteger(n) && n > 0)
      : [];

    const [createdSession] = await db
      .insert(gameSessions)
      .values({
        userId: user.id,
        deckId,
        gameMode,
        languageDirection,
        score,
        xpEarned,
        coinsEarned,
        accuracy,
        maxCombo,
        cardsReviewed,
        durationSeconds,
      })
      .returning();

    // Update card mastery for practiced cards
    if (practicedCardIds.length > 0) {
      const masteryDelta = accuracy >= 80 ? 12 : accuracy >= 50 ? 6 : 3;
      await db
        .update(cards)
        .set({
          timesPracticed: sql`${cards.timesPracticed} + 1`,
          masteryScore: sql`LEAST(100, ${cards.masteryScore} + ${masteryDelta})`,
        })
        .where(inArray(cards.id, practicedCardIds));
    }

    // Check active quests for auto-progress
    const userQuests = await db
      .select()
      .from(quests)
      .where(eq(quests.userId, user.id));

    let bonusXp = 0;
    let bonusCoins = 0;
    const questCompletedTitles: string[] = [];

    for (const q of userQuests) {
      if (q.completed) continue;
      const modeMatches = q.gameMode === "any" || q.gameMode === gameMode;
      if (!modeMatches) continue;

      const nextCount = Math.min(q.targetCount, q.currentCount + 1);
      const nowCompleted = nextCount >= q.targetCount;

      await db
        .update(quests)
        .set({
          currentCount: nextCount,
          completed: nowCompleted,
        })
        .where(eq(quests.id, q.id));

      if (nowCompleted) {
        bonusXp += q.rewardXp;
        bonusCoins += q.rewardCoins;
        questCompletedTitles.push(q.title);
      }
    }

    const netCoins = Math.max(
      0,
      user.coins - coinsSpent + coinsEarned + bonusCoins
    );
    const totalNewXp = user.xp + xpEarned + bonusXp;

    const [updatedUser] = await db
      .update(users)
      .set({
        xp: totalNewXp,
        coins: netCoins,
        streakDays: Math.max(1, user.streakDays),
      })
      .where(eq(users.id, user.id))
      .returning();

    const refreshedQuests = await db
      .select()
      .from(quests)
      .where(eq(quests.userId, user.id))
      .orderBy(asc(quests.completed), desc(quests.id));

    return NextResponse.json({
      session: {
        ...createdSession,
        createdAt: createdSession.createdAt.toISOString(),
      },
      user: sanitizeUser(updatedUser),
      quests: refreshedQuests,
      bonusXp,
      bonusCoins,
      questCompletedTitles,
    });
  } catch (error) {
    console.error("Complete game error:", error);
    return NextResponse.json(
      { error: "Не удалось сохранить результат игры" },
      { status: 500 }
    );
  }
}
