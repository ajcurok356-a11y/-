import { NextResponse } from "next/server";
import { db, quests } from "@/db";
import { asc, desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  }

  const list = await db
    .select()
    .from(quests)
    .where(eq(quests.userId, user.id))
    .orderBy(asc(quests.completed), desc(quests.id));

  return NextResponse.json({ quests: list });
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title ?? "").trim();
    const targetLanguage = ["kyrgyz", "english", "bridge"].includes(
      body.targetLanguage
    )
      ? body.targetLanguage
      : "bridge";
    const gameMode = [
      "any",
      "blitz_sprint",
      "memory_matrix",
      "sentence_forge",
      "quiz_battle",
    ].includes(body.gameMode)
      ? body.gameMode
      : "any";
    const targetCount =
      typeof body.targetCount === "number"
        ? Math.min(50, Math.max(1, Math.round(body.targetCount)))
        : 3;
    const rewardXp =
      typeof body.rewardXp === "number"
        ? Math.min(500, Math.max(10, Math.round(body.rewardXp)))
        : 75;
    const rewardCoins =
      typeof body.rewardCoins === "number"
        ? Math.min(200, Math.max(5, Math.round(body.rewardCoins)))
        : 25;
    const dueDate = String(body.dueDate ?? "").trim() || "2026-05-30";

    if (!title) {
      return NextResponse.json(
        { error: "Введите цель или название квеста" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(quests)
      .values({
        userId: user.id,
        title,
        targetLanguage,
        gameMode,
        targetCount,
        currentCount: 0,
        rewardXp,
        rewardCoins,
        completed: false,
        dueDate,
      })
      .returning();

    return NextResponse.json({ quest: created }, { status: 201 });
  } catch (error) {
    console.error("Create quest error:", error);
    return NextResponse.json(
      { error: "Не удалось создать квест" },
      { status: 500 }
    );
  }
}
