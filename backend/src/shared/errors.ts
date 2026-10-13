import type { MessageKey } from "./i18n.js";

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
