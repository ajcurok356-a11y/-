import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { db, users, sessions, type User } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { ensureSeeded } from "@/db/seed";

export const SESSION_COOKIE = "tiloyun_session";
export const LOGGED_OUT_COOKIE = "tiloyun_logged_out";

export type SafeUser = Omit<User, "passwordHash">;

export function sanitizeUser(user: User): SafeUser {
  const { passwordHash: _removed, ...rest } = user;
  void _removed;
  return rest;
}

export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id: token,
    userId,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  cookieStore.delete(LOGGED_OUT_COOKIE);

  return token;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.id, token));
  }
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.set(LOGGED_OUT_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function getCurrentAuthContext(): Promise<{
  user: SafeUser | null;
  isAutoDemo: boolean;
}> {
  await ensureSeeded();

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    const found = await db
      .select({
        user: users,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.id, token), gt(sessions.expiresAt, new Date())))
      .limit(1);

    if (found.length > 0) {
      return {
        user: sanitizeUser(found[0].user),
        isAutoDemo: false,
      };
    }
  }

  return { user: null, isAutoDemo: false };
}

export async function requireUser(): Promise<SafeUser | null> {
  const ctx = await getCurrentAuthContext();
  return ctx.user;
}
