import { and, eq } from "drizzle-orm";
import type { BookStatus } from "../../shared/constants.js";
import type { User } from "../../shared/current-user.js";
import { books } from "../../shared/db/schema.js";
import { AppError, fieldError } from "../../shared/errors.js";
import type { Book } from "../access/index.js";
import { changeBook } from "../changes/index.js";
import type { StatusInput } from "./books.schemas.js";

type Moves = Partial<Record<BookStatus, BookStatus[]>>;

/** Кто и куда может переводить книгу. Отклонение модератором - это pending -> draft с причиной. */
const EDITOR_MOVES: Moves = {
  draft: ["pending"],
  pending: ["draft"],
  published: ["archived"],
  archived: ["draft"],
};
const MODERATOR_MOVES: Moves = {
  pending: ["published", "draft"],
  published: ["draft", "archived"],
  archived: ["published", "draft"],
};

export const moderates = (user: User) => user.role === "moderator" || user.role === "admin";

export async function changeStatus(user: User, book: Book, { status, reason }: StatusInput) {
  const from = book.status as BookStatus;
  const moves = moderates(user) ? MODERATOR_MOVES : EDITOR_MOVES;
  if (!moves[from]?.includes(status)) throw new AppError(422, "status_forbidden");
  const rejected = moderates(user) && from === "pending" && status === "draft";
  if (rejected && !reason) throw fieldError("reason", "reason_required");

  await changeBook(user, book.id, { type: "status_changed", entity: "status", label: status }, async (tx) => {
    const [updated] = await tx
      .update(books)
      .set({ status, rejection_reason: rejected ? reason : null })
      .where(and(eq(books.id, book.id), eq(books.status, from)))
      .returning();
    // Пока мы проверяли, статус успел сменить кто-то другой
    if (!updated) throw new AppError(422, "status_forbidden");
  });
}
