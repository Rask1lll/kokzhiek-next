import type { ErrorRequestHandler, Request, Response } from "express";
import multer from "multer";
import { z, ZodError } from "zod";
import { isMessageKey, localeOf, t, type Locale, type MessageKey } from "./i18n.js";

type Params = Record<string, string | number>;

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly key: MessageKey,
    readonly params: Params = {},
    /** Поле формы, под которым фронт покажет ошибку */
    readonly field?: string,
  ) {
    super(key);
  }
}

export const forbidden = () => new AppError(403, "forbidden");
export const notFound = () => new AppError(404, "not_found");
export const fieldError = (field: string, key: MessageKey, params?: Params) => new AppError(422, key, params, field);

export function ok(res: Response, data: unknown = null, status = 200) {
  res.status(status).json({ success: true, data, messages: [] });
}

const idSchema = z.coerce.number().int().positive().max(2_147_483_647);

export function idParam(req: Request, name = "id"): number {
  const parsed = idSchema.safeParse(req.params[name]);
  if (!parsed.success) throw notFound();
  return parsed.data;
}

function issueText(locale: Locale, issue: ZodError["issues"][number]): string {
  if (isMessageKey(issue.message)) return t(locale, issue.message);
  switch (issue.code) {
    case "invalid_type":
      return t(locale, issue.input === undefined ? "v_required" : "v_invalid");
    case "too_small":
      return t(locale, issue.origin === "string" ? "v_required" : "v_too_small");
    case "too_big":
      return t(locale, issue.origin === "string" ? "v_too_long" : "v_too_big");
    case "invalid_format":
      return t(locale, issue.format === "email" ? "v_email" : "v_invalid");
    default:
      return t(locale, "v_invalid");
  }
}

/** Проверяет тело или query; при ошибке ответ - 422 с ошибками по полям. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  return schema.parse(input ?? {}, { reportInput: true });
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const locale = localeOf(req);
  const send = (status: number, message: string, errors?: Record<string, string[]>) =>
    res.status(status).json({ success: false, data: null, message, messages: [message], ...(errors && { errors }) });

  if (err instanceof ZodError) {
    const errors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const field = issue.path.join(".") || "body";
      (errors[field] ??= []).push(issueText(locale, issue));
    }
    return send(422, Object.values(errors)[0]?.[0] ?? t(locale, "validation"), errors);
  }
  if (err instanceof AppError) {
    const message = t(locale, err.key, err.params);
    return send(err.status, message, err.field ? { [err.field]: [message] } : undefined);
  }
  if (err instanceof multer.MulterError) {
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    const message = t(locale, tooBig ? "file_size" : "file_required");
    return send(tooBig ? 413 : 422, message, { [err.field ?? "file"]: [message] });
  }
  if (err?.type === "entity.parse.failed") return send(400, t(locale, "bad_json"));
  if (err?.type === "entity.too.large") return send(413, t(locale, "file_size"));
  if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) {
    return send(err.status, t(locale, "v_invalid"));
  }
  console.error(`${req.method} ${req.path}`, err);
  send(500, t(locale, "server_error"));
};
