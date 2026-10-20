import { Router } from "express";
import { requireRole } from "../../shared/current-user.js";
import { ok, parse } from "../../shared/http.js";
import { settingsInput } from "./settings.schemas.js";
import { getSettings, saveSettings } from "./settings.service.js";

export const settingsRouter = Router();
const admin = requireRole("admin");

settingsRouter.get("/settings", admin, async (_req, res) => ok(res, await getSettings()));

settingsRouter.put("/settings", admin, async (req, res) => {
  ok(res, await saveSettings(parse(settingsInput, req.body)));
});
