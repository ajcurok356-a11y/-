import { NextResponse } from "next/server";
import { db, users } from "@/db";
import { eq } from "drizzle-orm";
import { requireUser, sanitizeUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser();
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
    }

    const body = await request.json();
    const updates: Partial<typeof users.$inferInsert> = {};

    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      updates.name = body.name.trim();
    }
    if (typeof body.university === "string" && body.university.trim()) {
      updates.university = body.university.trim();
    }
    if (typeof body.avatarEmoji === "string" && body.avatarEmoji.trim()) {
      updates.avatarEmoji = body.avatarEmoji.trim();
    }
    if (typeof body.dailyGoalXp === "number" && body.dailyGoalXp >= 30) {
      updates.dailyGoalXp = Math.min(500, Math.round(body.dailyGoalXp));
    }
    if (
      typeof body.preferredTrack === "string" &&
      ["kyrgyz", "english", "both"].includes(body.preferredTrack)
    ) {
      updates.preferredTrack = body.preferredTrack;
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, user.id))
      .returning();

    return NextResponse.json({ user: sanitizeUser(updated) });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { error: "Не удалось обновить профиль" },
      { status: 500 }
    );
  }
}
