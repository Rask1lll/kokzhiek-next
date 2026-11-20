import { asc, eq, inArray } from "drizzle-orm";
import { db } from "../../shared/db/index.js";
import { questionOptions, questions } from "../../shared/db/schema.js";
import { notFound } from "../../shared/errors.js";

export type QuestionRow = typeof questions.$inferSelect;
export type OptionRow = typeof questionOptions.$inferSelect;
export type FullQuestion = QuestionRow & { options: OptionRow[] };

/** Вопросы виджета; варианты ответа отсортированы по order. */
export async function questionsOfWidget(widgetId: number): Promise<FullQuestion[]> {
  const rows = await db
    .select()
    .from(questions)
    .where(eq(questions.widget_id, widgetId))
    .orderBy(asc(questions.order), asc(questions.id));
  return withOptions(rows);
}

export async function questionById(id: number): Promise<FullQuestion | null> {
  const [full] = await withOptions(await db.select().from(questions).where(eq(questions.id, id)));
  return full ?? null;
}

export async function requireQuestion(id: number): Promise<FullQuestion> {
  const question = await questionById(id);
  if (!question) throw notFound();
  return question;
}

async function withOptions(rows: QuestionRow[]): Promise<FullQuestion[]> {
  if (!rows.length) return [];
  const options = await db
    .select()
    .from(questionOptions)
    .where(inArray(questionOptions.question_id, rows.map((q) => q.id)))
    .orderBy(asc(questionOptions.order), asc(questionOptions.id));
  return rows.map((q) => ({ ...q, options: options.filter((o) => o.question_id === q.id) }));
}
