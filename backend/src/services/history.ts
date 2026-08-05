import { and, desc, eq, notInArray, sql } from "drizzle-orm";
import { db, type Conn, type Tx } from "../db/index.js";
import { books, historyEvents, historySessions } from "../db/schema.js";
import type { MessageKey } from "../lib/i18n.js";
import type { User } from "./auth.js";
import { takeSnapshot } from "./snapshot.js";

export type EventType = Extract<MessageKey, `h_${string}`> extends `h_${infer T}` ? T : never;

/** Правки одного человека с перерывами меньше получаса - одна сессия. */
const SESSION_GAP_MS = 30 * 60 * 1000;
/** Редактор сохраняет текст каждые полсекунды: такие правки подряд сливаются в одно событие. */
const MERGE_GAP_MS = 5 * 60 * 1000;
const MAX_EVENTS_PER_BOOK = 200;

type Change = { type: EventType; entity: string; label?: string; merge?: boolean };

/** Отмечает книгу изменённой и записывает событие со снимком. Вызывать после самой правки. */
export async function recordChange(user: User, bookId: number, change: Change) {
  await db.transaction((tx) => recordChangeTx(tx, user, bookId, change));
}

export async function recordChangeTx(tx: Tx, user: User, bookId: number, change: Change) {
  // Фронт шлёт параллельные запросы; блокировка строки книги ставит запись истории в очередь
  await tx.update(books).set({ updated_by: user.id }).where(eq(books.id, bookId));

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
