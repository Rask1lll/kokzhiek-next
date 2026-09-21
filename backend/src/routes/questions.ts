import { and, desc, eq, inArray, max, sql } from "drizzle-orm";
import { Router, type Request } from "express";
import { z } from "zod";
import { db, type Tx } from "../db/index.js";
import { attemptAnswers, attempts, questionOptions, questions } from "../db/schema.js";
import { isTaskType, TASK_TYPES } from "../lib/constants.js";
import { requireFile, toPublic, toStored } from "../lib/files.js";
import { AppError, fieldError, forbidden, idParam, notFound, ok, parse } from "../lib/http.js";
import { id, json, orderList, position } from "../lib/schemas.js";
import { accessOption, accessQuestion, accessWidget } from "../services/access.js";
import { gradeAnswer, hideAnswers } from "../services/grading.js";
import { recordChange } from "../services/history.js";
import {
  mergeQuestionData,
  optionOut,
  questionById,
  questionOut,
  questionsOfWidget,
  type FullQuestion,
} from "../services/questions.js";

export const questionsRouter = Router();

const optionInput = z.object({
  id: id.nullish(),
  body: z.string().max(10_000).default(""),
  image_url: z.string().max(2000).nullish(),
  is_correct: z.boolean().default(false),
  match_id: z.string().max(255).nullish(),
  group: z.string().max(255).nullish(),
  order: position.optional(),
});
type OptionInput = z.output<typeof optionInput>;

const questionInput = z.object({
  type: z.enum(TASK_TYPES).optional(),
  body: z.string().max(50_000).optional(),
  data: json.nullish(),
  points: z.number().int().min(0).max(10_000).optional(),
  options: z.array(optionInput).max(500).optional(),
});

/** Ученику правильные ответы не отдаём. */
const visible = (req: Request, question: FullQuestion) =>
  req.user.role === "student" ? hideAnswers(questionOut(question)) : questionOut(question);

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

const contentChanged = (req: Request, chapter: { id: number; book_id: number; title: string }) =>
  recordChange(req.user, chapter.book_id, {
    type: "chapter_content",
    entity: `chapter:${chapter.id}`,
    label: chapter.title,
    merge: true,
  });

async function fullQuestion(questionId: number) {
  const question = await questionById(questionId);
  if (!question) throw notFound();
  return question;
}

// ---------- Вопросы ----------

questionsRouter.get("/widgets/:id/questions", async (req, res) => {
  const { widget } = await accessWidget(req.user, idParam(req), "view");
  ok(res, (await questionsOfWidget(widget.id)).map((q) => visible(req, q)));
});

questionsRouter.post("/widgets/:id/questions", async (req, res) => {
  const { widget, chapter } = await accessWidget(req.user, idParam(req), "edit");
  const body = parse(questionInput.required({ type: true }), req.body);
  if (!isTaskType(widget.type)) throw new AppError(422, "not_a_task");

  const existing = await questionsOfWidget(widget.id);
  // Редактор "Порядок" при каждом открытии просит создать пустой вопрос, не дождавшись
  // загрузки списка. Отдаём уже созданный, чтобы не плодить пустышки.
  const isBlank = !body.body && !body.options?.length && !body.data;
  const same = isBlank && existing.find((q) => q.type === body.type);
  if (same) return ok(res, questionOut(same));

  const questionId = await db.transaction(async (tx) => {
    const [question] = await tx
      .insert(questions)
      .values({
        widget_id: widget.id,
        type: body.type,
        body: body.body ?? "",
        data: toStored(body.data ?? {}),
        points: body.points ?? 1,
        order: existing.length ? Math.max(...existing.map((q) => q.order)) + 1 : 0,
      })
      .returning();
    await saveOptions(tx, question!.id, body.options ?? []);
    return question!.id;
  });
  await contentChanged(req, chapter);
  ok(res, questionOut(await fullQuestion(questionId)), 201);
});

questionsRouter.put("/widgets/:id/questions/reorder", async (req, res) => {
  const { widget, chapter } = await accessWidget(req.user, idParam(req), "edit");
  const items = parse(orderList, req.body);
  await db.transaction(async (tx) => {
    for (const q of items) {
      await tx
        .update(questions)
        .set({ order: q.order })
        .where(and(eq(questions.id, q.id), eq(questions.widget_id, widget.id)));
    }
  });
  await contentChanged(req, chapter);
  ok(res, (await questionsOfWidget(widget.id)).map(questionOut));
});

questionsRouter.get("/questions/:id", async (req, res) => {
  const { question } = await accessQuestion(req.user, idParam(req), "view");
  ok(res, visible(req, await fullQuestion(question.id)));
});

questionsRouter.put("/questions/:id", async (req, res) => {
  const { question, chapter } = await accessQuestion(req.user, idParam(req), "edit");
  const body = parse(questionInput, req.body);
  await db.transaction(async (tx) => {
    // Редактор шлёт несколько сохранений подряд: блокируем вопрос, чтобы они не затёрли друг друга
    const [current] = await tx.select().from(questions).where(eq(questions.id, question.id)).for("update");
    if (!current) throw notFound();
    const type = body.type ?? current.type;
    const onlyData = Object.keys(body).length === 1;
    await tx
      .update(questions)
      .set({
        type,
        body: body.body ?? current.body,
        points: body.points ?? current.points,
        data: body.data ? mergeQuestionData(type, current.data, toStored(body.data), onlyData) : current.data,
      })
      .where(eq(questions.id, question.id));
    if (body.options) await saveOptions(tx, question.id, body.options);
  });
  await contentChanged(req, chapter);
  ok(res, questionOut(await fullQuestion(question.id)));
});

