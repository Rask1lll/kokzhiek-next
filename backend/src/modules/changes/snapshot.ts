import { and, asc, eq, getTableColumns, inArray, notInArray, sql, type SQL } from "drizzle-orm";
import type { PgTable, PgColumn } from "drizzle-orm/pg-core";
import type { Conn, Tx } from "../../shared/db/index.js";
import { blocks, books, chapters, glossaryWords, questionOptions, questions, sections, widgets } from "../../shared/db/schema.js";
import { notFound } from "../../shared/errors.js";

type BookFields = Pick<
  typeof books.$inferSelect,
  | "title"
  | "description"
  | "language"
  | "subject_id"
  | "grade_id"
  | "cover_image_url"
  | "settings"
  | "isbn"
  | "year"
  | "edition"
>;

/** Полное содержимое книги. Из него делаются откат по истории и копия книги. */
export type Snapshot = {
  book: BookFields;
  sections: (typeof sections.$inferSelect)[];
  chapters: (typeof chapters.$inferSelect)[];
  blocks: (typeof blocks.$inferSelect)[];
  widgets: (typeof widgets.$inferSelect)[];
  questions: (typeof questions.$inferSelect)[];
  options: (typeof questionOptions.$inferSelect)[];
  glossary: Pick<typeof glossaryWords.$inferSelect, "id" | "book_id" | "word" | "translation" | "language">[];
};

export async function takeSnapshot(conn: Conn, bookId: number): Promise<Snapshot> {
  const [book] = await conn
    .select({
      title: books.title,
      description: books.description,
      language: books.language,
      subject_id: books.subject_id,
      grade_id: books.grade_id,
      cover_image_url: books.cover_image_url,
      settings: books.settings,
      isbn: books.isbn,
      year: books.year,
      edition: books.edition,
    })
    .from(books)
    .where(eq(books.id, bookId));
  if (!book) throw notFound();
  const inBook = eq(chapters.book_id, bookId);
  return {
    book,
    sections: await conn.select().from(sections).where(eq(sections.book_id, bookId)).orderBy(asc(sections.id)),
    chapters: await conn.select().from(chapters).where(inBook).orderBy(asc(chapters.id)),
    blocks: await conn
      .select(getTableColumns(blocks))
      .from(blocks)
      .innerJoin(chapters, eq(chapters.id, blocks.chapter_id))
      .where(inBook)
      .orderBy(asc(blocks.id)),
    widgets: await conn
      .select(getTableColumns(widgets))
      .from(widgets)
      .innerJoin(blocks, eq(blocks.id, widgets.block_id))
      .innerJoin(chapters, eq(chapters.id, blocks.chapter_id))
      .where(inBook)
      .orderBy(asc(widgets.id)),
    questions: await conn
      .select(getTableColumns(questions))
      .from(questions)
      .innerJoin(widgets, eq(widgets.id, questions.widget_id))
      .innerJoin(blocks, eq(blocks.id, widgets.block_id))
      .innerJoin(chapters, eq(chapters.id, blocks.chapter_id))
      .where(inBook)
      .orderBy(asc(questions.id)),
    options: await conn
      .select(getTableColumns(questionOptions))
      .from(questionOptions)
      .innerJoin(questions, eq(questions.id, questionOptions.question_id))
      .innerJoin(widgets, eq(widgets.id, questions.widget_id))
      .innerJoin(blocks, eq(blocks.id, widgets.block_id))
      .innerJoin(chapters, eq(chapters.id, blocks.chapter_id))
      .where(inBook)
      .orderBy(asc(questionOptions.id)),
    glossary: await conn
      .select({
        id: glossaryWords.id,
        book_id: glossaryWords.book_id,
        word: glossaryWords.word,
        translation: glossaryWords.translation,
        language: glossaryWords.language,
      })
      .from(glossaryWords)
      .where(eq(glossaryWords.book_id, bookId))
      .orderBy(asc(glossaryWords.id)),
  };
}

type Row = Record<string, unknown> & { id: number };
type TableWithId = PgTable & { id: PgColumn };

const CHUNK = 500;
const chunks = <T>(rows: T[]) =>
  Array.from({ length: Math.ceil(rows.length / CHUNK) }, (_, i) => rows.slice(i * CHUNK, (i + 1) * CHUNK));

/**
 * Возвращает книгу к снимку. Строки сохраняют свои id, поэтому ссылки на главы
 * и попытки учеников по уцелевшим заданиям не теряются.
 */
