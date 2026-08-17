import { isDeepStrictEqual } from "node:util";
import { and, desc, eq, sql } from "drizzle-orm";
import { Router, type Request } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { historyEvents, historySessions, users } from "../db/schema.js";
import { idParam, notFound, ok, parse } from "../lib/http.js";
import { localeOf, t, type MessageKey } from "../lib/i18n.js";
import { accessBook } from "../services/access.js";
import { bookWithContent } from "../services/books.js";
import { recordChangeTx } from "../services/history.js";
import { restoreSnapshot, type Snapshot } from "../services/snapshot.js";

export const historyRouter = Router();

const eventId = z.coerce.number().int().positive().max(2_147_483_647);

async function listEvents(req: Request, bookId: number, sessionId?: number) {
  const locale = localeOf(req);
  const rows = await db
    .select({
      id: historyEvents.id,
      session_id: historyEvents.session_id,
      event_type: historyEvents.event_type,
      label: historyEvents.label,
      created_at: historyEvents.created_at,
      updated_at: historyEvents.updated_at,
      user_id: users.id,
      user_name: users.name,
      user_email: users.email,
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

historyRouter.get("/books/:id/history/events", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  ok(res, await listEvents(req, book.id));
});

historyRouter.get("/books/:id/history/sessions", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const rows = await db
    .select({
      id: historySessions.id,
      created_at: historySessions.created_at,
      updated_at: historySessions.updated_at,
      user_id: users.id,
      user_name: users.name,
      user_email: users.email,
      events_count: sql<number>`(select count(*)::int from ${historyEvents} where ${historyEvents.session_id} = ${historySessions.id})`,
    })
    .from(historySessions)
    .leftJoin(users, eq(users.id, historySessions.user_id))
    .where(eq(historySessions.book_id, book.id))
    .orderBy(desc(historySessions.id));
  ok(res, rows.map((r) => ({ ...r, id: String(r.id) })));
});

historyRouter.get("/books/:id/history/sessions/:sessionId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  ok(res, await listEvents(req, book.id, idParam(req, "sessionId")));
});

/** version_id и event_id - одно и то же: у каждого события свой снимок. Сессия = её последнее событие. */
async function findSnapshot(bookId: number, ref: { event?: number; session?: number }) {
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
  return { id: String(event.id), created_at: event.updated_at, snapshot: event.snapshot as unknown as Snapshot };
}

async function restore(req: Request, bookId: number, ref: { event?: number; session?: number }) {
  const version = await findSnapshot(bookId, ref);
  await db.transaction(async (tx) => {
    await restoreSnapshot(tx, bookId, version.snapshot);
    await recordChangeTx(tx, req.user, bookId, { type: "book_restored", entity: "book" });
  });
  return bookWithContent(bookId, localeOf(req));
}

historyRouter.post("/books/:id/history/restore", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const body = parse(
    z.object({ version_id: eventId.optional(), event_id: eventId.optional(), session_id: eventId.optional() }),
    req.body,
  );
  const event = body.event_id ?? body.version_id;
  ok(res, await restore(req, book.id, event ? { event } : { session: body.session_id }));
});

historyRouter.post("/books/:id/history/restore/session/:sessionId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  ok(res, await restore(req, book.id, { session: idParam(req, "sessionId") }));
});

const PARTS = ["sections", "chapters", "blocks", "widgets", "questions", "options", "glossary"] as const;

function compare(from: Snapshot, to: Snapshot) {
  const changes: { entity: string; id: number | null; change: "added" | "removed" | "changed"; before: unknown; after: unknown }[] =
    [];
  if (!isDeepStrictEqual(from.book, to.book)) {
    changes.push({ entity: "book", id: null, change: "changed", before: from.book, after: to.book });
  }
  for (const entity of PARTS) {
    const before = new Map<number, unknown>(from[entity].map((r) => [r.id, r]));
    const after = new Map<number, unknown>(to[entity].map((r) => [r.id, r]));
    for (const [id, row] of after) {
      const old = before.get(id);
      if (!old) changes.push({ entity, id, change: "added", before: null, after: row });
      else if (!isDeepStrictEqual(old, row)) changes.push({ entity, id, change: "changed", before: old, after: row });
    }
    for (const [id, row] of before) {
      if (!after.has(id)) changes.push({ entity, id, change: "removed", before: row, after: null });
    }
  }
  return changes;
}

historyRouter.get("/books/:id/history/compare", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const query = parse(
    z.object({
      version_id_1: eventId.optional(),
      version_id_2: eventId.optional(),
      session_id_1: eventId.optional(),
      session_id_2: eventId.optional(),
    }),
    req.query,
  );
  const from = await findSnapshot(book.id, { event: query.version_id_1, session: query.session_id_1 });
  const to = await findSnapshot(book.id, { event: query.version_id_2, session: query.session_id_2 });
  ok(res, {
    from: { id: from.id, created_at: from.created_at },
    to: { id: to.id, created_at: to.created_at },
    changes: compare(from.snapshot, to.snapshot),
  });
});
