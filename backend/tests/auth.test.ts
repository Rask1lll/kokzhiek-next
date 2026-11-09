import request from "supertest";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { app, client, login, newSchool, setup, teardown } from "./helpers.js";

beforeAll(setup);
afterAll(teardown);

const api = (path: string, body: object, lang = "ru") =>
  request(app).post(`/api/v1${path}`).set("Accept-Language", lang).send(body);
const password = "secret-pass";

it("регистрация, вход, /me, выход", async () => {
  const reg = await api("/register", { name: "Аян", email: "Ayan@Test.kz", password, password_confirmation: password });
  expect(reg.status).toBe(201);
  const me = await client(reg.body.data.token).get("/me");
  expect(me.data).toMatchObject({ name: "Аян", email: "ayan@test.kz", role: { alias: "student", id: 6 } });
  expect(me.data).not.toHaveProperty("password_hash");

  const ok = await api("/login", { email: "ayan@test.kz", password });
  expect(ok.status).toBe(200);
  expect(ok.body).not.toHaveProperty("message"); // фронт считает message ошибкой
  const session = client(ok.body.data.token);
  await session.post("/logout");
  await session.get("/me", 401);

  const bad = await api("/login", { email: "ayan@test.kz", password: "nope" }, "en");
  expect(bad.status).toBe(401);
  expect(bad.body.message).toBe("Wrong email or password");
});

it("ошибки формы регистрации приходят по полям", async () => {
  const res = await api("/register", { name: "", email: "x", password: "123", password_confirmation: "1234" });
  expect(res.status).toBe(422);
  expect(Object.keys(res.body.errors)).toEqual(expect.arrayContaining(["name", "email", "password"]));
  expect(res.body.message).toBeTruthy();
  const mismatch = await api("/register", { name: "A", email: "a@a.kz", password, password_confirmation: "other-pass" });
  expect(mismatch.body.errors.password_confirmation).toEqual(["Пароли не совпадают"]);
  await api("/register", { name: "A", email: "dup@a.kz", password, password_confirmation: password });
  const dup = await api("/register", { name: "A", email: "DUP@a.kz", password, password_confirmation: password });
  expect(dup.body.errors.email).toBeTruthy();
});

it("сброс пароля по коду", async () => {
  await api("/register", { name: "R", email: "reset@test.kz", password, password_confirmation: password });
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  const sent = await api("/password/send-code", { email: "reset@test.kz" });
  expect(sent.body).toMatchObject({ expires_in: 600, message: expect.any(String) });
  const code = /(\d{6})/.exec(String(log.mock.calls.at(-1)?.[0]))![1]!;
  log.mockRestore();

  const unknown = await api("/password/send-code", { email: "nobody@test.kz" });
  expect(unknown.body).toEqual(sent.body); // по ответу не понять, есть ли такой email

  const wrong = code === "000000" ? "111111" : "000000";
  expect((await api("/password/verify-code", { email: "reset@test.kz", code: wrong })).status).toBe(422);
  const verified = await api("/password/verify-code", { email: "reset@test.kz", code });
  expect(verified.body.token).toBeTruthy();
  const next = { email: "reset@test.kz", password: "brand-new-1", password_confirmation: "brand-new-1" };
  expect((await api("/password/reset", { ...next, token: "bad" })).status).toBe(422);
  expect((await api("/password/reset", { ...next, token: verified.body.token })).status).toBe(200);
  expect((await api("/password/reset", { ...next, token: verified.body.token })).status).toBe(422);
  expect((await api("/login", { email: "reset@test.kz", password: "brand-new-1" })).status).toBe(200);
  expect((await api("/login", { email: "reset@test.kz", password })).status).toBe(401);
});

it("код нельзя подобрать перебором", async () => {
  await api("/register", { name: "R", email: "brute@test.kz", password, password_confirmation: password });
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  await api("/password/send-code", { email: "brute@test.kz" });
  const code = /(\d{6})/.exec(String(log.mock.calls.at(-1)?.[0]))![1]!;
  log.mockRestore();
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) await api("/password/verify-code", { email: "brute@test.kz", code: wrong });
  expect((await api("/password/verify-code", { email: "brute@test.kz", code })).status).toBe(422);
});

it("после 10 неверных паролей вход временно закрыт", async () => {
  const attempt = () => api("/login", { email: "lock@test.kz", password: "bad" });
  for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401);
  expect((await attempt()).status).toBe(429);
});

