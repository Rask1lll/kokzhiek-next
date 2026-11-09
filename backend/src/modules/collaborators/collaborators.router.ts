import { Router } from "express";
import { idParam, ok, parse } from "../../shared/http.js";
import { accessBook } from "../access/index.js";
import { collaboratorInput } from "./collaborators.schemas.js";
import { addCollaborator, collaboratorsOf, removeCollaborator } from "./collaborators.service.js";

export const collaboratorsRouter = Router();

collaboratorsRouter.get("/books/:id/collaborators", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, (await collaboratorsOf([book.id])).get(book.id));
});

collaboratorsRouter.post("/books/:id/collaborators", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "own");
  const { email } = parse(collaboratorInput, req.body);
  ok(res, await addCollaborator(book, email), 201);
});

collaboratorsRouter.delete("/books/:id/collaborators/:userId", async (req, res) => {
  const userId = idParam(req, "userId");
  // Соавтор может выйти из книги сам
  const book = await accessBook(req.user, idParam(req), userId === req.user.id ? "edit" : "own");
  await removeCollaborator(book.id, userId);
  ok(res);
});
