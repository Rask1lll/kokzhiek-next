import { Router } from "express";
import { idParam, ok, parse } from "../../shared/http.js";
import { localeOf } from "../../shared/i18n.js";
import { orderList } from "../../shared/schemas.js";
import { receiveFile, requireFile } from "../../shared/uploads.js";
import { accessBlock, accessBook, accessChapter, accessWidget } from "../access/index.js";
import { createBlock, deleteBlock, reorderBlocks, updateBlock } from "./blocks.service.js";
import {
  blockInput,
  blockPatch,
  childrenOrder,
  moveInput,
  swapInput,
  widgetForm,
  widgetInput,
  widgetPatch,
} from "./constructor.schemas.js";
import { constructorState } from "./constructor.service.js";
import {
  createWidget,
  deleteWidget,
  moveWidget,
  reorderChildren,
  reorderWidgets,
  setWidgetFile,
  swapWidgets,
  updateWidget,
} from "./widgets.service.js";

export const constructorRouter = Router();

constructorRouter.get("/books/:id/constructor", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, await constructorState(book.id, null, localeOf(req)));
});

constructorRouter.get("/books/:id/constructor/chapters/:chapterId", async (req, res) => {
  const book = await accessBook(req.user, idParam(req), "view");
  ok(res, await constructorState(book.id, idParam(req, "chapterId"), localeOf(req)));
});

// ---------- Блоки ----------

constructorRouter.post("/chapters/:id/blocks", async (req, res) => {
  const { chapter } = await accessChapter(req.user, idParam(req), "edit");
  const { layout_type } = parse(blockInput, req.body);
  ok(res, await createBlock(req.user, chapter, layout_type), 201);
});

constructorRouter.put("/chapters/:id/blocks/order", async (req, res) => {
  const { chapter } = await accessChapter(req.user, idParam(req), "edit");
  ok(res, await reorderBlocks(req.user, chapter, parse(orderList, req.body)));
});

constructorRouter.put("/blocks/:id", async (req, res) => {
  const place = await accessBlock(req.user, idParam(req), "edit");
  ok(res, await updateBlock(req.user, place, parse(blockPatch, req.body)));
});

constructorRouter.delete("/blocks/:id", async (req, res) => {
  await deleteBlock(req.user, await accessBlock(req.user, idParam(req), "edit"));
  ok(res);
});

// ---------- Виджеты ----------

constructorRouter.post("/blocks/:id/widgets", async (req, res) => {
  const place = await accessBlock(req.user, idParam(req), "edit");
  const file = await receiveFile(req, res, "file", "media");
  const body = parse(req.is("multipart/form-data") ? widgetForm : widgetInput, req.body);
  ok(res, await createWidget(req.user, place, body, file), 201);
});

constructorRouter.put("/widgets/:id", async (req, res) => {
  const place = await accessWidget(req.user, idParam(req), "edit");
  ok(res, await updateWidget(req.user, place, parse(widgetPatch, req.body)));
});

constructorRouter.post("/widgets/:id", async (req, res) => {
  const place = await accessWidget(req.user, idParam(req), "edit");
  ok(res, await setWidgetFile(req.user, place, await requireFile(req, res, "file", "media")));
});

constructorRouter.delete("/widgets/:id", async (req, res) => {
  await deleteWidget(req.user, await accessWidget(req.user, idParam(req), "edit"));
  ok(res);
});

constructorRouter.put("/widgets/:id/move-to-block", async (req, res) => {
  const place = await accessWidget(req.user, idParam(req), "edit");
  const body = parse(moveInput, req.body);
  const target = await accessBlock(req.user, body.block_id, "edit");
  ok(res, await moveWidget(req.user, place, target, body));
});

constructorRouter.put("/blocks/:id/widgets/reorder", async (req, res) => {
  const place = await accessBlock(req.user, idParam(req), "edit");
  ok(res, await reorderWidgets(req.user, place, parse(orderList, req.body)));
});

constructorRouter.put("/blocks/:id/widgets/swap", async (req, res) => {
  const place = await accessBlock(req.user, idParam(req), "edit");
  ok(res, await swapWidgets(req.user, place, parse(swapInput, req.body)));
});

constructorRouter.put("/widgets/:id/children/reorder", async (req, res) => {
  const place = await accessWidget(req.user, idParam(req), "edit");
  ok(res, await reorderChildren(req.user, place, parse(childrenOrder, req.body)));
});
