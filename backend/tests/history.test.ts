import { afterAll, beforeAll, expect, it } from "vitest";
import { login, makeBook, publish, setup, teardown, type Client } from "./helpers.js";

let author: Client;
beforeAll(async () => {
  await setup();
  author = await login("author");
});
afterAll(teardown);

/** Книга со всеми видами связей: раздел, таблица с ячейкой, задание, глоссарий. */
async function richBook() {
  const { book, chapter, block } = await makeBook(author, "Богатая");
  const url = `/books/${book.id}`;
  const section = (await author.post(`${url}/sections`, { title: "Раздел" })).data;
  await author.put(`/chapters/${chapter.id}`, { section_id: section.id });
  const word = (await author.post(`${url}/glossary`, { word: "Алма", translation: "Яблоко" })).data;
  const add = async (type: string, extra = {}) =>
    (await author.post(`/blocks/${block.id}/widgets`, { type, data: {}, ...extra })).data;
  const table = await add("widget_table");
  await add("glossary_text", {
    parent_id: table.id,
    data: { content: `<span data-glossary-word="${word.id}">Алма</span>`, wordIds: [word.id] },
  });
  const quiz = await add("multiple_choice", { row: 1 });
  const [question] = (await author.get(`/widgets/${quiz.id}/questions`)).data;
  await author.put(`/questions/${question.id}`, { body: "Что?", options: [{ body: "1", is_correct: true, order: 0 }] });
  return { book, chapter, block, table, quiz, url, word };
}

const load = async (url: string, chapterId: number) => (await author.get(`${url}/constructor/chapters/${chapterId}`)).data;

it("правки подряд сливаются, события описаны", async () => {
  const { url } = await richBook();
  const events = (await author.get(`${url}/history/events`)).data;
  const content = events.filter((e: any) => e.event_type === "chapter_content");
  expect(content).toHaveLength(2); // блок до раздела и глоссария + все виджеты и вопросы после
  expect(events[0]).toMatchObject({ description: "Изменено содержимое главы «Глава 1»", user_id: author.user.id });
  expect(typeof events[0].id).toBe("string");
  const sessions = (await author.get(`${url}/history/sessions`)).data;
  expect(sessions).toHaveLength(1);
  expect(sessions[0].events_count).toBe(events.length);
  expect((await author.get(`${url}/history/sessions/${sessions[0].id}`)).data).toHaveLength(events.length);
});

it("откат возвращает удалённое с теми же id и убирает новое", async () => {
  const { url, chapter, block, quiz } = await richBook();
  const before = await load(url, chapter.id);
  const [version] = (await author.get(`${url}/history/events`)).data;

  await author.put(url, { title: "Другое" });
  await author.del(`/widgets/${quiz.id}`);
  await author.del(`/sections/${before.book.sections[0].id}`);
  const extra = (await author.post(`${url}/sections`, { title: "Лишний" })).data;
  await author.put(`/chapters/${chapter.id}`, { section_id: extra.id });
  await author.post(`${url}/chapters`, { title: "Лишняя глава" });

  const changes = (await author.get(`${url}/history/compare?version_id_1=${version.id}&version_id_2=${(await author.get(`${url}/history/events`)).data[0].id}`)).data.changes;
  expect(changes).toEqual(expect.arrayContaining([
    expect.objectContaining({ entity: "widgets", id: quiz.id, change: "removed" }),
    expect.objectContaining({ entity: "sections", id: extra.id, change: "added" }),
    expect.objectContaining({ entity: "book", change: "changed" }),
  ]));

  await author.post(`${url}/history/restore`, { version_id: version.id });
  const after = await load(url, chapter.id);
  expect(after.blocks).toEqual(before.blocks);
  expect(after.book.sections).toEqual(before.book.sections);
  expect(after.book.chapters).toEqual([]);
  expect(after.book.title).toBe("Богатая");
  expect((await author.get(`/widgets/${quiz.id}/questions`)).data[0].options).toHaveLength(1);
  // После отката новые записи создаются без конфликта id
  await author.post(`/blocks/${block.id}/widgets`, { type: "text" });

  const [session] = (await author.get(`${url}/history/sessions`)).data;
  await author.post(`${url}/history/restore/session/${session.id}`);
  await author.post(`${url}/history/restore`, {}, 404);
  await (await login("author")).get(`${url}/history/events`, 403);
});

it("откат сохраняет попытки учеников по уцелевшим заданиям", async () => {
  const { url, book, quiz } = await richBook();
  await publish(author, book.id);
  const student = await login("student");
  const attempt = (await student.post(`/widgets/${quiz.id}/attempts/start`)).data;
  const [event] = (await author.get(`${url}/history/events`)).data;
  await author.put(url, { title: "Новое" });
  await author.post(`${url}/history/restore`, { event_id: event.id });
  expect((await student.post(`/attempts/${attempt.id}/complete`)).data.id).toBe(attempt.id);
});

it("параллельные сохранения не ломают историю", async () => {
  const { url, table, quiz } = await richBook();
  await Promise.all([1, 2, 3, 4, 5, 6].map((row) => author.put(`/widgets/${row % 2 ? table.id : quiz.id}`, { row, column: 0 })));
  expect((await author.get(`${url}/history/sessions`)).data).toHaveLength(1);
});

it("копия книги независима от оригинала", async () => {
  const { url, chapter, word } = await richBook();
  const copy = (await author.post(`${url}/duplicate`)).data;
  expect(copy).toMatchObject({ title: "Богатая (копия)", status: "draft", created_by: author.user.id });
  const copyChapter = copy.sections[0].chapters[0];
  expect(copyChapter.id).not.toBe(chapter.id);
  const state = await load(`/books/${copy.id}`, copyChapter.id);
  const [table, quiz] = state.blocks[0].widgets;
  const [copyWord] = (await author.get(`/books/${copy.id}/glossary`)).data;
  expect(copyWord.id).not.toBe(word.id);
  expect(table.children[0].data).toEqual({
    content: `<span data-glossary-word="${copyWord.id}">Алма</span>`,
    wordIds: [copyWord.id],
  });
  expect((await author.get(`/widgets/${quiz.id}/questions`)).data[0]).toMatchObject({ body: "Что?", options: [{ body: "1" }] });
  await author.del(`/widgets/${table.id}`);
  expect((await load(url, chapter.id)).blocks[0].widgets).toHaveLength(2);
  expect((await author.post(`${url}/duplicate`, { title: "Своё имя" })).data.title).toBe("Своё имя");
});
