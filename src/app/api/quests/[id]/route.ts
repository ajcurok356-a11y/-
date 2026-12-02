import { NextResponse } from "next/server";
import { db, quests, users } from "@/db";
import { and, eq } from "drizzle-orm";
import { requireUser, sanitizeUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const { id } = await context.params;
    const questId = Number(id);
    if (!Number.isInteger(questId) || questId <= 0) {
      return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
    }

    const existingRows = await db
      .select()
      .from(quests)
      .where(and(eq(quests.id, questId), eq(quests.userId, user.id)))
      .limit(1);

    if (existingRows.length === 0) {
      return NextResponse.json({ error: "Квест не найден" }, { status: 404 });
    }

    const existing = existingRows[0];
    const body = await request.json();

    const updates: Partial<typeof quests.$inferInsert> = {};

    if (typeof body.title === "string" && body.title.trim()) {
      updates.title = body.title.trim();
    }
    if (
      typeof body.targetLanguage === "string" &&
      ["kyrgyz", "english", "bridge"].includes(body.targetLanguage)
    ) {
      updates.targetLanguage = body.targetLanguage;
    }
    if (
      typeof body.gameMode === "string" &&
      [
        "any",
        "blitz_sprint",
        "memory_matrix",
        "sentence_forge",
        "quiz_battle",
      ].includes(body.gameMode)
    ) {
      updates.gameMode = body.gameMode;
    }
    if (typeof body.targetCount === "number") {
      updates.targetCount = Math.min(
        50,
        Math.max(1, Math.round(body.targetCount))
      );
    }
    if (typeof body.rewardXp === "number") {
      updates.rewardXp = Math.min(500, Math.max(10, Math.round(body.rewardXp)));
    }
    if (typeof body.rewardCoins === "number") {
      updates.rewardCoins = Math.min(
        200,
        Math.max(5, Math.round(body.rewardCoins))
      );
    }
    if (typeof body.dueDate === "string" && body.dueDate.trim()) {
      updates.dueDate = body.dueDate.trim();
    }

    const effectiveTarget = updates.targetCount ?? existing.targetCount;
    let nextCurrent = existing.currentCount;
    if (typeof body.currentCount === "number") {
      nextCurrent = Math.min(
        effectiveTarget,
        Math.max(0, Math.round(body.currentCount))
      );
      updates.currentCount = nextCurrent;
    }

    let nextCompleted = existing.completed;
    if (typeof body.completed === "boolean") {
      nextCompleted = body.completed;
      if (nextCompleted && nextCurrent < effectiveTarget) {
        updates.currentCount = effectiveTarget;
      }
      updates.completed = nextCompleted;
    } else if (nextCurrent >= effectiveTarget && !existing.completed) {
      nextCompleted = true;
      updates.completed = true;
    }

    const [updatedQuest] = await db
      .update(quests)
      .set(updates)
      .where(eq(quests.id, questId))
      .returning();

    let latestUser = user;

    // Award XP & coins when quest transitions from incomplete -> completed
    if (!existing.completed && updatedQuest.completed) {
      const [rewarded] = await db
        .update(users)
        .set({
          xp: user.xp + updatedQuest.rewardXp,
          coins: user.coins + updatedQuest.rewardCoins,
        })
        .where(eq(users.id, user.id))
        .returning();

      if (rewarded) {
        latestUser = sanitizeUser(rewarded);
      }
    }

    return NextResponse.json({ quest: updatedQuest, user: latestUser });
  } catch (error) {
    console.error("Update quest error:", error);
    return NextResponse.json(
      { error: "Не удалось обновить квест" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const { id } = await context.params;
    const questId = Number(id);
    if (!Number.isInteger(questId) || questId <= 0) {
      return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
    }

    const [deleted] = await db
      .delete(quests)
      .where(and(eq(quests.id, questId), eq(quests.userId, user.id)))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Квест не найден" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: questId });
  } catch (error) {
    console.error("Delete quest error:", error);
    return NextResponse.json(
      { error: "Не удалось удалить квест" },
      { status: 500 }
    );
  }
}
