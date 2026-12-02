import { NextResponse } from "next/server";
import { db, decks } from "@/db";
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
    const deckId = Number(id);
    if (!Number.isInteger(deckId) || deckId <= 0) {
      return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
    }

    const body = await request.json();
    const updates: Partial<typeof decks.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (typeof body.title === "string" && body.title.trim()) {
      updates.title = body.title.trim();
    }
    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (
      typeof body.languageTrack === "string" &&
      ["kyrgyz", "english", "bridge"].includes(body.languageTrack)
    ) {
      updates.languageTrack = body.languageTrack;
    }
    if (
      typeof body.level === "string" &&
      ["A1", "A2", "B1", "B2"].includes(body.level)
    ) {
      updates.level = body.level;
    }
    if (
      typeof body.category === "string" &&
      ["campus", "daily", "tech", "travel", "culture"].includes(body.category)
    ) {
      updates.category = body.category;
    }
    if (typeof body.coverIcon === "string" && body.coverIcon.trim()) {
      updates.coverIcon = body.coverIcon.trim();
    }
    if (
      typeof body.accentColor === "string" &&
      ["crimson", "indigo", "emerald", "amber", "violet"].includes(
        body.accentColor
      )
    ) {
      updates.accentColor = body.accentColor;
    }

    const [updated] = await db
      .update(decks)
      .set(updates)
      .where(eq(decks.id, deckId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Модуль не найден" }, { status: 404 });
    }

    return NextResponse.json({ deck: updated });
  } catch (error) {
    console.error("Update deck error:", error);
    return NextResponse.json(
      { error: "Не удалось обновить модуль" },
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
    const deckId = Number(id);
    if (!Number.isInteger(deckId) || deckId <= 0) {
      return NextResponse.json({ error: "Некорректный ID" }, { status: 400 });
    }

    const [deleted] = await db
      .delete(decks)
      .where(eq(decks.id, deckId))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Модуль не найден" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: deckId });
  } catch (error) {
    console.error("Delete deck error:", error);
    return NextResponse.json(
      { error: "Не удалось удалить модуль" },
      { status: 500 }
    );
  }
}
