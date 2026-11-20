import { Router } from "express";
import type { User } from "../../shared/current-user.js";
import { notFound } from "../../shared/errors.js";
import { idParam, ok, parse } from "../../shared/http.js";
import { orderList } from "../../shared/schemas.js";
import { toPublic } from "../../shared/storage.js";
import { requireFile } from "../../shared/uploads.js";
import { accessOption, accessQuestion, accessWidget } from "../access/index.js";
import { hideAnswers } from "./grading.js";
import { questionsOfWidget, requireQuestion, type FullQuestion } from "./questions.queries.js";
import { questionInput, questionPatch } from "./questions.schemas.js";
import {
  createQuestion,
  deleteQuestion,
  reorderQuestions,
  setOptionImage,
  setQuestionImage,
  updateQuestion,
} from "./questions.service.js";
import { optionOut, questionOut } from "./questions.view.js";

export const questionsRouter = Router();

/** Ученику правильные ответы не отдаём. */
const visibleTo = (user: User, question: FullQuestion) =>
  user.role === "student" ? hideAnswers(questionOut(question)) : questionOut(question);

// ---------- Вопросы ----------

questionsRouter.get("/widgets/:id/questions", async (req, res) => {
  const { widget } = await accessWidget(req.user, idParam(req), "view");
  ok(res, (await questionsOfWidget(widget.id)).map((q) => visibleTo(req.user, q)));
});

questionsRouter.post("/widgets/:id/questions", async (req, res) => {
  const place = await accessWidget(req.user, idParam(req), "edit");
  const { question, created } = await createQuestion(req.user, place, parse(questionInput, req.body));
  ok(res, questionOut(question), created ? 201 : 200);
});

questionsRouter.put("/widgets/:id/questions/reorder", async (req, res) => {
  const place = await accessWidget(req.user, idParam(req), "edit");
  ok(res, (await reorderQuestions(req.user, place, parse(orderList, req.body))).map(questionOut));
});

questionsRouter.get("/questions/:id", async (req, res) => {
  const { question } = await accessQuestion(req.user, idParam(req), "view");
  ok(res, visibleTo(req.user, await requireQuestion(question.id)));
});

questionsRouter.put("/questions/:id", async (req, res) => {
  const { question, chapter } = await accessQuestion(req.user, idParam(req), "edit");
  ok(res, questionOut(await updateQuestion(req.user, chapter, question.id, parse(questionPatch, req.body))));
});

questionsRouter.delete("/questions/:id", async (req, res) => {
  const { question, chapter } = await accessQuestion(req.user, idParam(req), "edit");
  await deleteQuestion(req.user, chapter, question.id);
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
    const updated = await setQuestionImage(req.user, chapter, question.id, column, url);
    ok(res, { [column]: toPublic(url), question: questionOut(updated) });
  });

  questionsRouter.delete(`/questions/:id/${path}`, async (req, res) => {
    const { question, chapter } = await accessQuestion(req.user, idParam(req), "edit");
    ok(res, questionOut(await setQuestionImage(req.user, chapter, question.id, column, null)));
  });
}

async function fullOption(questionId: number, optionId: number) {
  const { options } = await requireQuestion(questionId);
  const index = options.findIndex((o) => o.id === optionId);
  if (index === -1) throw notFound();
  return optionOut(options[index]!, index);
}

questionsRouter.post("/options/:id/image", async (req, res) => {
  const { option, chapter } = await accessOption(req.user, idParam(req), "edit");
  const url = await requireFile(req, res, "image", "image");
  await setOptionImage(req.user, chapter, option.id, url);
  ok(res, { image_url: toPublic(url), option: await fullOption(option.question_id, option.id) });
});

questionsRouter.delete("/options/:id/image", async (req, res) => {
  const { option, chapter } = await accessOption(req.user, idParam(req), "edit");
  await setOptionImage(req.user, chapter, option.id, null);
  ok(res, await fullOption(option.question_id, option.id));
});
