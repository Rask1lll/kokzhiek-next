import { and, asc, desc, eq, inArray, ne, or } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { contains, db, lower } from "../db/index.js";
import { bookCollaborators, books, chapters, glossaryWords, sections, subjects, users } from "../db/schema.js";
import { BOOK_STATUSES, GRADE_IDS, type BookStatus } from "../lib/constants.js";
import { receiveFile, requireFile, toStored } from "../lib/files.js";
import { AppError, fieldError, idParam, notFound, ok, parse } from "../lib/http.js";
import { gradeOut, localeOf, t } from "../lib/i18n.js";
import { email, id, optionalQuery, orderList, position, title } from "../lib/schemas.js";
import { accessBook, accessChapter, accessSection } from "../services/access.js";
import { requireRole, type User } from "../services/auth.js";
import {
  bookOut,
  booksOut,
  bookWithContent,
  chapterOut,
  checkBooksLimit,
  checkChaptersLimit,
  nextChapterOrder,
  nextTopOrder,
  sectionsOf,
} from "../services/books.js";
import { recordChange, recordChangeTx } from "../services/history.js";
import { copySnapshot, takeSnapshot } from "../services/snapshot.js";

export const booksRouter = Router();

const author = requireRole("author");
const language = z.string().trim().min(2).max(10);
const bookSettings = z.object({
  author: z.string().trim().max(255).optional(),
  difficulty: z.union([z.string().max(50), z.number()]).optional(),
});

async function checkSubject(subjectId: number | null | undefined) {
  if (!subjectId) return;
  const [subject] = await db.select().from(subjects).where(eq(subjects.id, subjectId));
  if (!subject) throw fieldError("subject_id", "v_invalid");
}

// ---------- Справочники ----------

booksRouter.get("/subjects", async (_req, res) => ok(res, await db.select().from(subjects).orderBy(asc(subjects.id))));
booksRouter.get("/grades", (req, res) => ok(res, GRADE_IDS.map((g) => gradeOut(g, localeOf(req)))));

// ---------- Книги ----------

/** Какие книги человек видит в списке. */
function visibleBooks(user: User) {
  if (user.role === "admin") return undefined;
  const shared = db
    .select({ id: bookCollaborators.book_id })
    .from(bookCollaborators)
    .where(eq(bookCollaborators.user_id, user.id));
  return or(
    eq(books.status, "published"),
    user.role === "author" ? eq(books.created_by, user.id) : undefined,
    user.role === "moderator" ? ne(books.status, "draft") : undefined,
    inArray(books.id, shared),
  );
}

booksRouter.get("/books", async (req, res) => {
  const query = parse(
    z.object({
      search: optionalQuery(z.string().trim().max(255)),
      grade_id: optionalQuery(z.coerce.number().int()),
      subject_id: optionalQuery(z.coerce.number().int()),
      status: optionalQuery(z.enum(BOOK_STATUSES)),
      sort_by: optionalQuery(z.enum(["recent", "title"])),
      sort_order: optionalQuery(z.enum(["asc", "desc"])),
    }),
    req.query,
  );
  const column = query.sort_by === "title" ? lower(books.title) : books.created_at;
  const direction = (query.sort_order ?? (query.sort_by === "title" ? "asc" : "desc")) === "asc" ? asc : desc;
  const rows = await db
    .select()
    .from(books)
    .where(
      and(
        visibleBooks(req.user),
        query.search ? or(contains(books.title, query.search), contains(books.description, query.search)) : undefined,
        query.grade_id ? eq(books.grade_id, query.grade_id) : undefined,
        query.subject_id ? eq(books.subject_id, query.subject_id) : undefined,
        query.status && eq(books.status, query.status),
      ),
    )
    .orderBy(direction(column), direction(books.id));
  ok(res, await booksOut(rows, localeOf(req)));
});

