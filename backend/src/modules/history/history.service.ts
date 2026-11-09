import { and, desc, eq, sql } from "drizzle-orm";
import type { User } from "../../shared/current-user.js";
import { db } from "../../shared/db/index.js";
import { historyEvents, historySessions, users } from "../../shared/db/schema.js";
import { notFound } from "../../shared/errors.js";
import { t, type Locale, type MessageKey } from "../../shared/i18n.js";
import { changeBook, restoreSnapshot, type Snapshot } from "../changes/index.js";
import { compareSnapshots } from "./compare.js";

/** Снимок указывают событием или сессией; снимок сессии - это её последнее событие. */
export type SnapshotRef = { event?: number; session?: number };

const author = { user_id: users.id, user_name: users.name, user_email: users.email };

export async function listEvents(bookId: number, locale: Locale, sessionId?: number) {
  const rows = await db
    .select({
      id: historyEvents.id,
      session_id: historyEvents.session_id,
      event_type: historyEvents.event_type,
      label: historyEvents.label,
      created_at: historyEvents.created_at,
      updated_at: historyEvents.updated_at,
      ...author,
    })
    .from(historyEvents)
    .leftJoin(users, eq(users.id, historyEvents.user_id))
    .where(and(eq(historyEvents.book_id, bookId), sessionId ? eq(historyEvents.session_id, sessionId) : undefined))
    .orderBy(desc(historyEvents.id));
  return rows.map(({ label, ...row }) => ({
    ...row,
    id: String(row.id),
    session_id: String(row.session_id),
    description: t(locale, `h_${row.event_type}` as MessageKey, { label }),
  }));
}

export async function listSessions(bookId: number) {
  const rows = await db
    .select({
      id: historySessions.id,
      created_at: historySessions.created_at,
      updated_at: historySessions.updated_at,
      ...author,
      events_count: sql<number>`(select count(*)::int from ${historyEvents} where ${historyEvents.session_id} = ${historySessions.id})`,
    })
    .from(historySessions)
    .leftJoin(users, eq(users.id, historySessions.user_id))
    .where(eq(historySessions.book_id, bookId))
    .orderBy(desc(historySessions.id));
  return rows.map((r) => ({ ...r, id: String(r.id) }));
}

async function findSnapshot(bookId: number, ref: SnapshotRef) {
  const [event] = await db
    .select()
    .from(historyEvents)
    .where(
      and(
        eq(historyEvents.book_id, bookId),
        ref.event ? eq(historyEvents.id, ref.event) : eq(historyEvents.session_id, ref.session ?? 0),
      ),
    )
    .orderBy(desc(historyEvents.id))
    .limit(1);
  if (!event) throw notFound();
  return {
    version: { id: String(event.id), created_at: event.updated_at },
    snapshot: event.snapshot as unknown as Snapshot,
  };
}

export async function restoreBook(user: User, bookId: number, ref: SnapshotRef) {
  const { snapshot } = await findSnapshot(bookId, ref);
  await changeBook(user, bookId, { type: "book_restored", entity: "book" }, (tx) =>
    restoreSnapshot(tx, bookId, snapshot),
  );
}

export async function compareVersions(bookId: number, fromRef: SnapshotRef, toRef: SnapshotRef) {
  const from = await findSnapshot(bookId, fromRef);
  const to = await findSnapshot(bookId, toRef);
  return { from: from.version, to: to.version, changes: compareSnapshots(from.snapshot, to.snapshot) };
}
