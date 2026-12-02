import { NextResponse } from "next/server";
import { db, cards } from "@/db";
import { asc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export async function GET(request: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const deckIdParam = searchParams.get("deckId");

  if (deckIdParam) {
    const deckId = Number(deckIdParam);
    const filtered = await db
      .select()
      .from(cards)
      .where(eq(cards.deckId, deckId))
      .orderBy(asc(cards.id));
    return NextResponse.json({ cards: filtered });
  }

  const all = await db.select().from(cards).orderBy(asc(cards.id));
  return NextResponse.json({ cards: all });
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await request.json();
    const deckId = Number(body.deckId);
    const kyrgyzText = String(body.kyrgyzText ?? "").trim();
    const kyrgyzTranslit = String(body.kyrgyzTranslit ?? "").trim();
    const englishText = String(body.englishText ?? "").trim();
    const russianMeaning = String(body.russianMeaning ?? "").trim();
    const exampleSentence = String(body.exampleSentence ?? "").trim();
    const partOfSpeech = ["phrase", "noun", "verb", "idiom"].includes(
      body.partOfSpeech
    )
      ? body.partOfSpeech
      : "phrase";
    const difficulty =
      typeof body.difficulty === "number"
        ? Math.min(3, Math.max(1, Math.round(body.difficulty)))
        : 1;
    const isFavorite = Boolean(body.isFavorite);

    if (!Number.isInteger(deckId) || deckId <= 0) {
      return NextResponse.json(
        { error: "Выберите учебный модуль" },
        { status: 400 }
      );
    }
    if (!kyrgyzText || !englishText || !russianMeaning) {
      return NextResponse.json(
        {
          error:
            "Заполните перевод на кыргызском, английском и русском языках",
        },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(cards)
      .values({
        deckId,
        kyrgyzText,
        kyrgyzTranslit,
        englishText,
        russianMeaning,
        exampleSentence,
        partOfSpeech,
        difficulty,
        masteryScore: 25,
        timesPracticed: 0,
        isFavorite,
      })
      .returning();

    return NextResponse.json({ card: created }, { status: 201 });
  } catch (error) {
    console.error("Create card error:", error);
    return NextResponse.json(
      { error: "Не удалось создать карточку" },
      { status: 500 }
    );
  }
}