booksRouter.post("/books", author, async (req, res) => {
  await checkBooksLimit(req.user.id);
  const cover = await receiveFile(req, res, "cover", "image");
  // Поля приходят из multipart, то есть строками
  const body = parse(
    z.object({
      title,
      description: z.string().trim().max(5000).optional(),
      language: language.default("kk"),
      grade_id: optionalQuery(z.coerce.number().int().min(1).max(12)),
      subject_id: optionalQuery(z.coerce.number().int().positive()),
      isbn: z.string().trim().max(50).optional(),
    }),
    req.body,
  );
  await checkSubject(body.subject_id);
  const [book] = await db
    .insert(books)
    .values({ ...body, cover_image_url: cover, created_by: req.user.id })
    .returning();
  await recordChange(req.user, book!.id, { type: "book_created", entity: "book" });
  ok(res, await bookWithContent(book!.id, localeOf(req)), 201);
});

booksRouter.get("/books/:id", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, await bookWithContent(book.id, localeOf(req)));
});

booksRouter.put("/books/:id", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const body = parse(
    z.object({
      title: title.optional(),
      description: z.string().trim().max(5000).nullish(),
      cover_image_url: z.string().max(2000).nullish(),
      language: language.optional(),
      subject_id: id.nullish(),
      grade_id: z.number().int().min(1).max(12).nullish(),
      isbn: z.string().trim().max(50).nullish(),
      year: z.number().int().min(1000).max(3000).nullish(),
      edition: z.string().trim().max(255).nullish(),
      settings: bookSettings.optional(),
    }),
    req.body,
  );
  await checkSubject(body.subject_id);
  await db
    .update(books)
    .set({
      ...body,
      cover_image_url: toStored(body.cover_image_url),
      settings: body.settings && { ...book.settings, ...body.settings },
      updated_by: req.user.id,
    })
    .where(eq(books.id, book.id));
  await recordChange(req.user, book.id, { type: "book_updated", entity: "book", merge: true });
  ok(res, await bookWithContent(book.id, localeOf(req)));
});

booksRouter.delete("/books/:id", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "own");
  await db.delete(books).where(eq(books.id, book.id));
  ok(res);
});

booksRouter.post("/books/:id/cover", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const cover = await requireFile(req, res, "cover", "image");
  await db.update(books).set({ cover_image_url: cover }).where(eq(books.id, book.id));
  await recordChange(req.user, book.id, { type: "cover_updated", entity: "cover", merge: true });
  ok(res, await bookOut(book.id, localeOf(req)));
});

booksRouter.delete("/books/:id/cover", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await db.update(books).set({ cover_image_url: null }).where(eq(books.id, book.id));
  await recordChange(req.user, book.id, { type: "cover_updated", entity: "cover", merge: true });
  ok(res, await bookOut(book.id, localeOf(req)));
});

/** Кто и куда может переводить книгу. Отклонение модератором - это pending -> draft с причиной. */
const EDITOR_MOVES: Partial<Record<BookStatus, BookStatus[]>> = {
  draft: ["pending"],
  pending: ["draft"],
  published: ["archived"],
  archived: ["draft"],
};
const MODERATOR_MOVES: Partial<Record<BookStatus, BookStatus[]>> = {
  pending: ["published", "draft"],
  published: ["draft", "archived"],
  archived: ["published", "draft"],
};

booksRouter.patch("/books/:id/status", async (req, res) => {
  const { status, reason } = parse(
    z.object({ status: z.enum(BOOK_STATUSES), reason: z.string().trim().max(2000).optional() }),
    req.body,
  );
  const moderates = req.user.role === "moderator" || req.user.role === "admin";
  const book = await accessBook(req.user, idParam(req), moderates ? "view" : "edit");
  const from = book.status as BookStatus;
  if (!(moderates ? MODERATOR_MOVES : EDITOR_MOVES)[from]?.includes(status)) {
    throw new AppError(422, "status_forbidden");
  }
  const rejected = moderates && from === "pending" && status === "draft";
  if (rejected && !reason) throw fieldError("reason", "reason_required");
  const [updated] = await db
    .update(books)
    .set({ status, rejection_reason: rejected ? reason : null })
    .where(and(eq(books.id, book.id), eq(books.status, from)))
    .returning();
  // Пока мы проверяли, статус успел сменить кто-то другой
  if (!updated) throw new AppError(422, "status_forbidden");
  await recordChange(req.user, book.id, { type: "status_changed", entity: "status", label: status });
  ok(res, await bookOut(book.id, localeOf(req)));
});

