import request from "supertest";
import { afterAll, beforeAll, expect, it } from "vitest";
import { app, login, makeBook, PNG, publish, setup, teardown, type Client } from "./helpers.js";

let author: Client;
beforeAll(async () => {
  await setup();
  author = await login("author");
});
afterAll(teardown);

it("создание из multipart с обложкой, правка, обложка", async () => {
  const subject = (await author.get("/subjects")).data[0];
  const res = await request(app)
    .post("/api/v1/books")
    .set("Authorization", `Bearer ${author.token}`)
    .field("title", "Алгебра")
    .field("language", "kk")
    .field("grade_id", "5")
    .field("subject_id", String(subject.id))
    .attach("cover", PNG, { filename: "../../evil.png", contentType: "image/png" });
  expect(res.status).toBe(201);
  const book = res.body.data;
  expect(book).toMatchObject({
    title: "Алгебра",
    status: "draft",
    grade: { id: 5, label: "5 класс" },
    subject: { id: subject.id },
    created_by: author.user.id,
    sections: [],
    chapters: [],
  });
  expect(book.cover_image_url).toMatch(/^http:\/\/api\.test\/storage\/uploads\/[\w-]+\.png$/);
  const file = await request(app).get(book.cover_image_url.replace("http://api.test", ""));
  expect(file.status).toBe(200);
  expect(file.headers["cross-origin-resource-policy"]).toBe("cross-origin");

  const saved = await author.put(`/books/${book.id}`, {
    title: "Алгебра 5",
    year: 2027,
    isbn: "978-1",
    settings: { author: "Аян", difficulty: "B1" },
  });
  expect(saved.data).toMatchObject({
    title: "Алгебра 5",
    publication: { year: 2027, isbn: "978-1", is_published: false },
    settings: { author: "Аян", difficulty: "B1" },
  });
  const invalid = await author.put(`/books/${book.id}`, { title: "" }, 422);
  expect(invalid.errors.title).toBeTruthy();
  expect((await author.del(`/books/${book.id}/cover`)).data.cover_image_url).toBeNull();
  expect((await author.upload(`/books/${book.id}/cover`, "cover")).body.data.cover_image_url).toContain("/storage/");
  const text = await author.upload(`/books/${book.id}/cover`, "cover", Buffer.from("<script>"), "x.html", "text/html");
  expect(text.status).toBe(422);
  await author.post("/books", { title: "x", subject_id: 9999 }, 422);
});

it("кто какие книги видит и правит", async () => {
  const { book } = await makeBook(author, "Черновик");
  const [other, student, moderator, admin] = await Promise.all([
    login("author"),
    login("student"),
    login("moderator"),
    login("admin"),
  ]);
  const sees = async (c: Client) => (await c.get("/books")).data.some((b: any) => b.id === book.id);
  expect(await Promise.all([author, other, student, moderator, admin].map(sees))).toEqual([true, false, false, false, true]);
  for (const c of [other, student, moderator]) await c.get(`/books/${book.id}`, 403);
  await student.post("/books", { title: "x" }, 403);

  await student.patch(`/books/${book.id}/status`, { status: "published" }, 403);
  await author.patch(`/books/${book.id}/status`, { status: "published" }, 422); // автор сам не публикует
  await author.patch(`/books/${book.id}/status`, { status: "pending" });
  expect(await sees(moderator)).toBe(true);
  await moderator.patch(`/books/${book.id}/status`, { status: "draft" }, 422); // без причины нельзя
  const rejected = await moderator.patch(`/books/${book.id}/status`, { status: "draft", reason: "Опечатки" });
  expect(rejected.data.rejection_reason).toBe("Опечатки");
  await publish(author, book.id);
  expect((await student.get(`/books/${book.id}`)).data).toMatchObject({ status: "published", rejection_reason: null });
  for (const c of [other, student, moderator, admin]) {
    await c.put(`/books/${book.id}`, { title: "взлом" }, 403);
    await c.del(`/books/${book.id}`, 403);
  }
  await author.del(`/books/${book.id}`);
  await author.get(`/books/${book.id}`, 404);
});

it("поиск, фильтры и сортировка", async () => {
  const writer = await login("author");
  await writer.post("/books", { title: "Физика 100%", grade_id: "7" });
  await writer.post("/books", { title: "Биология", grade_id: "8" });
  const titles = async (query: string) =>
    (await writer.get(`/books?${query}`)).data.filter((b: any) => b.created_by === writer.user.id).map((b: any) => b.title);
  expect(await titles("sort_by=recent&sort_order=desc")).toEqual(["Биология", "Физика 100%"]);
  expect(await titles("sort_by=title&sort_order=desc")).toEqual(["Физика 100%", "Биология"]);
  expect(await titles("search=физ")).toEqual(["Физика 100%"]);
  expect(await titles("search=%25")).toEqual(["Физика 100%"]);
  expect(await titles("grade_id=8&search=")).toEqual(["Биология"]);
  expect(await titles("status=published")).toEqual([]);
});

