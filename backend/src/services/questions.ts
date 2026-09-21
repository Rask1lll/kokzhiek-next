import { isDeepStrictEqual } from "node:util";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "../db/index.js";
import { questionOptions, questions } from "../db/schema.js";
import { toPublic } from "../lib/files.js";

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

async function withOptions(rows: QuestionRow[]): Promise<FullQuestion[]> {
  if (!rows.length) return [];
  const options = await db
    .select()
    .from(questionOptions)
    .where(inArray(questionOptions.question_id, rows.map((q) => q.id)))
    .orderBy(asc(questionOptions.order), asc(questionOptions.id));
  return rows.map((q) => ({ ...q, options: options.filter((o) => o.question_id === q.id) }));
}

export const optionOut = (option: OptionRow, position: number) => ({
  id: option.id,
  body: option.body,
  image_url: toPublic(option.image_url),
  is_correct: option.is_correct,
  match_id: option.match_id,
  group: option.group,
  order: option.order,
  position,
});

export function questionOut(question: FullQuestion) {
  return {
    id: question.id,
    type: question.type,
    body: question.body,
    data: toPublic(question.data),
    points: question.points,
    order: question.order,
    image_url: toPublic(question.image_url),
    sign_url: toPublic(question.sign_url),
    options: question.options.map(optionOut),
  };
}

/**
 * Редакторы заданий шлют в data только своё (например { cells }), поэтому новое
 * накладывается на старое: иначе пропали бы подсказка и цвет фона.
 * Исключение - удаление подсказки: окно подсказки шлёт все прежние поля без hint.
 * У кроссворда такой запрос неотличим от обычного сохранения, там подсказку не трогаем.
 */
export function mergeQuestionData(
  type: string,
  current: Record<string, unknown>,
  incoming: Record<string, unknown>,
  onlyData: boolean,
) {
  const { hint, ...withoutHint } = current;
  if (onlyData && type !== "crossword" && hint !== undefined && isDeepStrictEqual(withoutHint, incoming)) {
    return incoming;
  }
  return { ...current, ...incoming };
}
