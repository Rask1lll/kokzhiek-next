import { Router } from "express";
import { GRADE_IDS } from "../../shared/constants.js";
import { ok } from "../../shared/http.js";
import { gradeOut, localeOf } from "../../shared/i18n.js";
import { listSubjects } from "./catalog.service.js";

export const catalogRouter = Router();

catalogRouter.get("/subjects", async (_req, res) => ok(res, await listSubjects()));
catalogRouter.get("/grades", (req, res) => ok(res, GRADE_IDS.map((g) => gradeOut(g, localeOf(req)))));