it("соавторы", async () => {
  const { book } = await makeBook(author, "Совместная");
  const friend = await login("author");
  const student = await login("student");
  await author.post(`/books/${book.id}/collaborators`, { email: "none@x.kz" }, 422);
  await author.post(`/books/${book.id}/collaborators`, { email: student.user.email }, 422);
  const added = await author.post(`/books/${book.id}/collaborators`, { email: friend.user.email.toUpperCase() });
  expect(added.data).toEqual({ id: friend.user.id, name: friend.user.name, email: friend.user.email });
  await author.post(`/books/${book.id}/collaborators`, { email: friend.user.email }, 422);
  await friend.put(`/books/${book.id}`, { title: "Правка соавтора" });
  await friend.del(`/books/${book.id}`, 403);
  await friend.post(`/books/${book.id}/collaborators`, { email: "a@a.kz" }, 403);
  expect((await author.get(`/books/${book.id}`)).data.collaborators).toHaveLength(1);
  await author.del(`/books/${book.id}/collaborators/${friend.user.id}`);
  await friend.get(`/books/${book.id}`, 403);
});

it("разделы, главы и порядок", async () => {
  const book = (await author.post("/books", { title: "Структура" })).data;
  const url = `/books/${book.id}`;
  const section = (await author.post(`${url}/sections`, { title: "Раздел" })).data;
  expect(section).toMatchObject({ title: "Раздел", order: 1, chapters: [] });
  const a = (await author.post(`${url}/chapters`, { title: "А", section_id: section.id })).data;
  const b = (await author.post(`${url}/chapters`, { title: "Б" })).data;
  const c = (await author.post(`${url}/chapters`, { title: "В" })).data;
  expect([a.section_id, b.section_id, b.order, c.order]).toEqual([section.id, null, 2, 3]);

  await author.put(`${url}/content/order`, [
    { type: "chapter", id: c.id, order: 1 },
    { type: "section", id: section.id, order: 2, chapters: [{ id: b.id, order: 1 }, { id: a.id, order: 2 }] },
  ]);
  let state = (await author.get(url)).data;
  expect(state.chapters.map((x: any) => x.id)).toEqual([c.id]);
  expect(state.sections[0].chapters.map((x: any) => x.id)).toEqual([b.id, a.id]);

  const middle = (await author.get(`${url}/constructor/chapters/${b.id}`)).data;
  expect([middle.prev_chapter.id, middle.current_chapter.id, middle.next_chapter.id]).toEqual([c.id, b.id, a.id]);

  await author.put(`/sections/${section.id}/chapters/order`, [{ id: a.id, order: 1 }, { id: b.id, order: 2 }]);
  await author.put(`${url}/sections/order`, [{ id: section.id, order: 5 }]);
  await author.put(`${url}/chapters/order`, [{ id: c.id, order: 6 }]);
  expect((await author.put(`/chapters/${a.id}`, { title: "А2" })).data).toMatchObject({ title: "А2", section_id: section.id });
  expect((await author.put(`/chapters/${a.id}`, { section_id: null })).data.section_id).toBeNull();

  await author.del(`/sections/${section.id}`); // главы остаются без раздела
  state = (await author.get(url)).data;
  expect(state.sections).toEqual([]);
  expect(state.chapters.map((x: any) => x.title)).toEqual(["В", "А2", "Б"]);
  await author.del(`/chapters/${b.id}`);

  // Чужие главы и разделы через порядок не трогаются
  const other = await login("author");
  const foreign = await makeBook(other, "Чужая");
  await author.put(`${url}/content/order`, [{ type: "chapter", id: foreign.chapter.id, order: 9 }]);
  expect((await other.get(`/books/${foreign.book.id}`)).data.chapters[0].order).toBe(1);
  await author.post(`${url}/chapters`, { title: "x", section_id: 99999 }, 422);
});

it("глоссарий: id строками, удаление отвечает JSON", async () => {
  const { book } = await makeBook(author, "Слова");
  const url = `/books/${book.id}/glossary`;
  const word = (await author.post(url, { word: "Алма", translation: "Яблоко", language: "kz" })).data;
  expect(typeof word.id).toBe("string");
  expect((await author.put(`${url}/${word.id}`, { translation: "яблоко" })).data).toMatchObject({ word: "Алма", translation: "яблоко" });
  expect((await author.get(url)).data).toHaveLength(1);
  await author.get(`${url}/${word.id}`);
  expect((await author.del(`${url}/${word.id}`)).success).toBe(true);
  await author.get(`${url}/${word.id}`, 404);
});

it("лимиты из настроек", async () => {
  const admin = await login("admin");
  const settings = (await admin.get("/settings")).data;
  await admin.put("/settings", { ...settings, max_books_per_user: 1, max_chapters_per_book: 1 });
  const writer = await login("author");
  const { book } = await makeBook(writer);
  await writer.post("/books", { title: "2" }, 422);
  await writer.post(`/books/${book.id}/duplicate`, {}, 422);
  await writer.post(`/books/${book.id}/chapters`, { title: "2" }, 422);
  await admin.put("/settings", settings);
});
