import { NextResponse } from "next/server";
import { db, decks } from "@/db";
import { asc } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export async function GET() {
  await ensureSeeded();
  const all = await db.select().from(decks).orderBy(asc(decks.id));
  return NextResponse.json({ decks: all });
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title ?? "").trim();
    const description =
      String(body.description ?? "").trim() ||
      "Авторский модуль для изучения кыргызского и английского языков.";
    const languageTrack = ["kyrgyz", "english", "bridge"].includes(
      body.languageTrack
    )
      ? body.languageTrack
      : "bridge";
    const level = ["A1", "A2", "B1", "B2"].includes(body.level)
      ? body.level
      : "A1";
    const category = ["campus", "daily", "tech", "travel", "culture"].includes(
      body.category
    )
      ? body.category
      : "campus";
    const coverIcon = String(body.coverIcon ?? "").trim() || "🏔️";
    const accentColor = [
      "crimson",
      "indigo",
      "emerald",
      "amber",
      "violet",
    ].includes(body.accentColor)
      ? body.accentColor
      : "indigo";

    if (!title) {
      return NextResponse.json(
        { error: "Введите название модуля" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(decks)
      .values({
        title,
        description,
        languageTrack,
        level,
        category,
        coverIcon,
        accentColor,
        authorId: user.id,
        isPublic: true,
      })
      .returning();

    return NextResponse.json({ deck: created }, { status: 201 });
  } catch (error) {
    console.error("Create deck error:", error);
    return NextResponse.json(
      { error: "Не удалось создать модуль" },
      { status: 500 }
    );
  }
}