booksRouter.post("/books/:id/duplicate", author, async (req, res) => {
  const source = await accessBook(req.user, idParam(req), "view");
  const body = parse(z.object({ title: title.optional() }), req.body);
  await checkBooksLimit(req.user.id);
  const newId = await db.transaction(async (tx) => {
    const snapshot = await takeSnapshot(tx, source.id);
    const [copy] = await tx
      .insert(books)
      .values({
        ...snapshot.book,
        title: body.title ?? t(localeOf(req), "copy_title", { title: source.title }).slice(0, 255),
        created_by: req.user.id,
      })
      .returning();
    await copySnapshot(tx, copy!.id, snapshot);
    await recordChangeTx(tx, req.user, copy!.id, { type: "book_created", entity: "book" });
    return copy!.id;
  });
  ok(res, await bookWithContent(newId, localeOf(req)), 201);
});

// ---------- Соавторы ----------

booksRouter.get("/books/:id/collaborators", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, (await bookOut(book.id, localeOf(req))).collaborators);
});

booksRouter.post("/books/:id/collaborators", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "own");
  const body = parse(z.object({ email }), req.body);
  const [user] = await db.select().from(users).where(eq(users.email, body.email));
  if (!user) throw fieldError("email", "collaborator_missing");
  if (user.role !== "author") throw fieldError("email", "collaborator_not_author");
  const [added] =
    user.id === book.created_by
      ? []
      : await db.insert(bookCollaborators).values({ book_id: book.id, user_id: user.id }).onConflictDoNothing().returning();
  if (!added) throw fieldError("email", "collaborator_exists");
  ok(res, { id: user.id, name: user.name, email: user.email }, 201);
});

booksRouter.delete("/books/:id/collaborators/:userId", async (req, res) => {
  const userId = idParam(req, "userId");
  // Соавтор может выйти из книги сам
  const book = await accessBook(req.user, idParam(req), userId === req.user.id ? "edit" : "own");
  const [removed] = await db
    .delete(bookCollaborators)
    .where(and(eq(bookCollaborators.book_id, book.id), eq(bookCollaborators.user_id, userId)))
    .returning();
  if (!removed) throw notFound();
  ok(res);
});

// ---------- Глоссарий ----------

const wordOut = (w: typeof glossaryWords.$inferSelect) => ({
  id: String(w.id),
  word: w.word,
  translation: w.translation,
  language: w.language ?? undefined,
  created_at: w.created_at,
  updated_at: w.updated_at,
});
const wordText = z.string().trim().min(1).max(1000);

booksRouter.get("/books/:id/glossary", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  const rows = await db
    .select()
    .from(glossaryWords)
    .where(eq(glossaryWords.book_id, book.id))
    .orderBy(asc(glossaryWords.id));
  ok(res, rows.map(wordOut));
});

booksRouter.get("/books/:id/glossary/:wordId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  const [word] = await db
    .select()
    .from(glossaryWords)
    .where(and(eq(glossaryWords.id, idParam(req, "wordId")), eq(glossaryWords.book_id, book.id)));
  if (!word) throw notFound();
  ok(res, wordOut(word));
});

booksRouter.post("/books/:id/glossary", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const body = parse(
    z.object({ word: wordText, translation: wordText, language: z.string().trim().max(10).nullish() }),
    req.body,
  );
  const [word] = await db.insert(glossaryWords).values({ ...body, book_id: book.id }).returning();
  await recordChange(req.user, book.id, { type: "glossary_updated", entity: `word:${word!.id}`, label: word!.word });
  ok(res, wordOut(word!), 201);
});

