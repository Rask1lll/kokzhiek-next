import { and, desc, eq, max, sql } from "drizzle-orm";
import { isTaskType } from "../../shared/constants.js";
import type { User } from "../../shared/current-user.js";
import { db } from "../../shared/db/index.js";
import { attemptAnswers, attempts } from "../../shared/db/schema.js";
import { AppError, fieldError, forbidden, notFound } from "../../shared/errors.js";
import { accessWidget } from "../access/index.js";
import { gradeAnswer, questionById, questionsOfWidget } from "../questions/index.js";
import type { AnswerInput } from "./attempts.schemas.js";

type AttemptRow = typeof attempts.$inferSelect;

const attemptOut = (a: AttemptRow) => ({
  id: a.id,
  attempt_number: a.attempt_number,
  status: a.status,
  started_at: a.started_at,
  finished_at: a.finished_at ?? undefined,
  score: a.score ?? undefined,
  max_score: a.max_score ?? undefined,
});

export async function startAttempt(user: User, widgetId: number) {
  const { widget } = await accessWidget(user, widgetId, "view");
  if (!isTaskType(widget.type)) throw new AppError(422, "not_a_task");
  const mine = and(eq(attempts.widget_id, widget.id), eq(attempts.user_id, user.id));
  const findOpen = async () => {
    const [open] = await db
      .select()
      .from(attempts)
      .where(and(mine, eq(attempts.status, "in_progress")))
      .orderBy(desc(attempts.id))
      .limit(1);
    return open;
  };
  // После перезагрузки страницы ученик продолжает ту же попытку
  let attempt = await findOpen();
  if (!attempt) {
    const [last] = await db.select({ value: max(attempts.attempt_number) }).from(attempts).where(mine);
    [attempt] = await db
      .insert(attempts)
      .values({ widget_id: widget.id, user_id: user.id, attempt_number: (last?.value ?? 0) + 1 })
      .onConflictDoNothing()
      .returning();
    // Двойной клик: попытку создал параллельный запрос
    attempt ??= await findOpen();
  }
  if (!attempt) throw notFound();
  return attemptOut(attempt);
}

/** Своя незавершённая попытка по заданию, которое человек всё ещё может читать. */
export async function openAttempt(user: User, attemptId: number): Promise<AttemptRow> {
  const [attempt] = await db.select().from(attempts).where(eq(attempts.id, attemptId));
  if (!attempt) throw notFound();
  if (attempt.user_id !== user.id) throw forbidden();
  if (attempt.status !== "in_progress") throw new AppError(422, "attempt_finished");
  await accessWidget(user, attempt.widget_id, "view");
  return attempt;
}

async function scoreOf(attempt: AttemptRow) {
  const [sum] = await db
    .select({ score: sql<number>`coalesce(sum(${attemptAnswers.points_earned}), 0)::int` })
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attempt_id, attempt.id));
  const all = await questionsOfWidget(attempt.widget_id);
  // Вопросы без проверки (открытый ответ без эталона) в максимум не входят
  const max_score = all.filter((q) => gradeAnswer(q, {}) !== null).reduce((total, q) => total + q.points, 0);
  return { score: sum!.score, max_score };
}

export async function answerQuestion(attempt: AttemptRow, input: AnswerInput) {
  const question = await questionById(input.question_id);
  if (!question || question.widget_id !== attempt.widget_id) throw fieldError("question_id", "v_invalid");
  const verdict = gradeAnswer(question, input.data);
  const row = {
    data: input.data,
    is_correct: verdict ?? true,
    points_earned: verdict ? question.points : 0,
    answered_at: new Date(),
  };
  await db
    .insert(attemptAnswers)
    .values({ attempt_id: attempt.id, question_id: question.id, ...row })
    .onConflictDoUpdate({ target: [attemptAnswers.attempt_id, attemptAnswers.question_id], set: row });
  await db.update(attempts).set(await scoreOf(attempt)).where(eq(attempts.id, attempt.id));
  return { is_correct: row.is_correct, points_earned: row.points_earned };
}

export async function completeAttempt(attempt: AttemptRow) {
  const [done] = await db
    .update(attempts)
    .set({ status: "completed", finished_at: new Date(), ...(await scoreOf(attempt)) })
    .where(eq(attempts.id, attempt.id))
    .returning();
  return attemptOut(done!);
}
