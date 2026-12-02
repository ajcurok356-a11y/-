import { NextResponse } from "next/server";
import { db, users } from "@/db";
import { eq } from "drizzle-orm";
import { ensureSeeded } from "@/db/seed";
import { verifyPassword } from "@/lib/password";
import { createSession, sanitizeUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();

    // Public deployments require a password; demo switching bypassed authentication.
    if (body.demoEmail && typeof body.demoEmail === "string") {
      return NextResponse.json(
        { error: "Войдите с email и паролем" },
        { status: 403 }
      );
    }

    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(body.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Введите email и пароль" },
        { status: 400 }
      );
    }

    const found = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (found.length === 0 || !verifyPassword(password, found[0].passwordHash)) {
      return NextResponse.json(
        { error: "Неверный email или пароль" },
        { status: 401 }
      );
    }

    await createSession(found[0].id);
    return NextResponse.json({ user: sanitizeUser(found[0]) });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Ошибка входа в систему" },
      { status: 500 }
    );
  }
}
