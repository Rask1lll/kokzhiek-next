import { Router } from "express";
import { idParam, ok, parse } from "../../shared/http.js";
import { accessBook } from "../access/index.js";
import { wordInput, wordPatch } from "./glossary.schemas.js";
import { createWord, deleteWord, getWord, listWords, updateWord } from "./glossary.service.js";

export const glossaryRouter = Router();

glossaryRouter.get("/books/:id/glossary", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, await listWords(book.id));
});

glossaryRouter.get("/books/:id/glossary/:wordId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, await getWord(book.id, idParam(req, "wordId")));
});

glossaryRouter.post("/books/:id/glossary", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  ok(res, await createWord(req.user, book.id, parse(wordInput, req.body)), 201);
});

glossaryRouter.put("/books/:id/glossary/:wordId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const body = parse(wordPatch, req.body);
  ok(res, await updateWord(req.user, book.id, idParam(req, "wordId"), body));
});

glossaryRouter.delete("/books/:id/glossary/:wordId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await deleteWord(req.user, book.id, idParam(req, "wordId"));
  ok(res);
});
