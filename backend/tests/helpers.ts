import { randomUUID } from "node:crypto";
import request from "supertest";
import { eq } from "drizzle-orm";
import { createApp } from "../src/app.js";
import { closeDb, connectDb, db } from "../src/shared/db/index.js";
import { schools, users } from "../src/shared/db/schema.js";
import { seed } from "../src/shared/db/seed.js";
import type { RoleAlias } from "../src/shared/constants.js";
import { issueToken } from "../src/modules/auth/index.js";

export const app = createApp();
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

export async function setup() {
  // TEST_DATABASE_URL - прогнать те же тесты на настоящем Postgres
  await connectDb(process.env.TEST_DATABASE_URL || null, "memory://");
  await seed(false);
}
export const teardown = closeDb;

type Method = "get" | "post" | "put" | "patch" | "delete";
export type Client = Awaited<ReturnType<typeof login>>;

/** Клиент с токеном: проверяет статус и возвращает тело ответа. */
export function client(token: string) {
  const call = async (method: Method, path: string, body?: unknown, status?: number) => {
    const req = request(app)[method](`/api/v1${path}`).set("Authorization", `Bearer ${token}`);
    const res = await (body === undefined ? req : req.send(body as object));
    const okStatus = status ? res.status === status : res.status < 300;
    if (!okStatus) throw new Error(`${method} ${path}: ${res.status} ${JSON.stringify(res.body)}`);
    return res.body;
  };
  return {
    token,
    get: (path: string, status?: number) => call("get", path, undefined, status),
    post: (path: string, body: unknown = {}, status?: number) => call("post", path, body, status),
    put: (path: string, body: unknown, status?: number) => call("put", path, body, status),
    patch: (path: string, body: unknown, status?: number) => call("patch", path, body, status),
    del: (path: string, status?: number) => call("delete", path, undefined, status),
    upload: (path: string, field: string, file = PNG, name = "a.png", type = "image/png") =>
      request(app)
        .post(`/api/v1${path}`)
        .set("Authorization", `Bearer ${token}`)
        .attach(field, file, { filename: name, contentType: type }),
  };
}

export async function login(role: RoleAlias, schoolId?: number) {
  const [user] = await db
    .insert(users)
    .values({
      name: `Test ${role}`,
      email: `${role}-${randomUUID()}@test.kz`,
      password_hash: "x:00",
      role,
      school_id: schoolId ?? null,
    })
    .returning();
  return { ...client(await issueToken(user!.id)), user: user! };
}

export async function newSchool() {
  const [school] = await db.insert(schools).values({ name: "Школа" }).returning();
  return school!.id;
}

export const setRole = (userId: number, role: RoleAlias) =>
  db.update(users).set({ role }).where(eq(users.id, userId));

/** Книга с одной главой и блоком. */
export async function makeBook(author: Client, title = "Книга") {
  const book = (await author.post("/books", { title })).data;
  const chapter = (await author.post(`/books/${book.id}/chapters`, { title: "Глава 1" })).data;
  const block = (await author.post(`/chapters/${chapter.id}/blocks`, { layout_type: "full" })).data;
  return { book, chapter, block };
}

export async function publish(author: Client, bookId: number) {
  const moderator = await login("moderator");
  await author.patch(`/books/${bookId}/status`, { status: "pending" });
  await moderator.patch(`/books/${bookId}/status`, { status: "published" });
}
