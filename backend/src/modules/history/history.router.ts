import { Router } from "express";
import { idParam, ok, parse } from "../../shared/http.js";
import { localeOf } from "../../shared/i18n.js";
import { accessBook } from "../access/index.js";
import { bookWithContent } from "../books/index.js";
import { compareQuery, restoreInput } from "./history.schemas.js";
import { compareVersions, listEvents, listSessions, restoreBook } from "./history.service.js";

export const historyRouter = Router();

historyRouter.get("/books/:id/history/events", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  ok(res, await listEvents(book.id, localeOf(req)));
});

historyRouter.get("/books/:id/history/sessions", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  ok(res, await listSessions(book.id));
});

historyRouter.get("/books/:id/history/sessions/:sessionId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  ok(res, await listEvents(book.id, localeOf(req), idParam(req, "sessionId")));
});

historyRouter.post("/books/:id/history/restore", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await restoreBook(req.user, book.id, parse(restoreInput, req.body));
  ok(res, await bookWithContent(book.id, localeOf(req)));
});

historyRouter.post("/books/:id/history/restore/session/:sessionId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await restoreBook(req.user, book.id, { session: idParam(req, "sessionId") });
  ok(res, await bookWithContent(book.id, localeOf(req)));
});

historyRouter.get("/books/:id/history/compare", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  const { from, to } = parse(compareQuery, req.query);
  ok(res, await compareVersions(book.id, from, to));
});
