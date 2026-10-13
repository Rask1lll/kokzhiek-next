import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

type Json = Record<string, unknown>;

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const schools = pgTable("schools", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  created_at: createdAt(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password_hash: text("password_hash").notNull(),
  role: text("role").notNull(),
  school_id: integer("school_id").references(() => schools.id, { onDelete: "set null" }),
  publisher_id: integer("publisher_id"),
  email_verified_at: timestamp("email_verified_at", { withTimezone: true }),
  created_at: createdAt(),
  updated_at: updatedAt(),
});

export const tokens = pgTable(
  "tokens",
  {
    hash: text("hash").primaryKey(),
    user_id: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
    created_at: createdAt(),
  },
  (t) => [index("tokens_user_idx").on(t.user_id)],
);

export const passwordResets = pgTable("password_resets", {
  user_id: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  code_hash: text("code_hash").notNull(),
  attempts: integer("attempts").notNull().default(0),
  token_hash: text("token_hash"),
  expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const activationKeys = pgTable(
  "activation_keys",
  {
    id: serial("id").primaryKey(),
    key: text("key").notNull().unique(),
    role_type: text("role_type").notNull(),
    school_id: integer("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    used_by: integer("used_by").references(() => users.id, { onDelete: "set null" }),
    used_at: timestamp("used_at", { withTimezone: true }),
    expires_at: timestamp("expires_at", { withTimezone: true }),
    created_at: createdAt(),
  },
  (t) => [index("activation_keys_school_idx").on(t.school_id)],
);

export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  data: jsonb("data").$type<Json>().notNull(),
});

export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  alias: text("alias").notNull().unique(),
  name_ru: text("name_ru").notNull(),
  name_kz: text("name_kz").notNull(),
  name_en: text("name_en").notNull(),
});

export const books = pgTable(
  "books",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    language: text("language").notNull().default("kk"),
    status: text("status").notNull().default("draft"),
    rejection_reason: text("rejection_reason"),
    subject_id: integer("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    grade_id: integer("grade_id"),
    cover_image_url: text("cover_image_url"),
    settings: jsonb("settings").$type<Json>().notNull().default({}),
    isbn: text("isbn"),
    year: integer("year"),
    edition: text("edition"),
    created_by: integer("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    updated_by: integer("updated_by").references(() => users.id, { onDelete: "set null" }),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("books_created_by_idx").on(t.created_by), index("books_status_idx").on(t.status)],
);

export const bookCollaborators = pgTable(
  "book_collaborators",
  {
    book_id: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    user_id: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.book_id, t.user_id] }), index("collaborators_user_idx").on(t.user_id)],
);

export const sections = pgTable(
  "sections",
  {
    id: serial("id").primaryKey(),
    book_id: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    order: integer("order").notNull(),
  },
  (t) => [index("sections_book_idx").on(t.book_id)],
);

export const chapters = pgTable(
  "chapters",
  {
    id: serial("id").primaryKey(),
    book_id: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    section_id: integer("section_id").references(() => sections.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    order: integer("order").notNull(),
  },
  (t) => [index("chapters_book_idx").on(t.book_id), index("chapters_section_idx").on(t.section_id)],
);

export const blocks = pgTable(
  "blocks",
  {
    id: serial("id").primaryKey(),
    chapter_id: integer("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    layout_type: text("layout_type").notNull(),
    style: jsonb("style").$type<Json>().notNull().default({}),
    order: integer("order").notNull(),
  },
  (t) => [index("blocks_chapter_idx").on(t.chapter_id)],
);

export const widgets = pgTable(
  "widgets",
  {
    id: serial("id").primaryKey(),
    block_id: integer("block_id")
      .notNull()
      .references(() => blocks.id, { onDelete: "cascade" }),
    parent_id: integer("parent_id").references((): AnyPgColumn => widgets.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    row: integer("row").notNull().default(0),
    column: integer("column").notNull().default(0),
    data: jsonb("data").$type<Json>().notNull().default({}),
  },
  (t) => [index("widgets_block_idx").on(t.block_id), index("widgets_parent_idx").on(t.parent_id)],
);

export const questions = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
    widget_id: integer("widget_id")
      .notNull()
      .references(() => widgets.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    body: text("body").notNull().default(""),
    data: jsonb("data").$type<Json>().notNull().default({}),
    points: integer("points").notNull().default(1),
    order: integer("order").notNull().default(0),
    image_url: text("image_url"),
    sign_url: text("sign_url"),
  },
  (t) => [index("questions_widget_idx").on(t.widget_id)],
);

export const questionOptions = pgTable(
  "question_options",
  {
    id: serial("id").primaryKey(),
    question_id: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    body: text("body").notNull().default(""),
    image_url: text("image_url"),
    is_correct: boolean("is_correct").notNull().default(false),
    match_id: text("match_id"),
    group: text("group"),
    order: integer("order").notNull().default(0),
  },
  (t) => [index("question_options_question_idx").on(t.question_id)],
);

export const attempts = pgTable(
  "attempts",
  {
    id: serial("id").primaryKey(),
    widget_id: integer("widget_id")
      .notNull()
      .references(() => widgets.id, { onDelete: "cascade" }),
    user_id: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    attempt_number: integer("attempt_number").notNull(),
    status: text("status").notNull().default("in_progress"),
    score: integer("score"),
    max_score: integer("max_score"),
    started_at: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finished_at: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("attempts_unique").on(t.widget_id, t.user_id, t.attempt_number)],
);

export const attemptAnswers = pgTable(
  "attempt_answers",
  {
    attempt_id: integer("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    question_id: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    data: jsonb("data").$type<Json>().notNull(),
    is_correct: boolean("is_correct").notNull(),
    points_earned: integer("points_earned").notNull(),
    answered_at: timestamp("answered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.attempt_id, t.question_id] })],
);

export const glossaryWords = pgTable(
  "glossary_words",
  {
    id: serial("id").primaryKey(),
    book_id: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    word: text("word").notNull(),
    translation: text("translation").notNull(),
    language: text("language"),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("glossary_book_idx").on(t.book_id)],
);

export const historySessions = pgTable(
  "history_sessions",
  {
    id: serial("id").primaryKey(),
    book_id: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    user_id: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("history_sessions_book_idx").on(t.book_id)],
);

export const historyEvents = pgTable(
  "history_events",
  {
    id: serial("id").primaryKey(),
    session_id: integer("session_id")
      .notNull()
      .references(() => historySessions.id, { onDelete: "cascade" }),
    book_id: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    user_id: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    event_type: text("event_type").notNull(),
    entity: text("entity").notNull(),
    // Название того, что меняли: "Глава 1", слово глоссария и т.п.
    label: text("label").notNull().default(""),
    // Состояние книги сразу после события - из него делается откат
    snapshot: jsonb("snapshot").$type<Json>().notNull(),
    created_at: createdAt(),
    updated_at: updatedAt(),
  },
  (t) => [index("history_events_book_idx").on(t.book_id), index("history_events_session_idx").on(t.session_id)],
);
