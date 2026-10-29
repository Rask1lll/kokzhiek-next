import { and, desc, eq, notInArray, sql } from "drizzle-orm";
import { db, type Conn, type Tx } from "../../shared/db/index.js";
import { books, historyEvents, historySessions } from "../../shared/db/schema.js";
import type { MessageKey } from "../../shared/i18n.js";
import type { User } from "../../shared/current-user.js";
import { takeSnapshot } from "./snapshot.js";

export type EventType = Extract<MessageKey, `h_${string}`> extends `h_${infer T}` ? T : never;

/** Правки одного человека с перерывами меньше получаса - одна сессия. */
const SESSION_GAP_MS = 30 * 60 * 1000;
/** Редактор сохраняет текст каждые полсекунды: такие правки подряд сливаются в одно событие. */
const MERGE_GAP_MS = 5 * 60 * 1000;
const MAX_EVENTS_PER_BOOK = 200;

export type Change = {
  type: EventType;
  /** Что именно правили, например "chapter:12". По нему сливаются соседние правки. */
  entity: string;
  label?: string;
  merge?: boolean;
};

/**
 * Любая правка книги проходит здесь: сама правка и запись в историю идут одной
 * транзакцией, поэтому не бывает изменения без снимка и снимка без изменения.
 * Внутри work обращаться к базе только через tx.
 */
export async function changeBook<T>(
  user: User,
  bookId: number,
  change: Change | ((result: T) => Change),
  work: (tx: Tx) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    // Фронт шлёт параллельные запросы: строка книги блокируется первой, и правки встают в очередь
    await tx.update(books).set({ updated_by: user.id }).where(eq(books.id, bookId));
    const result = await work(tx);
    await recordChange(tx, user, bookId, typeof change === "function" ? change(result) : change);
    return result;
  });
}

type Chapter = { id: number; book_id: number; title: string };

/** Любая правка внутри главы - одно событие истории "изменено содержимое главы". */
const contentChange = (chapter: Chapter): Change => ({
  type: "chapter_content",
  entity: `chapter:${chapter.id}`,
  label: chapter.title,
  merge: true,
});

export const changeChapter = <T>(user: User, chapter: Chapter, work: (tx: Tx) => Promise<T>) =>
  changeBook(user, chapter.book_id, contentChange(chapter), work);

/** Правка задела и вторую главу той же книги: туда перенесли виджет. */
export const markChapterChanged = (tx: Tx, user: User, chapter: Chapter) =>
  recordChange(tx, user, chapter.book_id, contentChange(chapter));

/** Событие со снимком внутри своей транзакции: для новой книги и её копии. Правки идут через changeBook. */
export async function recordChange(tx: Tx, user: User, bookId: number, change: Change) {
  const now = new Date();
  const snapshot = await takeSnapshot(tx, bookId);
  const [last] = await tx
    .select({
      id: historyEvents.id,
      session_id: historyEvents.session_id,
      user_id: historyEvents.user_id,
      event_type: historyEvents.event_type,
      entity: historyEvents.entity,
      updated_at: historyEvents.updated_at,
    })
    .from(historyEvents)
    .where(eq(historyEvents.book_id, bookId))
    .orderBy(desc(historyEvents.id))
    .limit(1);
  const idle = last ? now.getTime() - last.updated_at.getTime() : Infinity;
  const sameUser = last?.user_id === user.id;

  let sessionId: number;
  if (last && sameUser && idle < SESSION_GAP_MS) {
    sessionId = last.session_id;
    await tx.update(historySessions).set({ updated_at: now }).where(eq(historySessions.id, sessionId));
    if (change.merge && last.event_type === change.type && last.entity === change.entity && idle < MERGE_GAP_MS) {
      await tx
        .update(historyEvents)
        .set({ snapshot, label: change.label ?? "", updated_at: now })
        .where(eq(historyEvents.id, last.id));
      return;
    }
  } else {
    const [session] = await tx
      .insert(historySessions)
      .values({ book_id: bookId, user_id: user.id })
      .returning({ id: historySessions.id });
    sessionId = session!.id;
  }

  await tx.insert(historyEvents).values({
    session_id: sessionId,
    book_id: bookId,
    user_id: user.id,
    event_type: change.type,
    entity: change.entity,
    label: change.label ?? "",
    snapshot,
  });
  await prune(tx, bookId);
}

async function prune(conn: Conn, bookId: number) {
  const [row] = await conn
    .select({ count: sql<number>`count(*)::int` })
    .from(historyEvents)
    .where(eq(historyEvents.book_id, bookId));
  if ((row?.count ?? 0) <= MAX_EVENTS_PER_BOOK) return;
  const keep = conn
    .select({ id: historyEvents.id })
    .from(historyEvents)
    .where(eq(historyEvents.book_id, bookId))
    .orderBy(desc(historyEvents.id))
    .limit(MAX_EVENTS_PER_BOOK);
  await conn.delete(historyEvents).where(and(eq(historyEvents.book_id, bookId), notInArray(historyEvents.id, keep)));
  const used = conn
    .select({ id: historyEvents.session_id })
    .from(historyEvents)
    .where(eq(historyEvents.book_id, bookId));
  await conn
    .delete(historySessions)
    .where(and(eq(historySessions.book_id, bookId), notInArray(historySessions.id, used)));
}