export async function restoreSnapshot(tx: Tx, bookId: number, snapshot: Snapshot) {
  const upsert = async (table: TableWithId, rows: Row[]) => {
    if (!rows[0]) return;
    const columns = getTableColumns(table);
    const set: Record<string, SQL> = {};
    for (const key of Object.keys(rows[0])) {
      if (key !== "id") set[key] = sql`excluded.${sql.identifier(columns[key]!.name)}`;
    }
    for (const part of chunks(rows)) {
      await tx.insert(table).values(part).onConflictDoUpdate({ target: table.id, set });
    }
  };

  await tx.update(books).set(snapshot.book).where(eq(books.id, bookId));
  // Сначала возвращаем всё из снимка, потом удаляем лишнее: иначе вместе
  // с новым блоком каскадом удалились бы переехавшие в него виджеты.
  await upsert(sections, snapshot.sections);
  await upsert(chapters, snapshot.chapters);
  await upsert(blocks, snapshot.blocks);
  await upsert(widgets, snapshot.widgets);
  await upsert(questions, snapshot.questions);
  await upsert(questionOptions, snapshot.options);
  await upsert(glossaryWords, snapshot.glossary);

  const except = (column: PgColumn, rows: Row[]) =>
    rows.length ? notInArray(column, rows.map((r) => r.id)) : undefined;
  const chapterIds = tx.select({ id: chapters.id }).from(chapters).where(eq(chapters.book_id, bookId));
  const blockIds = tx.select({ id: blocks.id }).from(blocks).where(inArray(blocks.chapter_id, chapterIds));
  const widgetIds = tx.select({ id: widgets.id }).from(widgets).where(inArray(widgets.block_id, blockIds));
  const questionIds = tx.select({ id: questions.id }).from(questions).where(inArray(questions.widget_id, widgetIds));

  await tx
    .delete(questionOptions)
    .where(and(inArray(questionOptions.question_id, questionIds), except(questionOptions.id, snapshot.options)));
  await tx
    .delete(questions)
    .where(and(inArray(questions.widget_id, widgetIds), except(questions.id, snapshot.questions)));
  await tx.delete(widgets).where(and(inArray(widgets.block_id, blockIds), except(widgets.id, snapshot.widgets)));
  await tx.delete(blocks).where(and(inArray(blocks.chapter_id, chapterIds), except(blocks.id, snapshot.blocks)));
  await tx.delete(chapters).where(and(eq(chapters.book_id, bookId), except(chapters.id, snapshot.chapters)));
  await tx.delete(sections).where(and(eq(sections.book_id, bookId), except(sections.id, snapshot.sections)));
  await tx
    .delete(glossaryWords)
    .where(and(eq(glossaryWords.book_id, bookId), except(glossaryWords.id, snapshot.glossary)));
}

/** Создаёт содержимое снимка в другой книге: у всех строк новые id, связи переписаны. */
export async function copySnapshot(tx: Tx, bookId: number, snapshot: Snapshot) {
  const insert = async (table: TableWithId, rows: Row[], change: (row: Row) => Record<string, unknown>) => {
    const ids = new Map<number, number>();
    for (const part of chunks(rows)) {
      const values = part.map((row) => {
        const { id: _id, ...rest } = row;
        return { ...rest, ...change(row) };
      });
      const created = await tx.insert(table).values(values).returning({ id: table.id });
      part.forEach((row, i) => ids.set(row.id, created[i]!.id as number));
    }
    return ids;
  };

  const words = await insert(glossaryWords, snapshot.glossary, () => ({ book_id: bookId }));
  const sectionIds = await insert(sections, snapshot.sections, () => ({ book_id: bookId }));
  const chapterIds = await insert(chapters, snapshot.chapters, (c) => ({
    book_id: bookId,
    section_id: c.section_id ? sectionIds.get(c.section_id as number) : null,
  }));
  const blockIds = await insert(blocks, snapshot.blocks, (b) => ({ chapter_id: chapterIds.get(b.chapter_id as number) }));

  // Контейнеры (таблица, карусель) создаются раньше своих дочерних виджетов
  const widgetIds = new Map<number, number>();
  let rest = snapshot.widgets;
  while (rest.length) {
    const ready = rest.filter((w) => w.parent_id === null || widgetIds.has(w.parent_id));
    if (!ready.length) break;
    const created = await insert(widgets, ready, (w) => ({
      block_id: blockIds.get(w.block_id as number),
      parent_id: w.parent_id ? widgetIds.get(w.parent_id as number) : null,
      data: remapGlossary(w.data as Record<string, unknown>, words),
    }));
    created.forEach((id, old) => widgetIds.set(old, id));
    rest = rest.filter((w) => !widgetIds.has(w.id));
  }

  const questionIds = await insert(
    questions,
    snapshot.questions.filter((q) => widgetIds.has(q.widget_id)),
    (q) => ({ widget_id: widgetIds.get(q.widget_id as number) }),
  );
  await insert(
    questionOptions,
    snapshot.options.filter((o) => questionIds.has(o.question_id)),
    (o) => ({ question_id: questionIds.get(o.question_id as number) }),
  );
}

/** glossary_text ссылается на слова глоссария по id: и в wordIds, и внутри HTML. */
function remapGlossary(data: Record<string, unknown>, words: Map<number, number>) {
  const remap = (id: unknown) => String(words.get(Number(id)) ?? id);
  const result = { ...data };
  if (Array.isArray(result.wordIds)) result.wordIds = result.wordIds.map(remap);
  if (typeof result.content === "string") {
    result.content = result.content.replace(
      /(data-glossary-word=")(\d+)(")/g,
      (_all, before: string, id: string, after: string) => before + remap(id) + after,
    );
  }
  return result;
}
