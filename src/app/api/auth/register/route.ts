import { NextResponse } from "next/server";
import { db, users } from "@/db";
import { eq } from "drizzle-orm";
import { ensureSeeded, seedStarterQuestsForUser } from "@/db/seed";
import { hashPassword } from "@/lib/password";
import { createSession, sanitizeUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(body.password ?? "");
    const university =
      String(body.university ?? "").trim() || "АУЦА (AUCA)";
    const avatarEmoji = String(body.avatarEmoji ?? "").trim() || "🦅";
    const preferredTrack =
      String(body.preferredTrack ?? "").trim() || "both";

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Введите имя студента (минимум 2 символа)" },
        { status: 400 }
      );
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Введите корректный студенческий email" },
        { status: 400 }
      );
    }
    if (!password || password.length < 4) {
      return NextResponse.json(
        { error: "Пароль должен содержать минимум 4 символа" },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Студент с таким email уже зарегистрирован" },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);

    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        university,
        avatarEmoji,
        preferredTrack,
        xp: 120,
        coins: 100,
        streakDays: 1,
        dailyGoalXp: 120,
      })
      .returning();

    await seedStarterQuestsForUser(created.id);
    await createSession(created.id);

    return NextResponse.json({ user: sanitizeUser(created) }, { status: 201 });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Ошибка при регистрации аккаунта" },
      { status: 500 }
    );
  }
}
