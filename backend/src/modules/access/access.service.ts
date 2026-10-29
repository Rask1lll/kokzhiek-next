import { and, eq } from "drizzle-orm";
import { db } from "../../shared/db/index.js";
import { blocks, bookCollaborators, books, chapters, questionOptions, questions, sections, widgets } from "../../shared/db/schema.js";
import { forbidden, notFound } from "../../shared/errors.js";
import type { User } from "../../shared/current-user.js";

export type Book = typeof books.$inferSelect;
/** view - читать, edit - менять содержимое, own - удалять книгу и управлять соавторами */
export type Access = "view" | "edit" | "own";

async function hasAccess(user: User, book: Book, access: Access) {
  const isOwner = user.role === "author" && book.created_by === user.id;
  if (isOwner) return true;
  if (access === "own") return false;
  if (access === "view") {
    if (book.status === "published" || user.role === "admin") return true;
    if (user.role === "moderator" && book.status !== "draft") return true;
  }
  const [collaborator] = await db
    .select()
    .from(bookCollaborators)
    .where(and(eq(bookCollaborators.book_id, book.id), eq(bookCollaborators.user_id, user.id)));
  return Boolean(collaborator);
}

async function check<T extends { book: Book }>(user: User, row: T | undefined, access: Access): Promise<T> {
  if (!row) throw notFound();
  if (!(await hasAccess(user, row.book, access))) throw forbidden();
  return row;
}

export async function accessBook(user: User, id: number, access: Access): Promise<Book> {
  const [book] = await db.select().from(books).where(eq(books.id, id));
  return (await check(user, book && { book }, access)).book;
}

export async function accessSection(user: User, id: number, access: Access) {
  const [row] = await db
    .select({ section: sections, book: books })
    .from(sections)
    .innerJoin(books, eq(books.id, sections.book_id))
    .where(eq(sections.id, id));
  return check(user, row, access);
}

export async function accessChapter(user: User, id: number, access: Access) {
  const [row] = await db
    .select({ chapter: chapters, book: books })
    .from(chapters)
    .innerJoin(books, eq(books.id, chapters.book_id))
    .where(eq(chapters.id, id));
  return check(user, row, access);
}

export async function accessBlock(user: User, id: number, access: Access) {
  const [row] = await db
    .select({ block: blocks, chapter: chapters, book: books })
    .from(blocks)
    .innerJoin(chapters, eq(chapters.id, blocks.chapter_id))
    .innerJoin(books, eq(books.id, chapters.book_id))
    .where(eq(blocks.id, id));
  return check(user, row, access);
}

export async function accessWidget(user: User, id: number, access: Access) {
  const [row] = await db
    .select({ widget: widgets, chapter: chapters, book: books })
    .from(widgets)
    .innerJoin(blocks, eq(blocks.id, widgets.block_id))
    .innerJoin(chapters, eq(chapters.id, blocks.chapter_id))
    .innerJoin(books, eq(books.id, chapters.book_id))
    .where(eq(widgets.id, id));
  return check(user, row, access);
}

export async function accessQuestion(user: User, id: number, access: Access) {
  const [row] = await db
    .select({ question: questions, chapter: chapters, book: books })
    .from(questions)
    .innerJoin(widgets, eq(widgets.id, questions.widget_id))
    .innerJoin(blocks, eq(blocks.id, widgets.block_id))
    .innerJoin(chapters, eq(chapters.id, blocks.chapter_id))
    .innerJoin(books, eq(books.id, chapters.book_id))
    .where(eq(questions.id, id));
  return check(user, row, access);
}

export async function accessOption(user: User, id: number, access: Access) {
  const [row] = await db
    .select({ option: questionOptions, chapter: chapters, book: books })
    .from(questionOptions)
    .innerJoin(questions, eq(questions.id, questionOptions.question_id))
    .innerJoin(widgets, eq(widgets.id, questions.widget_id))
    .innerJoin(blocks, eq(blocks.id, widgets.block_id))
    .innerJoin(chapters, eq(chapters.id, blocks.chapter_id))
    .innerJoin(books, eq(books.id, chapters.book_id))
    .where(eq(questionOptions.id, id));
  return check(user, row, access);
}
