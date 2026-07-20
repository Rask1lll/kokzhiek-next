import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { unlink } from "node:fs/promises";
import path from "node:path";
import type { Request, Response } from "express";
import multer from "multer";
import { config } from "../config.js";
import { AppError, fieldError } from "./http.js";

const IMAGES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};
const MEDIA: Record<string, string> = {
  ...IMAGES,
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/ogg": "ogv",
  "video/quicktime": "mov",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/ogg": "ogg",
  "audio/webm": "weba",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/flac": "flac",
};
const MB = 1024 * 1024;

const uploadsDir = path.join(config.storageDir, "uploads");

function uploader(types: Record<string, string>, limit: number) {
  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, done) => {
        mkdirSync(uploadsDir, { recursive: true });
        done(null, uploadsDir);
      },
      filename: (_req, file, done) => done(null, `${randomUUID()}.${types[file.mimetype]}`),
    }),
    limits: { fileSize: limit, files: 1 },
    fileFilter: (_req, file, done) => {
      if (Object.hasOwn(types, file.mimetype)) done(null, true);
      else done(new AppError(422, "file_type", {}, file.fieldname));
    },
  });
}

const uploaders = { image: uploader(IMAGES, 15 * MB), media: uploader(MEDIA, 300 * MB) };

/**
 * Принимает файл из multipart-запроса и возвращает его путь вида /storage/uploads/...
 * Вызывать после проверки прав: до неё на диск ничего писать нельзя.
 */
export async function receiveFile(
  req: Request,
  res: Response,
  field: string,
  kind: keyof typeof uploaders,
): Promise<string | null> {
  if (!req.is("multipart/form-data")) return null;
  await new Promise<void>((resolve, reject) => {
    uploaders[kind].single(field)(req, res, (err: unknown) => (err ? reject(err) : resolve()));
  });
  const file = req.file;
  if (!file) return null;
  // Запрос закончился ошибкой - файл никому не нужен
  res.on("finish", () => {
    if (res.statusCode >= 400) void unlink(file.path).catch(() => {});
  });
  return `/storage/uploads/${file.filename}`;
}

export async function requireFile(req: Request, res: Response, field: string, kind: keyof typeof uploaders) {
  const url = await receiveFile(req, res, field, kind);
  if (!url) throw fieldError(field, "file_required");
  return url;
}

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
