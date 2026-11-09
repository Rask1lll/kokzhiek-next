import { Router } from "express";
import { requireRole } from "../../shared/current-user.js";
import { idParam, ok, parse } from "../../shared/http.js";
import { localeOf } from "../../shared/i18n.js";
import { receiveFile, requireFile } from "../../shared/uploads.js";
import { accessBook } from "../access/index.js";
import { changeStatus, moderates } from "./book-status.service.js";
import { bookInput, bookPatch, booksQuery, copyInput, statusInput } from "./books.schemas.js";
import { checkBooksLimit, createBook, deleteBook, duplicateBook, listBooks, setCover, updateBook } from "./books.service.js";
import { bookOut, booksOut, bookWithContent } from "./books.view.js";

export const booksRouter = Router();
const author = requireRole("author");

booksRouter.get("/books", async (req, res) => {
  const rows = await listBooks(req.user, parse(booksQuery, req.query));
  ok(res, await booksOut(rows, localeOf(req)));
});

booksRouter.post("/books", author, async (req, res) => {
  await checkBooksLimit(req.user.id);
  const cover = await receiveFile(req, res, "cover", "image");
  const bookId = await createBook(req.user, parse(bookInput, req.body), cover);
  ok(res, await bookWithContent(bookId, localeOf(req)), 201);
});

booksRouter.get("/books/:id", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, await bookWithContent(book.id, localeOf(req)));
});

booksRouter.put("/books/:id", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await updateBook(req.user, book, parse(bookPatch, req.body));
  ok(res, await bookWithContent(book.id, localeOf(req)));
});

booksRouter.delete("/books/:id", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "own");
  await deleteBook(book.id);
  ok(res);
});

booksRouter.post("/books/:id/cover", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await setCover(req.user, book.id, await requireFile(req, res, "cover", "image"));
  ok(res, await bookOut(book.id, localeOf(req)));
});

booksRouter.delete("/books/:id/cover", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "edit");
  await setCover(req.user, book.id, null);
  ok(res, await bookOut(book.id, localeOf(req)));
});

booksRouter.patch("/books/:id/status", async (req, res) => {
  const body = parse(statusInput, req.body);
  // Модератор меняет статус чужих книг, хотя править их не может
  const book = await accessBook(req.user, idParam(req), moderates(req.user) ? "view" : "edit");
  await changeStatus(req.user, book, body);
  ok(res, await bookOut(book.id, localeOf(req)));
});

booksRouter.post("/books/:id/duplicate", author, async (req, res) => {
  const source = await accessBook(req.user, idParam(req), "view");
  const { title } = parse(copyInput, req.body);
  const copyId = await duplicateBook(req.user, source, title, localeOf(req));
  ok(res, await bookWithContent(copyId, localeOf(req)), 201);
});
