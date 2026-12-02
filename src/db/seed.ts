import { db, users, decks, cards, quests, gameSessions } from "@/db";
import { count, sql } from "drizzle-orm";
import { hashPassword } from "@/lib/password";
import { randomBytes } from "node:crypto";

let seedPromise: Promise<void> | null = null;

async function ensureTablesExist() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      university TEXT NOT NULL DEFAULT 'АУЦА (AUCA)',
      avatar_emoji TEXT NOT NULL DEFAULT '🦅',
      xp INTEGER NOT NULL DEFAULT 0,
      coins INTEGER NOT NULL DEFAULT 50,
      streak_days INTEGER NOT NULL DEFAULT 1,
      daily_goal_xp INTEGER NOT NULL DEFAULT 120,
      preferred_track TEXT NOT NULL DEFAULT 'both',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS decks (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      language_track TEXT NOT NULL DEFAULT 'bridge',
      level TEXT NOT NULL DEFAULT 'A1',
      category TEXT NOT NULL DEFAULT 'campus',
      cover_icon TEXT NOT NULL DEFAULT '🏔️',
      accent_color TEXT NOT NULL DEFAULT 'indigo',
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      is_public BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS cards (
      id SERIAL PRIMARY KEY,
      deck_id INTEGER NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
      kyrgyz_text TEXT NOT NULL,
      kyrgyz_translit TEXT NOT NULL DEFAULT '',
      english_text TEXT NOT NULL,
      russian_meaning TEXT NOT NULL,
      example_sentence TEXT NOT NULL DEFAULT '',
      part_of_speech TEXT NOT NULL DEFAULT 'phrase',
      difficulty INTEGER NOT NULL DEFAULT 1,
      mastery_score INTEGER NOT NULL DEFAULT 20,
      times_practiced INTEGER NOT NULL DEFAULT 0,
      is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS quests (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      target_language TEXT NOT NULL DEFAULT 'bridge',
      game_mode TEXT NOT NULL DEFAULT 'any',
      target_count INTEGER NOT NULL DEFAULT 3,
      current_count INTEGER NOT NULL DEFAULT 0,
      reward_xp INTEGER NOT NULL DEFAULT 60,
      reward_coins INTEGER NOT NULL DEFAULT 20,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      due_date TEXT NOT NULL DEFAULT '2026-05-30',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS game_sessions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      deck_id INTEGER REFERENCES decks(id) ON DELETE SET NULL,
      game_mode TEXT NOT NULL,
      language_direction TEXT NOT NULL DEFAULT 'ru_to_ky',
      score INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      coins_earned INTEGER NOT NULL DEFAULT 0,
      accuracy INTEGER NOT NULL DEFAULT 100,
      max_combo INTEGER NOT NULL DEFAULT 1,
      cards_reviewed INTEGER NOT NULL DEFAULT 0,
      duration_seconds INTEGER NOT NULL DEFAULT 30,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);
}

export async function seedStarterQuestsForUser(userId: number) {
  await db.insert(quests).values([
    {
      userId,
      title: "Пройти 2 раунда Блиц-Спринта «Акыл Таймаш»",
      targetLanguage: "bridge",
      gameMode: "blitz_sprint",
      targetCount: 2,
      currentCount: 1,
      rewardXp: 80,
      rewardCoins: 25,
      completed: false,
      dueDate: "2026-05-25",
    },
    {
      userId,
      title: "Собрать 3 фразы в Конструкторе «Сөз Кура»",
      targetLanguage: "kyrgyz",
      gameMode: "sentence_forge",
      targetCount: 3,
      currentCount: 1,
      rewardXp: 90,
      rewardCoins: 30,
      completed: false,
      dueDate: "2026-05-28",
    },
    {
      userId,
      title: "Победить Босса Сессии в «Ала-Тоо Квест» (English + Кыргызча)",
      targetLanguage: "english",
      gameMode: "quiz_battle",
      targetCount: 1,
      currentCount: 0,
      rewardXp: 120,
      rewardCoins: 40,
      completed: false,
      dueDate: "2026-06-01",
    },
  ]);
}

async function runSeed() {
  await ensureTablesExist();

  const existing = await db.select({ value: count() }).from(users);
  if ((existing[0]?.value ?? 0) > 0) {
    return;
  }

  const defaultPass = hashPassword(randomBytes(32).toString("hex"));

  const insertedUsers = await db
    .insert(users)
    .values([
      {
        name: "Айгерим Асанова",
        email: "aigerim@auca.kg",
        passwordHash: defaultPass,
        university: "АУЦА (AUCA)",
        avatarEmoji: "🦅",
        xp: 1480,
        coins: 245,
        streakDays: 12,
        dailyGoalXp: 150,
        preferredTrack: "both",
      },
      {
        name: "Бектур Токтогулов",
        email: "bektur@manas.edu.kg",
        passwordHash: defaultPass,
        university: "КТУ «Манас»",
        avatarEmoji: "🏔️",
        xp: 1720,
        coins: 310,
        streakDays: 16,
        dailyGoalXp: 150,
        preferredTrack: "english",
      },
      {
        name: "Алина Ким",
        email: "alina@krsu.edu.kg",
        passwordHash: defaultPass,
        university: "КРСУ",
        avatarEmoji: "🐆",
        xp: 1290,
        coins: 185,
        streakDays: 8,
        dailyGoalXp: 120,
        preferredTrack: "kyrgyz",
      },
      {
        name: "Нурсултан Эсенов",
        email: "nursultan@knu.kg",
        passwordHash: defaultPass,
        university: "КНУ им. Ж. Баласагына",
        avatarEmoji: "🎓",
        xp: 1140,
        coins: 160,
        streakDays: 6,
        dailyGoalXp: 100,
        preferredTrack: "both",
      },
      {
        name: "Мээрим Садыкова",
        email: "meerim@oshsu.kg",
        passwordHash: defaultPass,
        university: "ОшГУ",
        avatarEmoji: "🌷",
        xp: 980,
        coins: 130,
        streakDays: 5,
        dailyGoalXp: 100,
        preferredTrack: "both",
      },
    ])
    .returning();

  const aigerim = insertedUsers[0];
  const bektur = insertedUsers[1];
  const alina = insertedUsers[2];
  const nursultan = insertedUsers[3];

  const insertedDecks = await db
    .insert(decks)
    .values([
      {
        title: "Студенческий кампус и сессия",
        description:
          "Живые фразы для университета, библиотеки, дедлайнов и защиты групповых проектов на кыргызском и английском.",
        languageTrack: "bridge",
        level: "A1",
        category: "campus",
        coverIcon: "🎓",
        accentColor: "indigo",
        authorId: aigerim.id,
        isPublic: true,
      },
      {
        title: "Живой Кыргызча: Кофейня и Друзья",
        description:
          "Повседневный разговорный кыргызский язык в Бишкеке: знакомство, заказ кофе, вежливые просьбы и встречи.",
        languageTrack: "kyrgyz",
        level: "A1",
        category: "daily",
        coverIcon: "☕",
        accentColor: "crimson",
        authorId: alina.id,
        isPublic: true,
      },
      {
        title: "English for Tech & Startups",
        description:
          "Современная IT-лексика на английском и кыргызском: собеседования, код-ревью, облачная архитектура и стартапы.",
        languageTrack: "english",
        level: "B1",
        category: "tech",
        coverIcon: "💻",
        accentColor: "emerald",
        authorId: aigerim.id,
        isPublic: true,
      },
      {
        title: "Путешествие: Ала-Тоо и Иссык-Куль",
        description:
          "Лексика для поездок в горы, походов, юрточных лагерей и общения с иностранными гостями Кыргызстана.",
        languageTrack: "bridge",
        level: "A2",
        category: "travel",
        coverIcon: "🏔️",
        accentColor: "amber",
        authorId: bektur.id,
        isPublic: true,
      },
      {
        title: "Academic English & IELTS Speaking",
        description:
          "Связки и академические выражения для эссе, дебатов, презентаций и сдачи международных экзаменов.",
        languageTrack: "english",
        level: "B2",
        category: "campus",
        coverIcon: "📚",
        accentColor: "violet",
        authorId: bektur.id,
        isPublic: true,
      },
      {
        title: "Кыргыз макалдары & English Idioms",
        description:
          "Мудрые кыргызские пословицы и их точные идиоматические аналоги в английском языке для яркой речи.",
        languageTrack: "kyrgyz",
        level: "B1",
        category: "culture",
        coverIcon: "🦅",
        accentColor: "crimson",
        authorId: nursultan.id,
        isPublic: true,
      },
    ])
    .returning();

  const [campusDeck, cafeDeck, techDeck, travelDeck, academicDeck, proverbsDeck] =
    insertedDecks;

  await db.insert(cards).values([
    // Deck 1: Campus
    {
      deckId: campusDeck.id,
      kyrgyzText: "Китепкана каякта жайгашкан?",
      kyrgyzTranslit: "kitepkana kayakta jaygashkan",
      englishText: "Where is the library located?",
      russianMeaning: "Где находится библиотека?",
      exampleSentence:
        "Кечиресиз, башкы китепкана каякта жайгашкан? — Excuse me, where is the main library located?",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 85,
      timesPracticed: 9,
      isFavorite: true,
    },
    {
      deckId: campusDeck.id,
      kyrgyzText: "Мен лекцияга шашып жатам",
      kyrgyzTranslit: "men lektsiyaga shashyp jatam",
      englishText: "I am hurrying to a lecture",
      russianMeaning: "Я спешу на лекцию",
      exampleSentence:
        "Азыр сүйлөшө албайм, мен лекцияга шашып жатам. — I can't talk right now, I am hurrying to a lecture.",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 70,
      timesPracticed: 6,
      isFavorite: false,
    },
    {
      deckId: campusDeck.id,
      kyrgyzText: "Стипендия жана окуу гранты",
      kyrgyzTranslit: "stipendiya jana okuu granty",
      englishText: "Scholarship and study grant",
      russianMeaning: "Стипендия и учебный грант",
      exampleSentence:
        "Ал эл аралык окуу грантын утуп алды! — She won an international study grant!",
      partOfSpeech: "noun",
      difficulty: 2,
      masteryScore: 65,
      timesPracticed: 5,
      isFavorite: true,
    },
    {
      deckId: campusDeck.id,
      kyrgyzText: "Сынакка даярдануу",
      kyrgyzTranslit: "synakka dayardanuu",
      englishText: "Preparing for an exam",
      russianMeaning: "Подготовка к экзамену",
      exampleSentence:
        "Биз биргелешип сынакка даярданып жатабыз. — We are preparing for the exam together.",
      partOfSpeech: "verb",
      difficulty: 1,
      masteryScore: 80,
      timesPracticed: 7,
      isFavorite: false,
    },
    {
      deckId: campusDeck.id,
      kyrgyzText: "Топтук долбоорду коргоо",
      kyrgyzTranslit: "toptuk dolboordu korgoo",
      englishText: "Defending a group project",
      russianMeaning: "Защита группового проекта",
      exampleSentence:
        "Эртең биз топтук долбоорду коргойбуз. — Tomorrow we are defending our group project.",
      partOfSpeech: "phrase",
      difficulty: 2,
      masteryScore: 55,
      timesPracticed: 4,
      isFavorite: false,
    },
    {
      deckId: campusDeck.id,
      kyrgyzText: "Ийгилик каалайм!",
      kyrgyzTranslit: "iygilik kaalaym",
      englishText: "I wish you success!",
      russianMeaning: "Желаю успехов!",
      exampleSentence:
        "Экзаменде сага чоң ийгилик каалайм! — I wish you great success on your exam!",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 95,
      timesPracticed: 12,
      isFavorite: true,
    },

    // Deck 2: Cafe & Everyday Kyrgyz
    {
      deckId: cafeDeck.id,
      kyrgyzText: "Саламатсызбы! Иштериңиз кандай?",
      kyrgyzTranslit: "salamatsyzby! ishteringiz kanday",
      englishText: "Hello! How are things going?",
      russianMeaning: "Здравствуйте! Как ваши дела?",
      exampleSentence:
        "Саламатсызбы, агай! Иштериңиз кандай? — Hello, professor! How are things going?",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 90,
      timesPracticed: 11,
      isFavorite: true,
    },
    {
      deckId: cafeDeck.id,
      kyrgyzText: "Мага бир чыны кофе бериңизчи",
      kyrgyzTranslit: "maga bir chyny kofe beringizchi",
      englishText: "Please give me a cup of coffee",
      russianMeaning: "Дайте мне, пожалуйста, чашку кофе",
      exampleSentence:
        "Саламатсызбы, мага бир чыны сүттүү кофе бериңизчи. — Hello, please give me a cup of coffee with milk.",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 75,
      timesPracticed: 8,
      isFavorite: true,
    },
    {
      deckId: cafeDeck.id,
      kyrgyzText: "Чоң рахмат, абдан даамдуу экен!",
      kyrgyzTranslit: "chong rakhmat, abdan daamduu eken",
      englishText: "Thank you so much, it is delicious!",
      russianMeaning: "Большое спасибо, очень вкусно!",
      exampleSentence:
        "Боорсок үчүн чоң рахмат, абдан даамдуу экен! — Thank you for the boorsok, it is so delicious!",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 85,
      timesPracticed: 9,
      isFavorite: false,
    },
    {
      deckId: cafeDeck.id,
      kyrgyzText: "Бош убактыңда эмне кыласың?",
      kyrgyzTranslit: "bosh ubaktyngda emne kylasyng",
      englishText: "What do you do in your free time?",
      russianMeaning: "Что ты делаешь в свободное время?",
      exampleSentence:
        "Сабактан кийин бош убактыңда эмне кыласың? — What do you do in your free time after classes?",
      partOfSpeech: "phrase",
      difficulty: 2,
      masteryScore: 60,
      timesPracticed: 5,
      isFavorite: false,
    },
    {
      deckId: cafeDeck.id,
      kyrgyzText: "Кечиресиз, сурасам болобу?",
      kyrgyzTranslit: "kechiresiz, surasam bolobu",
      englishText: "Excuse me, may I ask?",
      russianMeaning: "Извините, можно спросить?",
      exampleSentence:
        "Кечиресиз, бул орун бошпу, сурасам болобу? — Excuse me, may I ask if this seat is free?",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 70,
      timesPracticed: 6,
      isFavorite: false,
    },
    {
      deckId: cafeDeck.id,
      kyrgyzText: "Көрүшкөнчө, жакшы кал!",
      kyrgyzTranslit: "körüshkönchö, jakshy kal",
      englishText: "See you soon, take care!",
      russianMeaning: "До встречи, счастливо!",
      exampleSentence:
        "Эртең кампустан көрүшкөнчө, жакшы кал! — See you on campus tomorrow, take care!",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 88,
      timesPracticed: 10,
      isFavorite: false,
    },

    // Deck 3: Tech & Startups
    {
      deckId: techDeck.id,
      kyrgyzText: "Көйгөйдү чечүү",
      kyrgyzTranslit: "köygöydü chechüü",
      englishText: "To troubleshoot an issue",
      russianMeaning: "Устранить неполадку / решить проблему",
      exampleSentence:
        "Инженерлер сервердеги көйгөйдү тез чечишти. — Engineers quickly troubleshot the server issue.",
      partOfSpeech: "verb",
      difficulty: 2,
      masteryScore: 65,
      timesPracticed: 6,
      isFavorite: true,
    },
    {
      deckId: techDeck.id,
      kyrgyzText: "Маектешүүдөн ийгиликтүү өтүү",
      kyrgyzTranslit: "maekteshüüdön iygiliktüü ötüü",
      englishText: "To ace a job interview",
      russianMeaning: "Блестяще пройти собеседование",
      exampleSentence:
        "Даярдыктын аркасында ал маектешүүдөн ийгиликтүү өттү. — Thanks to preparation, she aced the job interview.",
      partOfSpeech: "phrase",
      difficulty: 2,
      masteryScore: 55,
      timesPracticed: 4,
      isFavorite: true,
    },
    {
      deckId: techDeck.id,
      kyrgyzText: "Мөөнөткө жетишүү",
      kyrgyzTranslit: "möönötkö jetishüü",
      englishText: "To meet the deadline",
      russianMeaning: "Уложиться в дедлайн",
      exampleSentence:
        "Команда релиздин мөөнөтүнө так жетишти. — The team met the release deadline right on time.",
      partOfSpeech: "phrase",
      difficulty: 2,
      masteryScore: 72,
      timesPracticed: 7,
      isFavorite: false,
    },
    {
      deckId: techDeck.id,
      kyrgyzText: "Булуттук эсептөөлөр",
      kyrgyzTranslit: "buluttuk eseptöölör",
      englishText: "Cloud computing",
      russianMeaning: "Облачные вычисления",
      exampleSentence:
        "Заманбап стартаптар булуттук эсептөөлөрдү колдонушат. — Modern startups rely on cloud computing.",
      partOfSpeech: "noun",
      difficulty: 2,
      masteryScore: 60,
      timesPracticed: 4,
      isFavorite: false,
    },
    {
      deckId: techDeck.id,
      kyrgyzText: "Кодду текшерүү",
      kyrgyzTranslit: "koddu teksherüü",
      englishText: "Peer code review",
      russianMeaning: "Код-ревью (проверка кода)",
      exampleSentence:
        "Ар бир өзгөртүү кодду текшерүүдөн өтөт. — Every pull request goes through peer code review.",
      partOfSpeech: "noun",
      difficulty: 1,
      masteryScore: 78,
      timesPracticed: 6,
      isFavorite: false,
    },
    {
      deckId: techDeck.id,
      kyrgyzText: "Алыстан кызматташуу",
      kyrgyzTranslit: "alystan kyzmattashuu",
      englishText: "Remote collaboration",
      russianMeaning: "Удалённое сотрудничество",
      exampleSentence:
        "Алыстан кызматташуу дүйнөлүк командаларды бириктирет. — Remote collaboration unites global teams.",
      partOfSpeech: "noun",
      difficulty: 2,
      masteryScore: 50,
      timesPracticed: 3,
      isFavorite: false,
    },

    // Deck 4: Travel Ala-Too & Issyk-Kul
    {
      deckId: travelDeck.id,
      kyrgyzText: "Бийик тоолор жана таза аба",
      kyrgyzTranslit: "biyik toolor jana taza aba",
      englishText: "High mountains and fresh air",
      russianMeaning: "Высокие горы и чистый воздух",
      exampleSentence:
        "Ала-Арчада бийик тоолор жана таза аба суктандырат. — High mountains and fresh air in Ala-Archa are breathtaking.",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 82,
      timesPracticed: 8,
      isFavorite: true,
    },
    {
      deckId: travelDeck.id,
      kyrgyzText: "Ысык-Көлдүн жээгинде",
      kyrgyzTranslit: "ysyk-köldün jeeginde",
      englishText: "On the shore of Issyk-Kul",
      russianMeaning: "На берегу Иссык-Куля",
      exampleSentence:
        "Жайында досторубуз менен Ысык-Көлдүн жээгинде эс алабыз. — In summer we relax with friends on the shore of Issyk-Kul.",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 88,
      timesPracticed: 9,
      isFavorite: false,
    },
    {
      deckId: travelDeck.id,
      kyrgyzText: "Жол кире канча турат?",
      kyrgyzTranslit: "jol kire kancha turat",
      englishText: "How much is the fare?",
      russianMeaning: "Сколько стоит проезд?",
      exampleSentence:
        "Караколго чейин жол кире канча турат? — How much is the fare to Karakol?",
      partOfSpeech: "phrase",
      difficulty: 1,
      masteryScore: 68,
      timesPracticed: 5,
      isFavorite: false,
    },
    {
      deckId: travelDeck.id,
      kyrgyzText: "Боз үй тигүү",
      kyrgyzTranslit: "boz üy tigüü",
      englishText: "To pitch a traditional yurt",
      russianMeaning: "Установить традиционную юрту",
      exampleSentence:
        "Жайлоодо биз чогуу боз үй тигүүнү үйрөндүк. — On the summer pasture we learned how to pitch a traditional yurt.",
      partOfSpeech: "verb",
      difficulty: 2,
      masteryScore: 52,
      timesPracticed: 4,
      isFavorite: true,
    },
    {
      deckId: travelDeck.id,
      kyrgyzText: "Күн чыгышын тосуу",
      kyrgyzTranslit: "kün chygyshyn tosuu",
      englishText: "To watch the sunrise",
      russianMeaning: "Встречать рассвет",
      exampleSentence:
        "Соң-Көлдө таң эрте күн чыгышын тостук. — At Song-Kul we woke up early to watch the sunrise.",
      partOfSpeech: "phrase",
      difficulty: 2,
      masteryScore: 48,
      timesPracticed: 3,
      isFavorite: false,
    },
    {
      deckId: travelDeck.id,
      kyrgyzText: "Саякат дүйнө таанымды кеңейтет",
      kyrgyzTranslit: "sayakat düynö taanymdy kengeytet",
      englishText: "Travel broadens horizons",
      russianMeaning: "Путешествия расширяют кругозор",
      exampleSentence:
        "Ар бир жаңы саякат дүйнө таанымды кеңейтет. — Every new journey broadens your horizons.",
      partOfSpeech: "phrase",
      difficulty: 3,
      masteryScore: 42,
      timesPracticed: 2,
      isFavorite: false,
    },

    // Deck 5: Academic English & IELTS
    {
      deckId: academicDeck.id,
      kyrgyzText: "Далилдүү аргумент",
      kyrgyzTranslit: "dalildüü argument",
      englishText: "Compelling evidence",
      russianMeaning: "Убедительное доказательство",
      exampleSentence:
        "Автор абдан далилдүү аргумент келтирди. — The author presented compelling evidence.",
      partOfSpeech: "noun",
      difficulty: 3,
      masteryScore: 58,
      timesPracticed: 4,
      isFavorite: false,
    },
    {
      deckId: academicDeck.id,
      kyrgyzText: "Кыскача жыйынтыктоо",
      kyrgyzTranslit: "kyskacha jyyyntyktoo",
      englishText: "To sum up briefly",
      russianMeaning: "Подводя краткий итог",
      exampleSentence:
        "Баяндаманы кыскача жыйынтыктай кетели. — Let us sum up the presentation briefly.",
      partOfSpeech: "phrase",
      difficulty: 2,
      masteryScore: 64,
      timesPracticed: 5,
      isFavorite: false,
    },
    {
      deckId: academicDeck.id,
      kyrgyzText: "Экинчи жагынан алганда",
      kyrgyzTranslit: "ekinchi jagynan alganda",
      englishText: "On the other hand",
      russianMeaning: "С другой стороны",
      exampleSentence:
        "Экинчи жагынан алганда, бул ыкма убакытты үнөмдөйт. — On the other hand, this method saves time.",
      partOfSpeech: "phrase",
      difficulty: 2,
      masteryScore: 76,
      timesPracticed: 7,
      isFavorite: true,
    },
    {
      deckId: academicDeck.id,
      kyrgyzText: "Изилдөө жүргүзүү",
      kyrgyzTranslit: "izildöö jürgüzüü",
      englishText: "To conduct research",
      russianMeaning: "Проводить исследование",
      exampleSentence:
        "Студенттер экология боюнча изилдөө жүргүзүштү. — Students conducted research on ecology.",
      partOfSpeech: "verb",
      difficulty: 2,
      masteryScore: 68,
      timesPracticed: 5,
      isFavorite: false,
    },
    {
      deckId: academicDeck.id,
      kyrgyzText: "Критикалык ой жүгүртүү",
      kyrgyzTranslit: "kritikalyk oy jügürtüü",
      englishText: "Critical thinking skills",
      russianMeaning: "Навыки критического мышления",
      exampleSentence:
        "Университет критикалык ой жүгүртүүнү өнүктүрөт. — University develops critical thinking skills.",
      partOfSpeech: "noun",
      difficulty: 2,
      masteryScore: 74,
      timesPracticed: 6,
      isFavorite: false,
    },
    {
      deckId: academicDeck.id,
      kyrgyzText: "Туруктуу өнүгүү",
      kyrgyzTranslit: "turuktuu önügüü",
      englishText: "Sustainable development",
      russianMeaning: "Устойчивое развитие",
      exampleSentence:
        "Жашыл экономика — туруктуу өнүгүүнүн негизи. — Green economy is the foundation of sustainable development.",
      partOfSpeech: "noun",
      difficulty: 3,
      masteryScore: 46,
      timesPracticed: 3,
      isFavorite: false,
    },

    // Deck 6: Proverbs & Idioms
    {
      deckId: proverbsDeck.id,
      kyrgyzText: "Билим — түгөнбөс кенч",
      kyrgyzTranslit: "bilim — tügönbös kench",
      englishText: "Knowledge is an endless treasure",
      russianMeaning: "Знание — неиссякаемое сокровище",
      exampleSentence:
        "Кыргыз элинде айтылат: «Билим — түгөнбөс кенч». — As the Kyrgyz proverb goes: Knowledge is an endless treasure.",
      partOfSpeech: "idiom",
      difficulty: 2,
      masteryScore: 84,
      timesPracticed: 8,
      isFavorite: true,
    },
    {
      deckId: proverbsDeck.id,
      kyrgyzText: "Ырыс алды — ынтымак",
      kyrgyzTranslit: "yrys aldy — yntymak",
      englishText: "Unity is the root of prosperity",
      russianMeaning: "Начало счастья — согласие и единство",
      exampleSentence:
        "Командада ырыс алды — ынтымак экенин унутпайлы. — Let's remember that unity is the root of prosperity.",
      partOfSpeech: "idiom",
      difficulty: 2,
      masteryScore: 72,
      timesPracticed: 6,
      isFavorite: false,
    },
    {
      deckId: proverbsDeck.id,
      kyrgyzText: "Аракет кылсаң — берекет",
      kyrgyzTranslit: "araket kylsang — bereket",
      englishText: "Hard work brings abundance",
      russianMeaning: "Будешь стараться — будет и результат",
      exampleSentence:
        "Күн сайын окусаң, аракет кылсаң — берекет! — Study every day: hard work brings abundance!",
      partOfSpeech: "idiom",
      difficulty: 2,
      masteryScore: 78,
      timesPracticed: 7,
      isFavorite: true,
    },
    {
      deckId: proverbsDeck.id,
      kyrgyzText: "Көп түкүрсө — көл болот",
      kyrgyzTranslit: "köp tükürsö — köl bolot",
      englishText: "Many hands make light work",
      russianMeaning: "Вместе мы сила (с миру по нитке)",
      exampleSentence:
        "Волонтёрдук акцияда көп түкүрсө — көл болот деген чын. — In volunteering, many hands truly make light work.",
      partOfSpeech: "idiom",
      difficulty: 3,
      masteryScore: 54,
      timesPracticed: 4,
      isFavorite: false,
    },
    {
      deckId: proverbsDeck.id,
      kyrgyzText: "Тил — жүрөктүн ачкычы",
      kyrgyzTranslit: "til — jüröktün achkychy",
      englishText: "Language is the key to the heart",
      russianMeaning: "Язык — ключ к сердцу",
      exampleSentence:
        "Жаңы элди таанууда тил — жүрөктүн ачкычы. — When meeting a culture, language is the key to the heart.",
      partOfSpeech: "idiom",
      difficulty: 1,
      masteryScore: 92,
      timesPracticed: 10,
      isFavorite: true,
    },
    {
      deckId: proverbsDeck.id,
      kyrgyzText: "Сабырдын түбү — сары алтын",
      kyrgyzTranslit: "sabyrdyn tübü — sary altyn",
      englishText: "Patience brings pure gold",
      russianMeaning: "Корень терпения — чистое золото",
      exampleSentence:
        "Тил үйрөнүүдө шашпа: сабырдын түбү — сары алтын. — Don't rush in language learning: patience brings pure gold.",
      partOfSpeech: "idiom",
      difficulty: 2,
      masteryScore: 62,
      timesPracticed: 5,
      isFavorite: false,
    },
  ]);

  // Seed quests for primary demo student Aigerim and other students
  await db.insert(quests).values([
    {
      userId: aigerim.id,
      title: "Пройти 3 Блиц-Спринта «Акыл Таймаш» без потери комбо",
      targetLanguage: "bridge",
      gameMode: "blitz_sprint",
      targetCount: 3,
      currentCount: 2,
      rewardXp: 90,
      rewardCoins: 30,
      completed: false,
      dueDate: "2026-05-22",
    },
    {
      userId: aigerim.id,
      title: "Собрать 2 раунда фраз в Конструкторе «Сөз Кура» (Кыргызча)",
      targetLanguage: "kyrgyz",
      gameMode: "sentence_forge",
      targetCount: 2,
      currentCount: 1,
      rewardXp: 80,
      rewardCoins: 25,
      completed: false,
      dueDate: "2026-05-24",
    },
    {
      userId: aigerim.id,
      title: "Одолеть Дракона Сессии в «Ала-Тоо Квест» по IT English",
      targetLanguage: "english",
      gameMode: "quiz_battle",
      targetCount: 2,
      currentCount: 0,
      rewardXp: 120,
      rewardCoins: 45,
      completed: false,
      dueDate: "2026-05-27",
    },
    {
      userId: aigerim.id,
      title: "Открыть все пары в «Тумар Мемори» за 45 секунд",
      targetLanguage: "bridge",
      gameMode: "memory_matrix",
      targetCount: 1,
      currentCount: 1,
      rewardXp: 70,
      rewardCoins: 20,
      completed: true,
      dueDate: "2026-05-18",
    },
  ]);

  await seedStarterQuestsForUser(bektur.id);
  await seedStarterQuestsForUser(alina.id);

  // Seed realistic game sessions
  await db.insert(gameSessions).values([
    {
      userId: aigerim.id,
      deckId: campusDeck.id,
      gameMode: "blitz_sprint",
      languageDirection: "ky_to_en",
      score: 640,
      xpEarned: 65,
      coinsEarned: 18,
      accuracy: 92,
      maxCombo: 7,
      cardsReviewed: 10,
      durationSeconds: 45,
    },
    {
      userId: aigerim.id,
      deckId: cafeDeck.id,
      gameMode: "memory_matrix",
      languageDirection: "ru_to_ky",
      score: 520,
      xpEarned: 55,
      coinsEarned: 15,
      accuracy: 88,
      maxCombo: 5,
      cardsReviewed: 6,
      durationSeconds: 38,
    },
    {
      userId: aigerim.id,
      deckId: techDeck.id,
      gameMode: "quiz_battle",
      languageDirection: "ru_to_en",
      score: 780,
      xpEarned: 85,
      coinsEarned: 24,
      accuracy: 100,
      maxCombo: 6,
      cardsReviewed: 6,
      durationSeconds: 52,
    },
    {
      userId: bektur.id,
      deckId: academicDeck.id,
      gameMode: "quiz_battle",
      languageDirection: "ky_to_en",
      score: 840,
      xpEarned: 95,
      coinsEarned: 28,
      accuracy: 96,
      maxCombo: 8,
      cardsReviewed: 8,
      durationSeconds: 49,
    },
    {
      userId: alina.id,
      deckId: cafeDeck.id,
      gameMode: "sentence_forge",
      languageDirection: "ru_to_ky",
      score: 590,
      xpEarned: 60,
      coinsEarned: 16,
      accuracy: 90,
      maxCombo: 5,
      cardsReviewed: 5,
      durationSeconds: 61,
    },
  ]);
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
