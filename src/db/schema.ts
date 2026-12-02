import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  university: text("university").notNull().default("АУЦА (AUCA)"),
  avatarEmoji: text("avatar_emoji").notNull().default("🦅"),
  xp: integer("xp").notNull().default(0),
  coins: integer("coins").notNull().default(50),
  streakDays: integer("streak_days").notNull().default(1),
  dailyGoalXp: integer("daily_goal_xp").notNull().default(120),
  preferredTrack: text("preferred_track").notNull().default("both"), // 'kyrgyz' | 'english' | 'both'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const decks = pgTable("decks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  languageTrack: text("language_track").notNull().default("bridge"), // 'kyrgyz' | 'english' | 'bridge'
  level: text("level").notNull().default("A1"), // 'A1' | 'A2' | 'B1' | 'B2'
  category: text("category").notNull().default("campus"), // 'campus' | 'daily' | 'tech' | 'travel' | 'culture'
  coverIcon: text("cover_icon").notNull().default("🏔️"),
  accentColor: text("accent_color").notNull().default("indigo"), // 'crimson' | 'indigo' | 'emerald' | 'amber' | 'violet'
  authorId: integer("author_id").references(() => users.id, {
    onDelete: "set null",
  }),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const cards = pgTable("cards", {
  id: serial("id").primaryKey(),
  deckId: integer("deck_id")
    .notNull()
    .references(() => decks.id, { onDelete: "cascade" }),
  kyrgyzText: text("kyrgyz_text").notNull(),
  kyrgyzTranslit: text("kyrgyz_translit").notNull().default(""),
  englishText: text("english_text").notNull(),
  russianMeaning: text("russian_meaning").notNull(),
  exampleSentence: text("example_sentence").notNull().default(""),
  partOfSpeech: text("part_of_speech").notNull().default("phrase"), // 'phrase' | 'noun' | 'verb' | 'idiom'
  difficulty: integer("difficulty").notNull().default(1), // 1 | 2 | 3
  masteryScore: integer("mastery_score").notNull().default(20), // 0..100
  timesPracticed: integer("times_practiced").notNull().default(0),
  isFavorite: boolean("is_favorite").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const quests = pgTable("quests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  targetLanguage: text("target_language").notNull().default("bridge"), // 'kyrgyz' | 'english' | 'bridge'
  gameMode: text("game_mode").notNull().default("any"), // 'any' | 'blitz_sprint' | 'memory_matrix' | 'sentence_forge' | 'quiz_battle'
  targetCount: integer("target_count").notNull().default(3),
  currentCount: integer("current_count").notNull().default(0),
  rewardXp: integer("reward_xp").notNull().default(60),
  rewardCoins: integer("reward_coins").notNull().default(20),
  completed: boolean("completed").notNull().default(false),
  dueDate: text("due_date").notNull().default("2026-05-30"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gameSessions = pgTable("game_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  deckId: integer("deck_id").references(() => decks.id, {
    onDelete: "set null",
  }),
  gameMode: text("game_mode").notNull(), // 'blitz_sprint' | 'memory_matrix' | 'sentence_forge' | 'quiz_battle'
  languageDirection: text("language_direction").notNull().default("ru_to_ky"), // 'ru_to_ky' | 'ru_to_en' | 'ky_to_en' | 'en_to_ky'
  score: integer("score").notNull().default(0),
  xpEarned: integer("xp_earned").notNull().default(0),
  coinsEarned: integer("coins_earned").notNull().default(0),
  accuracy: integer("accuracy").notNull().default(100),
  maxCombo: integer("max_combo").notNull().default(1),
  cardsReviewed: integer("cards_reviewed").notNull().default(0),
  durationSeconds: integer("duration_seconds").notNull().default(30),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Deck = typeof decks.$inferSelect;
export type NewDeck = typeof decks.$inferInsert;
export type Card = typeof cards.$inferSelect;
export type NewCard = typeof cards.$inferInsert;
export type Quest = typeof quests.$inferSelect;
export type NewQuest = typeof quests.$inferInsert;
export type GameSession = typeof gameSessions.$inferSelect;
export type NewGameSession = typeof gameSessions.$inferInsert;