questionsRouter.delete("/questions/:id", async (req, res) => {
  const { question, chapter } = await accessQuestion(req.user, idParam(req), "edit");
  await db.delete(questions).where(eq(questions.id, question.id));
  await contentChanged(req, chapter);
  ok(res);
});

// ---------- Картинки ----------

for (const [path, column] of [
  ["image", "image_url"],
  ["sign", "sign_url"],
] as const) {
  questionsRouter.post(`/questions/:id/${path}`, async (req, res) => {
    const { question, chapter } = await accessQuestion(req.user, idParam(req), "edit");
    const url = await requireFile(req, res, "image", "image");
    await db.update(questions).set({ [column]: url }).where(eq(questions.id, question.id));
    await contentChanged(req, chapter);
    ok(res, { [column]: toPublic(url), question: questionOut(await fullQuestion(question.id)) });
  });

  questionsRouter.delete(`/questions/:id/${path}`, async (req, res) => {
    const { question, chapter } = await accessQuestion(req.user, idParam(req), "edit");
    await db.update(questions).set({ [column]: null }).where(eq(questions.id, question.id));
    await contentChanged(req, chapter);
    ok(res, questionOut(await fullQuestion(question.id)));
  });
}

async function fullOption(questionId: number, optionId: number) {
  const { options } = await fullQuestion(questionId);
  const index = options.findIndex((o) => o.id === optionId);
  if (index === -1) throw notFound();
  return optionOut(options[index]!, index);
}

questionsRouter.post("/options/:id/image", async (req, res) => {
  const { option, chapter } = await accessOption(req.user, idParam(req), "edit");
  const url = await requireFile(req, res, "image", "image");
  await db.update(questionOptions).set({ image_url: url }).where(eq(questionOptions.id, option.id));
  await contentChanged(req, chapter);
  ok(res, { image_url: toPublic(url), option: await fullOption(option.question_id, option.id) });
});

questionsRouter.delete("/options/:id/image", async (req, res) => {
  const { option, chapter } = await accessOption(req.user, idParam(req), "edit");
  await db.update(questionOptions).set({ image_url: null }).where(eq(questionOptions.id, option.id));
  await contentChanged(req, chapter);
  ok(res, await fullOption(option.question_id, option.id));
});

// ---------- Попытки ----------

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

questionsRouter.post("/widgets/:id/attempts/start", async (req, res) => {
  const { widget } = await accessWidget(req.user, idParam(req), "view");
  if (!isTaskType(widget.type)) throw new AppError(422, "not_a_task");
  const mine = and(eq(attempts.widget_id, widget.id), eq(attempts.user_id, req.user.id));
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
      .values({ widget_id: widget.id, user_id: req.user.id, attempt_number: (last?.value ?? 0) + 1 })
      .onConflictDoNothing()
      .returning();
    // Двойной клик: попытку создал параллельный запрос
    attempt ??= await findOpen();
  }
  if (!attempt) throw notFound();
  ok(res, attemptOut(attempt), 201);
});

async function ownAttempt(req: Request) {
  const [attempt] = await db.select().from(attempts).where(eq(attempts.id, idParam(req)));
  if (!attempt) throw notFound();
  if (attempt.user_id !== req.user.id) throw forbidden();
  if (attempt.status !== "in_progress") throw new AppError(422, "attempt_finished");
  await accessWidget(req.user, attempt.widget_id, "view");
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

questionsRouter.post("/attempts/:id/answer", async (req, res) => {
  const attempt = await ownAttempt(req);
  const body = parse(z.object({ question_id: id, data: json }), req.body);
  const question = await questionById(body.question_id);
  if (!question || question.widget_id !== attempt.widget_id) throw fieldError("question_id", "v_invalid");
  const verdict = gradeAnswer(question, body.data);
  const row = {
    data: body.data,
    is_correct: verdict ?? true,
    points_earned: verdict ? question.points : 0,
    answered_at: new Date(),
  };
  await db
    .insert(attemptAnswers)
    .values({ attempt_id: attempt.id, question_id: question.id, ...row })
    .onConflictDoUpdate({ target: [attemptAnswers.attempt_id, attemptAnswers.question_id], set: row });
  await db.update(attempts).set(await scoreOf(attempt)).where(eq(attempts.id, attempt.id));
  ok(res, { is_correct: row.is_correct, points_earned: row.points_earned });
});

questionsRouter.post("/attempts/:id/complete", async (req, res) => {
  const attempt = await ownAttempt(req);
  const [done] = await db
    .update(attempts)
    .set({ status: "completed", finished_at: new Date(), ...(await scoreOf(attempt)) })
    .where(eq(attempts.id, attempt.id))
    .returning();
  ok(res, attemptOut(done!));
});
