import { Router } from "express";
import { ok, parse } from "../../shared/http.js";
import { localeOf, t } from "../../shared/i18n.js";
import { profileOut } from "../users/index.js";
import { limitAttempts, requireAuth } from "./auth.middleware.js";
import { loginInput, registerInput, resetPasswordInput, sendCodeInput, verifyCodeInput } from "./auth.schemas.js";
import { login, register } from "./auth.service.js";
import { CODE_TTL_SECONDS, resetPassword, sendResetCode, verifyResetCode } from "./password-reset.service.js";
import { revokeToken } from "./tokens.service.js";

const MINUTE = 60_000;
export const authRouter = Router();

authRouter.post("/login", limitAttempts(10, 5 * MINUTE, true), async (req, res) => {
  const { email, password } = parse(loginInput, req.body);
  // Поля message здесь быть не должно: фронт считает его ошибкой
  ok(res, { token: await login(email, password) });
});

authRouter.post("/register", async (req, res) => {
  ok(res, { token: await register(parse(registerInput, req.body)) }, 201);
});

authRouter.get("/me", requireAuth, (req, res) => ok(res, profileOut(req.user, localeOf(req))));

authRouter.post("/logout", requireAuth, async (req, res) => {
  await revokeToken(req.token);
  ok(res);
});

// Ответы /password/*: фронт читает поля из корня, а не из data

authRouter.post("/password/send-code", limitAttempts(5, 10 * MINUTE), async (req, res) => {
  const { email } = parse(sendCodeInput, req.body);
  await sendResetCode(email, localeOf(req));
  res.json({ success: true, message: t(localeOf(req), "code_sent"), expires_in: CODE_TTL_SECONDS });
});

authRouter.post("/password/verify-code", async (req, res) => {
  const { email, code } = parse(verifyCodeInput, req.body);
  const token = await verifyResetCode(email, code);
  res.json({ success: true, message: t(localeOf(req), "code_ok"), token, expires_in: CODE_TTL_SECONDS });
});

authRouter.post("/password/reset", async (req, res) => {
  const { email, token, password } = parse(resetPasswordInput, req.body);
  await resetPassword(email, token, password);
  res.json({ success: true, message: t(localeOf(req), "password_changed") });
});
