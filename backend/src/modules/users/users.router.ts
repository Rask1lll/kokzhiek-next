import { Router } from "express";
import { ROLES } from "../../shared/constants.js";
import { requireRole } from "../../shared/current-user.js";
import { idParam, ok, parse } from "../../shared/http.js";
import { localeOf, roleOut, t } from "../../shared/i18n.js";
import { newPassword } from "../../shared/schemas.js";
import { roleInput, usersQuery } from "./users.schemas.js";
import { changeRole, listUsers, requireUser, setPassword } from "./users.service.js";
import { userOut } from "./users.view.js";

export const usersRouter = Router();
const admin = requireRole("admin");

usersRouter.get("/admin/users", admin, async (req, res) => {
  const users = await listUsers(parse(usersQuery, req.query));
  ok(res, users.map((user) => userOut(user, localeOf(req))));
});

usersRouter.get("/admin/roles", admin, (req, res) => ok(res, ROLES.map((r) => roleOut(r.alias, localeOf(req)))));

usersRouter.patch("/admin/users/:id/role", admin, async (req, res) => {
  const userId = idParam(req);
  const { role_id } = parse(roleInput, req.body);
  ok(res, userOut(await changeRole(req.user, userId, role_id), localeOf(req)));
});

usersRouter.post("/admin/users/:id/reset-password", admin, async (req, res) => {
  const user = await requireUser(idParam(req));
  await setPassword(user.id, parse(newPassword, req.body).password);
  ok(res, { message: t(localeOf(req), "password_changed") });
});
