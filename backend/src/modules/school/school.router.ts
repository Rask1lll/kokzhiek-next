import { Router } from "express";
import { requireRole, schoolOf } from "../../shared/current-user.js";
import { idParam, ok, parse } from "../../shared/http.js";
import { localeOf, t } from "../../shared/i18n.js";
import { newPassword } from "../../shared/schemas.js";
import { setPassword } from "../users/index.js";
import { membersQuery } from "./school.schemas.js";
import { listMembers, requireMember } from "./school.service.js";

export const schoolRouter = Router();

schoolRouter.get("/school/members", requireRole("school_admin", "teacher"), async (req, res) => {
  ok(res, await listMembers(req.user, parse(membersQuery, req.query), localeOf(req)));
});

schoolRouter.post("/school/members/:userId/reset-password", requireRole("school_admin"), async (req, res) => {
  const member = await requireMember(schoolOf(req.user), idParam(req, "userId"));
  await setPassword(member.id, parse(newPassword, req.body).password);
  ok(res, { message: t(localeOf(req), "password_changed") });
});
