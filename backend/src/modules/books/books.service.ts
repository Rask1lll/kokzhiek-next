import { and, asc, desc, eq, inArray, ne, or } from "drizzle-orm";
import type { User } from "../../shared/current-user.js";
import { contains, db, lower } from "../../shared/db/index.js";
import { bookCollaborators, books } from "../../shared/db/schema.js";
import { AppError } from "../../shared/errors.js";
import { t, type Locale } from "../../shared/i18n.js";
import { toStored } from "../../shared/storage.js";
import type { Book } from "../access/index.js";
import { checkSubject } from "../catalog/index.js";
import { changeBook, copySnapshot, recordChange, takeSnapshot } from "../changes/index.js";
import { getSettings } from "../settings/index.js";
import type { BookInput, BookPatch, BooksQuery } from "./books.schemas.js";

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

export async function listBooks(user: User, query: BooksQuery): Promise<Book[]> {
  const column = query.sort_by === "title" ? lower(books.title) : books.created_at;
  const direction = (query.sort_order ?? (query.sort_by === "title" ? "asc" : "desc")) === "asc" ? asc : desc;
  return db
    .select()
    .from(books)
    .where(
      and(
        visibleBooks(user),
        query.search ? or(contains(books.title, query.search), contains(books.description, query.search)) : undefined,
        query.grade_id ? eq(books.grade_id, query.grade_id) : undefined,
        query.subject_id ? eq(books.subject_id, query.subject_id) : undefined,
        query.status && eq(books.status, query.status),
      ),
    )
    .orderBy(direction(column), direction(books.id));
}

/** Вызывать до загрузки обложки: иначе лишний файл уже окажется на диске. */
export async function checkBooksLimit(userId: number) {
  const { max_books_per_user: limit } = await getSettings();
  const count = await db.$count(books, eq(books.created_by, userId));
  if (count >= limit) throw new AppError(422, "books_limit", { max: limit });
}

export async function createBook(user: User, input: BookInput, cover: string | null): Promise<number> {
  await checkSubject(input.subject_id);
  return db.transaction(async (tx) => {
    const [book] = await tx
      .insert(books)
      .values({ ...input, cover_image_url: cover, created_by: user.id, updated_by: user.id })
      .returning();
    await recordChange(tx, user, book!.id, { type: "book_created", entity: "book" });
    return book!.id;
  });
}

/** Копия чужой или своей книги со всем содержимым; ученические попытки не копируются. */
export async function duplicateBook(user: User, source: Book, title: string | undefined, locale: Locale) {
  await checkBooksLimit(user.id);
  return db.transaction(async (tx) => {
    const snapshot = await takeSnapshot(tx, source.id);
    const copyTitle = title ?? t(locale, "copy_title", { title: source.title }).slice(0, 255);
    const [copy] = await tx
      .insert(books)
      .values({ ...snapshot.book, title: copyTitle, created_by: user.id, updated_by: user.id })
      .returning();
    await copySnapshot(tx, copy!.id, snapshot);
    await recordChange(tx, user, copy!.id, { type: "book_created", entity: "book" });
    return copy!.id;
  });
}

export async function updateBook(user: User, book: Book, input: BookPatch) {
  await checkSubject(input.subject_id);
  await changeBook(user, book.id, { type: "book_updated", entity: "book", merge: true }, (tx) =>
    tx
      .update(books)
      .set({
        ...input,
        cover_image_url: toStored(input.cover_image_url),
        settings: input.settings && { ...book.settings, ...input.settings },
      })
      .where(eq(books.id, book.id)),
  );
}

export async function setCover(user: User, bookId: number, url: string | null) {
  await changeBook(user, bookId, { type: "cover_updated", entity: "cover", merge: true }, (tx) =>
    tx.update(books).set({ cover_image_url: url }).where(eq(books.id, bookId)),
  );
}

export async function deleteBook(bookId: number) {
  await db.delete(books).where(eq(books.id, bookId));
}
