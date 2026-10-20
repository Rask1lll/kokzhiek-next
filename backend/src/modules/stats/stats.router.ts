import { Router } from "express";
import { requireRole } from "../../shared/current-user.js";
import { ok } from "../../shared/http.js";
import { localeOf } from "../../shared/i18n.js";
import { siteStats } from "./stats.service.js";

export const statsRouter = Router();

statsRouter.get("/admin/stats", requireRole("admin"), async (req, res) => ok(res, await siteStats(localeOf(req))));
