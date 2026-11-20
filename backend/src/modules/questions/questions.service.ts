import { and, eq, inArray } from "drizzle-orm";
import { isTaskType, type TaskType } from "../../shared/constants.js";
import type { User } from "../../shared/current-user.js";
import type { Tx } from "../../shared/db/index.js";
import { questionOptions, questions } from "../../shared/db/schema.js";
import { AppError, notFound } from "../../shared/errors.js";
import type { OrderList } from "../../shared/schemas.js";
import { toStored } from "../../shared/storage.js";
import type { accessWidget } from "../access/index.js";
import { changeChapter } from "../changes/index.js";
import { mergeQuestionData } from "./merge-data.js";
import { questionsOfWidget, requireQuestion, type FullQuestion } from "./questions.queries.js";
import type { OptionInput, QuestionInput, QuestionPatch } from "./questions.schemas.js";

type WidgetPlace = Awaited<ReturnType<typeof accessWidget>>;
type Chapter = WidgetPlace["chapter"];

/** Список из запроса полностью заменяет варианты: с id - обновить, без id - создать, остальных удалить. */
async function saveOptions(tx: Tx, questionId: number, input: OptionInput[]) {
  const current = await tx.select().from(questionOptions).where(eq(questionOptions.question_id, questionId));
  const known = new Set(current.map((o) => o.id));
  const kept = new Set<number>();
  for (const [index, option] of input.entries()) {
    const values = {
      body: option.body,
      is_correct: option.is_correct,
      match_id: option.match_id ?? null,
      group: option.group ?? null,
      order: option.order ?? index,
      ...(option.image_url !== undefined && { image_url: toStored(option.image_url) }),
    };
    if (option.id && known.has(option.id) && !kept.has(option.id)) {
      kept.add(option.id);
      await tx.update(questionOptions).set(values).where(eq(questionOptions.id, option.id));
    } else {
      await tx.insert(questionOptions).values({ ...values, question_id: questionId });
    }
  }
  const removed = [...known].filter((optionId) => !kept.has(optionId));
  if (removed.length) await tx.delete(questionOptions).where(inArray(questionOptions.id, removed));
}

/** Пустой вопрос вместе с новым заданием: редактор ждёт, что он уже есть у виджета. */
export async function createBlankQuestion(tx: Tx, widgetId: number, type: TaskType) {
  await tx.insert(questions).values({ widget_id: widgetId, type });
}

export async function createQuestion(user: User, { widget, chapter }: WidgetPlace, input: QuestionInput) {
  if (!isTaskType(widget.type)) throw new AppError(422, "not_a_task");
  const existing = await questionsOfWidget(widget.id);
  // Просьбу создать пустой вопрос, когда такой уже есть, не выполняем, чтобы не плодить пустышки
  const isBlank = !input.body && !input.options?.length && !input.data;
  const same = isBlank && existing.find((q) => q.type === input.type);
  if (same) return { question: same, created: false };

  const questionId = await changeChapter(user, chapter, async (tx) => {
    const [question] = await tx
      .insert(questions)
      .values({
        widget_id: widget.id,
        type: input.type,
        body: input.body ?? "",
        data: toStored(input.data ?? {}),
        points: input.points ?? 1,
        order: existing.length ? Math.max(...existing.map((q) => q.order)) + 1 : 0,
      })
      .returning();
    await saveOptions(tx, question!.id, input.options ?? []);
    return question!.id;
  });
  return { question: await requireQuestion(questionId), created: true };
}

export async function updateQuestion(
  user: User,
  chapter: Chapter,
  questionId: number,
  input: QuestionPatch,
): Promise<FullQuestion> {
  // Правки книги идут по очереди (changeBook), поэтому сохранения подряд не затирают друг друга
  await changeChapter(user, chapter, async (tx) => {
    const [current] = await tx.select().from(questions).where(eq(questions.id, questionId));
    if (!current) throw notFound();
    const type = input.type ?? current.type;
    const onlyData = Object.keys(input).length === 1;
    await tx
      .update(questions)
      .set({
        type,
        body: input.body ?? current.body,
        points: input.points ?? current.points,
        data: input.data ? mergeQuestionData(type, current.data, toStored(input.data), onlyData) : current.data,
      })
      .where(eq(questions.id, questionId));
    if (input.options) await saveOptions(tx, questionId, input.options);
  });
  return requireQuestion(questionId);
}

export async function reorderQuestions(user: User, { widget, chapter }: WidgetPlace, items: OrderList) {
  await changeChapter(user, chapter, async (tx) => {
    for (const { id, order } of items) {
      await tx
        .update(questions)
        .set({ order })
        .where(and(eq(questions.id, id), eq(questions.widget_id, widget.id)));
    }
  });
  return questionsOfWidget(widget.id);
}

export const deleteQuestion = (user: User, chapter: Chapter, questionId: number) =>
  changeChapter(user, chapter, (tx) => tx.delete(questions).where(eq(questions.id, questionId)));

/** Картинка к вопросу или знак рядом с ним; null - убрать. */
export async function setQuestionImage(
  user: User,
  chapter: Chapter,
  questionId: number,
  column: "image_url" | "sign_url",
  url: string | null,
): Promise<FullQuestion> {
  await changeChapter(user, chapter, (tx) =>
    tx.update(questions).set({ [column]: url }).where(eq(questions.id, questionId)),
  );
  return requireQuestion(questionId);
}

export const setOptionImage = (user: User, chapter: Chapter, optionId: number, url: string | null) =>
  changeChapter(user, chapter, (tx) =>
    tx.update(questionOptions).set({ image_url: url }).where(eq(questionOptions.id, optionId)),
  );
