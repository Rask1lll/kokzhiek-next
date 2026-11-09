import { Router } from "express";
import { idParam, ok, parse } from "../../shared/http.js";
import { orderList } from "../../shared/schemas.js";
import { accessBook, accessChapter, accessSection } from "../access/index.js";
import { createChapter, deleteChapter, updateChapter } from "./chapters.service.js";
import { reorderBookChapters, reorderContent, reorderSectionChapters, reorderSections } from "./order.service.js";
import { chapterInput, chapterPatch, contentOrder, sectionInput } from "./outline.schemas.js";
import { outlineOf } from "./outline.service.js";
import { createSection, deleteSection, renameSection } from "./sections.service.js";

export const outlineRouter = Router();

// ---------- Разделы ----------

outlineRouter.get("/books/:id/sections", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, (await outlineOf(book.id)).sections);
});

outlineRouter.post("/books/:id/sections", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const { title } = parse(sectionInput, req.body);
  ok(res, await createSection(req.user, book.id, title), 201);
});

outlineRouter.put("/sections/:id", async (req, res) => {
  const { section } = await accessSection(req.user, idParam(req), "edit");
  const { title } = parse(sectionInput, req.body);
  ok(res, await renameSection(req.user, section, title));
});

outlineRouter.delete("/sections/:id", async (req, res) => {
  const { section } = await accessSection(req.user, idParam(req), "edit");
  await deleteSection(req.user, section);
  ok(res);
});

// ---------- Главы ----------

outlineRouter.post("/books/:id/chapters", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  ok(res, await createChapter(req.user, book.id, parse(chapterInput, req.body)), 201);
});

outlineRouter.put("/chapters/:id", async (req, res) => {
  const { chapter } = await accessChapter(req.user, idParam(req), "edit");
  ok(res, await updateChapter(req.user, chapter, parse(chapterPatch, req.body)));
});

outlineRouter.delete("/chapters/:id", async (req, res) => {
  const { chapter } = await accessChapter(req.user, idParam(req), "edit");
  await deleteChapter(req.user, chapter);
  ok(res);
});

// ---------- Порядок ----------

outlineRouter.put("/books/:id/content/order", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await reorderContent(req.user, book.id, parse(contentOrder, req.body));
  ok(res);
});

outlineRouter.put("/books/:id/sections/order", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await reorderSections(req.user, book.id, parse(orderList, req.body));
  ok(res);
});

outlineRouter.put("/books/:id/chapters/order", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await reorderBookChapters(req.user, book.id, parse(orderList, req.body));
  ok(res);
});

outlineRouter.put("/sections/:id/chapters/order", async (req, res) => {
  const { section } = await accessSection(req.user, idParam(req), "edit");
  await reorderSectionChapters(req.user, section, parse(orderList, req.body));
  ok(res);
});
