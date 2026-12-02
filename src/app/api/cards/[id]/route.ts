import { NextResponse } from "next/server";
import { db, cards } from "@/db";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";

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
    const cardId = Number(id);
    if (!Number.isInteger(cardId) || cardId <= 0) {
      return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
    }

    const body = await request.json();
    const updates: Partial<typeof cards.$inferInsert> = {};

    if (typeof body.deckId === "number" && body.deckId > 0) {
      updates.deckId = body.deckId;
    }
    if (typeof body.kyrgyzText === "string" && body.kyrgyzText.trim()) {
      updates.kyrgyzText = body.kyrgyzText.trim();
    }
    if (typeof body.kyrgyzTranslit === "string") {
      updates.kyrgyzTranslit = body.kyrgyzTranslit.trim();
    }
    if (typeof body.englishText === "string" && body.englishText.trim()) {
      updates.englishText = body.englishText.trim();
    }
    if (typeof body.russianMeaning === "string" && body.russianMeaning.trim()) {
      updates.russianMeaning = body.russianMeaning.trim();
    }
    if (typeof body.exampleSentence === "string") {
      updates.exampleSentence = body.exampleSentence.trim();
    }
    if (
      typeof body.partOfSpeech === "string" &&
      ["phrase", "noun", "verb", "idiom"].includes(body.partOfSpeech)
    ) {
      updates.partOfSpeech = body.partOfSpeech;
    }
    if (typeof body.difficulty === "number") {
      updates.difficulty = Math.min(3, Math.max(1, Math.round(body.difficulty)));
    }
    if (typeof body.masteryScore === "number") {
      updates.masteryScore = Math.min(
        100,
        Math.max(0, Math.round(body.masteryScore))
      );
    }
    if (typeof body.timesPracticed === "number") {
      updates.timesPracticed = Math.max(0, Math.round(body.timesPracticed));
    }
    if (typeof body.isFavorite === "boolean") {
      updates.isFavorite = body.isFavorite;
    }

    const [updated] = await db
      .update(cards)
      .set(updates)
      .where(eq(cards.id, cardId))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Карточка не найдена" },
        { status: 404 }
      );
    }

    return NextResponse.json({ card: updated });
  } catch (error) {
    console.error("Update card error:", error);
    return NextResponse.json(
      { error: "Не удалось обновить карточку" },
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
    const cardId = Number(id);
    if (!Number.isInteger(cardId) || cardId <= 0) {
      return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
    }

    const [deleted] = await db
      .delete(cards)
      .where(eq(cards.id, cardId))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Карточка не найдена" },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, id: cardId });
  } catch (error) {
    console.error("Delete card error:", error);
    return NextResponse.json(
      { error: "Не удалось удалить карточку" },
      { status: 500 }
    );
  }
}
