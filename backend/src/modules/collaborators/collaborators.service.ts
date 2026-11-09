import { and, eq, inArray } from "drizzle-orm";
import { db } from "../../shared/db/index.js";
import { bookCollaborators, users } from "../../shared/db/schema.js";
import { fieldError, notFound } from "../../shared/errors.js";
import type { Book } from "../access/index.js";

export type Collaborator = { id: number; name: string; email: string };

/** Соавторы сразу нескольких книг: книга -> список. */
export async function collaboratorsOf(bookIds: number[]): Promise<Map<number, Collaborator[]>> {
  const result = new Map<number, Collaborator[]>(bookIds.map((id) => [id, []]));
  if (!bookIds.length) return result;
  const rows = await db
    .select({ book_id: bookCollaborators.book_id, id: users.id, name: users.name, email: users.email })
    .from(bookCollaborators)
    .innerJoin(users, eq(users.id, bookCollaborators.user_id))
    .where(inArray(bookCollaborators.book_id, bookIds));
  for (const { book_id, ...person } of rows) result.get(book_id)!.push(person);
  return result;
}

export async function addCollaborator(book: Book, email: string): Promise<Collaborator> {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) throw fieldError("email", "collaborator_missing");
  if (user.role !== "author") throw fieldError("email", "collaborator_not_author");
  if (user.id === book.created_by) throw fieldError("email", "collaborator_exists");
  const [added] = await db
    .insert(bookCollaborators)
    .values({ book_id: book.id, user_id: user.id })
    .onConflictDoNothing()
    .returning();
  if (!added) throw fieldError("email", "collaborator_exists");
  return { id: user.id, name: user.name, email: user.email };
}

export async function removeCollaborator(bookId: number, userId: number) {
  const [removed] = await db
    .delete(bookCollaborators)
    .where(and(eq(bookCollaborators.book_id, bookId), eq(bookCollaborators.user_id, userId)))
    .returning();
  if (!removed) throw notFound();
}
