import { config } from "./config.js";

const STORAGE = "/storage/";

function mapStrings(value: unknown, fn: (s: string) => string): unknown {
  if (typeof value === "string") return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapStrings(v, fn)]));
  }
  return value;
}

/** В базе лежат пути /storage/..., наружу уходят полные ссылки: домен можно сменить без правки базы. */
export const toPublic = <T>(value: T): T =>
  mapStrings(value, (s) => (s.startsWith(STORAGE) ? config.appUrl + s : s)) as T;

export const toStored = <T>(value: T): T =>
  mapStrings(value, (s) => (s.startsWith(config.appUrl + STORAGE) ? s.slice(config.appUrl.length) : s)) as T;
