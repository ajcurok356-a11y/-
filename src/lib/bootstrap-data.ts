import {
  db,
  users,
  decks,
  cards,
  quests,
  gameSessions,
  type Deck,
  type Card,
  type Quest,
} from "@/db";
import { asc, desc, eq } from "drizzle-orm";
import { getCurrentAuthContext, type SafeUser } from "@/lib/auth";

export interface LeaderboardStudent {
  id: number;
  name: string;
  university: string;
  avatarEmoji: string;
  xp: number;
  coins: number;
  streakDays: number;
  preferredTrack: string;
  gamesPlayed: number;
  avgAccuracy: number;
}

export interface RecentGameItem {
  id: number;
  userId: number;
  userName: string;
  userAvatar: string;
  deckId: number | null;
  deckTitle: string;
  gameMode: string;
  languageDirection: string;
  score: number;
  xpEarned: number;
  coinsEarned: number;
  accuracy: number;
  maxCombo: number;
  cardsReviewed: number;
  durationSeconds: number;
  createdAt: string;
}

export interface DemoAccountOption {
  id: number;
  name: string;
  email: string;
  university: string;
  avatarEmoji: string;
  xp: number;
  streakDays: number;
}

export interface BootstrapPayload {
  user: SafeUser | null;
  isAutoDemo: boolean;
  demoAccounts: DemoAccountOption[];
  decks: Deck[];
  cards: Card[];
  quests: Quest[];
  recentGames: RecentGameItem[];
  leaderboard: LeaderboardStudent[];
}

export async function getBootstrapPayload(): Promise<BootstrapPayload> {
  const { user, isAutoDemo } = await getCurrentAuthContext();

  const allUsers = await db.select().from(users).orderBy(desc(users.xp));

  const demoAccounts: DemoAccountOption[] = [];

  if (!user) {
    return {
      user: null,
      isAutoDemo: false,
      demoAccounts,
      decks: [],
      cards: [],
      quests: [],
      recentGames: [],
      leaderboard: [],
    };
  }

  const [allDecks, allCards, userQuests, allSessions] = await Promise.all([
    db.select().from(decks).orderBy(asc(decks.id)),
    db.select().from(cards).orderBy(asc(cards.id)),
    db
      .select()
      .from(quests)
      .where(eq(quests.userId, user.id))
      .orderBy(asc(quests.completed), desc(quests.id)),
    db
      .select()
      .from(gameSessions)
      .orderBy(desc(gameSessions.createdAt), desc(gameSessions.id))
      .limit(40),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const deckMap = new Map(allDecks.map((d) => [d.id, d]));

  const statsByUser = new Map<
    number,
    { count: number; totalAcc: number }
  >();
  for (const s of allSessions) {
    const prev = statsByUser.get(s.userId) ?? { count: 0, totalAcc: 0 };
    statsByUser.set(s.userId, {
      count: prev.count + 1,
      totalAcc: prev.totalAcc + s.accuracy,
    });
  }

  const leaderboard: LeaderboardStudent[] = allUsers.map((u) => {
    const st = statsByUser.get(u.id);
    return {
      id: u.id,
      name: u.name,
      university: u.university,
      avatarEmoji: u.avatarEmoji,
      xp: u.xp,
      coins: u.coins,
      streakDays: u.streakDays,
      preferredTrack: u.preferredTrack,
      gamesPlayed: st?.count ?? 0,
      avgAccuracy: st && st.count > 0 ? Math.round(st.totalAcc / st.count) : 88,
    };
  });

  const recentGames: RecentGameItem[] = allSessions.slice(0, 15).map((s) => {
    const u = userMap.get(s.userId);
    const d = s.deckId ? deckMap.get(s.deckId) : undefined;
    return {
      id: s.id,
      userId: s.userId,
      userName: u?.name ?? "Студент",
      userAvatar: u?.avatarEmoji ?? "🎓",
      deckId: s.deckId,
      deckTitle: d?.title ?? "Микс всех модулей",
      gameMode: s.gameMode,
      languageDirection: s.languageDirection,
      score: s.score,
      xpEarned: s.xpEarned,
      coinsEarned: s.coinsEarned,
      accuracy: s.accuracy,
      maxCombo: s.maxCombo,
      cardsReviewed: s.cardsReviewed,
      durationSeconds: s.durationSeconds,
      createdAt: s.createdAt.toISOString(),
    };
  });

  return {
    user,
    isAutoDemo,
    demoAccounts,
    decks: allDecks,
    cards: allCards,
    quests: userQuests,
    recentGames,
    leaderboard,
  };
}