it("школа: ключи, регистрация по ключу, участники", async () => {
  const school = await newSchool();
  const admin = await login("school_admin", school);
  const teacher = await login("teacher", school);
  const stranger = await login("school_admin", await newSchool());
  const [key] = (await admin.post("/activation-keys", { role_type: "student", expires_at: "2099-01-31" })).data;
  expect(key).toMatchObject({ role_type: "student", is_used: false, user: null });
  await admin.post("/activation-keys", { role_type: "student", expires_at: "2001-01-01" }, 422);
  await teacher.post("/activation-keys", { role_type: "student" }, 403);

  const form = { name: "Ученик", password, password_confirmation: password, activation_key: key.key.toLowerCase() };
  const reg = await api("/register", { ...form, email: "pupil@test.kz" });
  expect(reg.status).toBe(201);
  const again = await api("/register", { ...form, email: "pupil2@test.kz" });
  expect(again.body.errors.activation_key).toBeTruthy();
  // Неудачная регистрация не должна оставить пользователя
  expect((await api("/login", { email: "pupil2@test.kz", password })).status).toBe(401);

  expect((await admin.get("/activation-keys?status=used")).data).toHaveLength(1);
  expect((await admin.get("/activation-keys?status=active")).data).toHaveLength(0);
  expect((await stranger.get("/activation-keys")).data).toHaveLength(0);
  await admin.del(`/activation-keys/${key.id}`, 400);
  const [spare] = (await admin.post("/activation-keys", { role_type: "teacher" })).data;
  await stranger.del(`/activation-keys/${spare.id}`, 404);
  await admin.del(`/activation-keys/${spare.id}`);

  const members = (await admin.get("/school/members")).data;
  expect(members.map((m: any) => m.role.alias).sort()).toEqual(["student", "teacher"]);
  expect((await teacher.get("/school/members")).data).toHaveLength(1);
  const pupil = members.find((m: any) => m.role.alias === "student");
  const reset = { password: "changed-pass", password_confirmation: "changed-pass" };
  await stranger.post(`/school/members/${pupil.id}/reset-password`, reset, 404);
  await admin.post(`/school/members/${pupil.id}/reset-password`, reset);
  expect((await api("/login", { email: "pupil@test.kz", password: "changed-pass" })).status).toBe(200);
});

it("админка: пользователи, роли, статистика, настройки", async () => {
  const admin = await login("admin");
  const user = await login("student");
  await user.get("/admin/users", 403);
  expect((await admin.get("/admin/roles")).data).toHaveLength(6);
  expect((await admin.get(`/admin/users?search=${user.user.email}`)).data).toHaveLength(1);
  expect((await admin.get("/admin/users?search=%25")).data).toHaveLength(0); // % ищется буквально
  const onlyAdmins = (await admin.get("/admin/users?role_id=1")).data;
  expect(onlyAdmins.every((u: any) => u.role.alias === "admin")).toBe(true);

  const changed = await admin.patch(`/admin/users/${user.user.id}/role`, { role_id: 4 });
  expect(changed.data.role.alias).toBe("school_admin");
  await user.post("/activation-keys", { role_type: "teacher" }); // новому директору сразу завелась школа
  await admin.patch(`/admin/users/${admin.user.id}/role`, { role_id: 6 }, 403);
  await admin.patch(`/admin/users/${user.user.id}/role`, { role_id: 99 }, 422);

  const stats = (await admin.get("/admin/stats")).data;
  expect(stats.totals.users).toBeGreaterThan(1);
  expect(stats.users_by_role).toHaveLength(6);
  expect(stats.books_by_status).toEqual({ draft: 0, pending: 0, published: 0, archived: 0 });

  const settings = (await admin.get("/settings")).data;
  await admin.put("/settings", { ...settings, registration_enabled: false });
  const closed = { name: "A", email: "closed@a.kz", password, password_confirmation: password };
  expect((await api("/register", closed)).status).toBe(403);
  await admin.put("/settings", { ...settings, require_registration_key: true });
  expect((await api("/register", closed)).body.errors.activation_key).toBeTruthy();
  await admin.put("/settings", settings);

  await admin.post(`/admin/users/${user.user.id}/reset-password`, {
    password: "changed-pass",
    password_confirmation: "changed-pass",
  });
  await user.get("/me", 401); // старые токены больше не действуют
});

it("битый JSON, чужой адрес и CORS", async () => {
  const bad = await request(app).post("/api/v1/login").set("Content-Type", "application/json").send("{oops");
  expect(bad.status).toBe(400);
  expect(bad.body.success).toBe(false);
  expect((await request(app).get("/nope")).status).toBe(404);
  const cors = await request(app).options("/api/v1/me").set("Origin", "http://front.test").set("Access-Control-Request-Method", "PATCH").set("Access-Control-Request-Headers", "authorization,accept-language");
  expect(cors.headers["access-control-allow-origin"]).toBe("http://front.test");
  expect(cors.headers["access-control-allow-headers"]).toContain("accept-language");
});