booksRouter.put("/books/:id/glossary/:wordId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const body = parse(
    z.object({
      word: wordText.optional(),
      translation: wordText.optional(),
      language: z.string().trim().max(10).nullish(),
    }),
    req.body,
  );
  const [word] = await db
    .update(glossaryWords)
    .set({ ...body, updated_at: new Date() })
    .where(and(eq(glossaryWords.id, idParam(req, "wordId")), eq(glossaryWords.book_id, book.id)))
    .returning();
  if (!word) throw notFound();
  await recordChange(req.user, book.id, {
    type: "glossary_updated",
    entity: `word:${word.id}`,
    label: word.word,
    merge: true,
  });
  ok(res, wordOut(word));
});

booksRouter.delete("/books/:id/glossary/:wordId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const [word] = await db
    .delete(glossaryWords)
    .where(and(eq(glossaryWords.id, idParam(req, "wordId")), eq(glossaryWords.book_id, book.id)))
    .returning();
  if (!word) throw notFound();
  await recordChange(req.user, book.id, { type: "glossary_updated", entity: `word:${word.id}`, label: word.word });
  ok(res);
});

// ---------- Разделы ----------

booksRouter.get("/books/:id/sections", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, (await sectionsOf(book.id)).sections);
});

booksRouter.post("/books/:id/sections", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const body = parse(z.object({ title }), req.body);
  const [section] = await db
    .insert(sections)
    .values({ book_id: book.id, title: body.title, order: await nextTopOrder(db, book.id) })
    .returning();
  await recordChange(req.user, book.id, {
    type: "section_created",
    entity: `section:${section!.id}`,
    label: section!.title,
  });
  ok(res, { id: section!.id, title: section!.title, order: section!.order, chapters: [] }, 201);
});

booksRouter.put("/sections/:id", async (req, res) => {
  const { section, book } = await accessSection(req.user, idParam(req), "edit");
  const body = parse(z.object({ title }), req.body);
  await db.update(sections).set({ title: body.title }).where(eq(sections.id, section.id));
  await recordChange(req.user, book.id, {
    type: "section_updated",
    entity: `section:${section.id}`,
    label: body.title,
    merge: true,
  });
  ok(res, (await sectionsOf(book.id)).sections.find((s) => s.id === section.id));
});

booksRouter.delete("/sections/:id", async (req, res) => {
  const { section, book } = await accessSection(req.user, idParam(req), "edit");
  await db.transaction(async (tx) => {
    // Главы остаются в книге без раздела и встают в конец в прежнем порядке
    const rows = await tx
      .select()
      .from(chapters)
      .where(eq(chapters.section_id, section.id))
      .orderBy(asc(chapters.order), asc(chapters.id));
    let order = await nextTopOrder(tx, book.id);
    for (const chapter of rows) {
      await tx.update(chapters).set({ section_id: null, order: order++ }).where(eq(chapters.id, chapter.id));
    }
    await tx.delete(sections).where(eq(sections.id, section.id));
  });
  await recordChange(req.user, book.id, {
    type: "section_deleted",
    entity: `section:${section.id}`,
    label: section.title,
  });
  ok(res);
});

// ---------- Главы ----------

async function checkSection(bookId: number, sectionId: number | null | undefined) {
  if (!sectionId) return;
  const [section] = await db
    .select()
    .from(sections)
    .where(and(eq(sections.id, sectionId), eq(sections.book_id, bookId)));
  if (!section) throw fieldError("section_id", "v_invalid");
}

booksRouter.post("/books/:id/chapters", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const body = parse(z.object({ title, section_id: id.nullish() }), req.body);
  await checkSection(book.id, body.section_id);
  await checkChaptersLimit(book.id);
  const sectionId = body.section_id ?? null;
  const [chapter] = await db
    .insert(chapters)
    .values({
      book_id: book.id,
      title: body.title,
      section_id: sectionId,
      order: await nextChapterOrder(db, book.id, sectionId),
    })
    .returning();
  await recordChange(req.user, book.id, {
    type: "chapter_created",
    entity: `chapter:${chapter!.id}`,
    label: chapter!.title,
  });
  ok(res, chapterOut(chapter!), 201);
});

