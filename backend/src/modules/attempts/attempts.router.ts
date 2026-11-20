import { Router } from "express";
import { idParam, ok, parse } from "../../shared/http.js";
import { answerInput } from "./attempts.schemas.js";
import { answerQuestion, completeAttempt, openAttempt, startAttempt } from "./attempts.service.js";

export const attemptsRouter = Router();

attemptsRouter.post("/widgets/:id/attempts/start", async (req, res) => {
  ok(res, await startAttempt(req.user, idParam(req)), 201);
});

attemptsRouter.post("/attempts/:id/answer", async (req, res) => {
  const attempt = await openAttempt(req.user, idParam(req));
  ok(res, await answerQuestion(attempt, parse(answerInput, req.body)));
});

attemptsRouter.post("/attempts/:id/complete", async (req, res) => {
  ok(res, await completeAttempt(await openAttempt(req.user, idParam(req))));
});
