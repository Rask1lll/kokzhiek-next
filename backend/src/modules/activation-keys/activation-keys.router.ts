import { Router } from "express";
import { requireRole, schoolOf } from "../../shared/current-user.js";
import { idParam, ok, parse } from "../../shared/http.js";
import { keyInput, keysQuery } from "./activation-keys.schemas.js";
import { createKey, deleteKey, listKeys } from "./activation-keys.service.js";

export const activationKeysRouter = Router();
const schoolAdmin = requireRole("school_admin");

activationKeysRouter.get("/activation-keys", schoolAdmin, async (req, res) => {
  const query = parse(keysQuery, req.query);
  ok(res, await listKeys(schoolOf(req.user), query));
});

activationKeysRouter.post("/activation-keys", schoolAdmin, async (req, res) => {
  const body = parse(keyInput, req.body);
  // Фронт ждёт список, хотя ключ создаётся один
  ok(res, [await createKey(schoolOf(req.user), body)], 201);
});

activationKeysRouter.delete("/activation-keys/:id", schoolAdmin, async (req, res) => {
  await deleteKey(schoolOf(req.user), idParam(req));
  ok(res);
});