booksRouter.put("/chapters/:id", async (req, res) => {
  const { chapter, book } = await accessChapter(req.user, idParam(req), "edit");
  const body = parse(z.object({ title: title.optional(), section_id: id.nullish() }), req.body);
  await checkSection(book.id, body.section_id);
  const moved = body.section_id !== undefined && body.section_id !== chapter.section_id;
  const [updated] = await db
    .update(chapters)
    .set({
      title: body.title ?? chapter.title,
      ...(moved && {
        section_id: body.section_id,
        order: await nextChapterOrder(db, book.id, body.section_id ?? null),
      }),
    })
    .where(eq(chapters.id, chapter.id))
    .returning();
  if (!updated) throw notFound();
  await recordChange(req.user, book.id, {
    type: "chapter_updated",
    entity: `chapter:${chapter.id}`,
    label: updated.title,
    merge: true,
  });
  ok(res, chapterOut(updated));
});

booksRouter.delete("/chapters/:id", async (req, res) => {
  const { chapter, book } = await accessChapter(req.user, idParam(req), "edit");
  await db.delete(chapters).where(eq(chapters.id, chapter.id));
  await recordChange(req.user, book.id, {
    type: "chapter_deleted",
    entity: `chapter:${chapter.id}`,
    label: chapter.title,
  });
  ok(res);
});

// ---------- Порядок ----------

const REORDERED = { type: "content_reordered", entity: "content", merge: true } as const;

booksRouter.put("/books/:id/content/order", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const items = parse(
    z
      .array(
        z.discriminatedUnion("type", [
          z.object({ type: z.literal("section"), id, order: position, chapters: orderList.optional() }),
          z.object({ type: z.literal("chapter"), id, order: position }),
        ]),
      )
      .max(5000),
    req.body,
  );
  await db.transaction(async (tx) => {
    const own = await tx.select({ id: sections.id }).from(sections).where(eq(sections.book_id, book.id));
    const ownIds = new Set(own.map((s) => s.id));
    const place = (chapterId: number, order: number, section_id: number | null) =>
      tx
        .update(chapters)
        .set({ order, section_id })
        .where(and(eq(chapters.id, chapterId), eq(chapters.book_id, book.id)));
    for (const item of items) {
      if (item.type === "chapter") {
        await place(item.id, item.order, null);
      } else if (ownIds.has(item.id)) {
        await tx.update(sections).set({ order: item.order }).where(eq(sections.id, item.id));
        for (const chapter of item.chapters ?? []) await place(chapter.id, chapter.order, item.id);
      }
    }
  });
  await recordChange(req.user, book.id, REORDERED);
  ok(res);
});

booksRouter.put("/books/:id/sections/order", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const items = parse(orderList, req.body);
  await db.transaction(async (tx) => {
    for (const s of items) {
      await tx
        .update(sections)
        .set({ order: s.order })
        .where(and(eq(sections.id, s.id), eq(sections.book_id, book.id)));
    }
  });
  await recordChange(req.user, book.id, REORDERED);
  ok(res);
});

booksRouter.put("/books/:id/chapters/order", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const items = parse(orderList, req.body);
  await db.transaction(async (tx) => {
    for (const c of items) {
      await tx
        .update(chapters)
        .set({ order: c.order })
        .where(and(eq(chapters.id, c.id), eq(chapters.book_id, book.id)));
    }
  });
  await recordChange(req.user, book.id, REORDERED);
  ok(res);
});

booksRouter.put("/sections/:id/chapters/order", async (req, res) => {
  const { section, book } = await accessSection(req.user, idParam(req), "edit");
  const items = parse(orderList, req.body);
  await db.transaction(async (tx) => {
    for (const c of items) {
      await tx
        .update(chapters)
        .set({ order: c.order })
        .where(and(eq(chapters.id, c.id), eq(chapters.section_id, section.id)));
    }
  });
  await recordChange(req.user, book.id, REORDERED);
  ok(res);
});
