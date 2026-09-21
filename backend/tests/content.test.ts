import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { login, makeBook, publish, setup, teardown, type Client } from "./helpers.js";

let author: Client;
beforeAll(async () => {
  await setup();
  author = await login("author");
});
afterAll(teardown);

const state = async (bookId: number, chapterId: number) =>
  (await author.get(`/books/${bookId}/constructor/chapters/${chapterId}`)).data;

it("блоки: создание, порядок, стиль", async () => {
  const { book, chapter, block } = await makeBook(author);
  expect(block).toMatchObject({ layout_type: "full", widgets: [], order: 1 });
  const second = (await author.post(`/chapters/${chapter.id}/blocks`, { layout_type: "two_equal" })).data;
  const ordered = await author.put(`/chapters/${chapter.id}/blocks/order`, [
    { id: block.id, order: 2 },
    { id: second.id, order: 1 },
  ]);
  expect(ordered.data.map((b: any) => b.id)).toEqual([second.id, block.id]);
  const styled = await author.put(`/blocks/${block.id}`, { style: { color: "#fff", columnWidths: [60, 40] } });
  expect(styled.data).toMatchObject({ layout_type: "full", style: { columnWidths: [60, 40] } });
  expect((await author.put(`/blocks/${block.id}`, { layout_type: "hero" })).data.style.color).toBe("#fff");
  await author.del(`/blocks/${second.id}`);
  expect((await state(book.id, chapter.id)).blocks).toHaveLength(1);
});

it("виджеты: файл, перенос, вложенность", async () => {
  const { book, chapter, block } = await makeBook(author);
  const make = async (type: string, extra = {}) =>
    (await author.post(`/blocks/${block.id}/widgets`, { type, data: {}, row: 0, column: 0, ...extra })).data;
  const text = await make("text");
  expect((await author.put(`/widgets/${text.id}`, { data: { text: "Привет" } })).data.data).toEqual({ text: "Привет" });
  expect((await author.put(`/widgets/${text.id}`, { row: 3, column: 1 })).data).toMatchObject({ row: 3, column: 1, data: { text: "Привет" } });

  const image = await make("image", { row: 1 });
  await author.put(`/widgets/${image.id}`, { data: { alt: "кот" } });
  const uploaded = (await author.upload(`/widgets/${image.id}`, "file")).body.data;
  expect(uploaded.data).toEqual({ alt: "кот", url: expect.stringMatching(/^http:\/\/api\.test\/storage\//) });
  const direct = await author.upload(`/blocks/${block.id}/widgets`, "file").field("type", "audio").field("row", "4").field("column", "1");
  expect(direct.body.data).toMatchObject({ type: "audio", row: 4, column: 1 });

  const table = await make("widget_table", { row: 2, data: { rows: 2, columns: 2 } });
  const cell = await make("text", { parent_id: table.id, row: 1, column: 1 });
  await make("text", { parent_id: 99999 }).then(() => expect.unreachable(), () => {});
  const child = (await author.put(`/widgets/${table.id}/children/reorder`, [{ id: cell.id, row: 0, column: 1 }])).data;
  expect(child[0]).toMatchObject({ id: cell.id, row: 0, column: 1, parent_id: table.id });

  const other = (await author.post(`/chapters/${chapter.id}/blocks`, { layout_type: "full" })).data;
  const moved = (await author.put(`/widgets/${table.id}/move-to-block`, { block_id: other.id, row: 0, column: 0 })).data;
  expect(moved.children[0].id).toBe(cell.id);
  let blocks = (await state(book.id, chapter.id)).blocks;
  expect(blocks[1].widgets[0].children[0].id).toBe(cell.id);
  expect(blocks[0].widgets.map((w: any) => w.type)).toEqual(["image", "text", "audio"]);

  await author.put(`/blocks/${block.id}/widgets/swap`, { first_id: text.id, second_id: image.id });
  await author.put(`/blocks/${block.id}/widgets/reorder`, [{ id: text.id, order: 7 }]);
  await author.del(`/widgets/${table.id}`);
  await author.put(`/widgets/${cell.id}`, { row: 1 }, 404); // дочерний виджет удалился вместе с таблицей

  const foreign = await makeBook(await login("author"));
  await author.put(`/widgets/${text.id}/move-to-block`, { block_id: foreign.block.id, row: 0, column: 0 }, 403);
  await author.post(`/blocks/${foreign.block.id}/widgets`, { type: "text" }, 403);
  await author.post(`/blocks/${block.id}/widgets`, { type: "unknown" }, 422);
});

async function task(type: string) {
  const { book, block } = await makeBook(author);
  const widget = (await author.post(`/blocks/${block.id}/widgets`, { type, data: {} })).data;
  const [question] = (await author.get(`/widgets/${widget.id}/questions`)).data;
  return { book, widget, question };
}

describe("вопросы", () => {
  it("вопрос появляется вместе с виджетом-заданием, пустышки не плодятся", async () => {
    const { widget, question } = await task("order");
    expect(question).toMatchObject({ type: "order", body: "", data: {}, points: 1, options: [], image_url: null });
    const again = await author.post(`/widgets/${widget.id}/questions`, { type: "order", body: "", points: 1, options: [] });
    expect(again.data.id).toBe(question.id);
    const second = (await author.post(`/widgets/${widget.id}/questions`, { type: "order", body: "Ещё", points: 2, options: [{ body: "a", is_correct: true, order: 0 }] })).data;
    const list = await author.put(`/widgets/${widget.id}/questions/reorder`, [{ id: second.id, order: 0 }, { id: question.id, order: 1 }]);
    expect(list.data.map((q: any) => q.id)).toEqual([second.id, question.id]);
    await author.del(`/questions/${second.id}`);
    await author.get(`/questions/${second.id}`, 404);
  });

  it("варианты: обновить, добавить, удалить, картинки", async () => {
    const { question } = await task("single_choice");
    const save = async (body: object) => (await author.put(`/questions/${question.id}`, body)).data;
    let q = await save({ body: "2+2?", options: [{ body: "3", is_correct: false, order: 0 }, { body: "4", is_correct: true, order: 1 }] });
    expect(q.options.map((o: any) => [o.body, o.position])).toEqual([["3", 0], ["4", 1]]);
    const [three, four] = q.options;
    const image = (await author.upload(`/options/${four.id}/image`, "image")).body.data;
    expect(image.option).toMatchObject({ id: four.id, image_url: image.image_url, position: 1 });
    q = await save({ options: [{ ...four, image_url: image.image_url, order: 0 }, { body: "5", is_correct: false, order: 1 }] });
    expect(q.options[0]).toMatchObject({ id: four.id, image_url: image.image_url });
    expect(q.options.some((o: any) => o.id === three.id)).toBe(false);
    expect(q.body).toBe("2+2?");
    expect((await author.del(`/options/${four.id}/image`)).data.image_url).toBeNull();
    const bg = (await author.upload(`/questions/${question.id}/image`, "image")).body.data;
    expect(bg.question.image_url).toBe(bg.image_url);
    const sign = (await author.upload(`/questions/${question.id}/sign`, "image")).body.data;
    expect(sign.question.sign_url).toBe(sign.sign_url);
    expect((await author.del(`/questions/${question.id}/sign`)).data.sign_url).toBeNull();
    expect((await author.del(`/questions/${question.id}/image`)).data.image_url).toBeNull();
  });

  it("настройки в data переживают сохранение редактора, подсказка удаляется", async () => {
    const { question } = await task("drag_drop");
    const save = async (data: object) => (await author.put(`/questions/${question.id}`, { data })).data.data;
    await save({ hint: "Подумай", bgColor: "#eee" });
    expect(await save({ cells: ["0"] })).toEqual({ hint: "Подумай", bgColor: "#eee", cells: ["0"] });
    expect(await save({ bgColor: "#eee", cells: ["0"] })).toEqual({ bgColor: "#eee", cells: ["0"] });
  });
});

describe("прохождение", () => {
  it("попытка целиком; ученик не видит правильных ответов", async () => {
    const { book, widget, question } = await task("single_choice");
    const q = (await author.put(`/questions/${question.id}`, { points: 5, options: [{ body: "нет", is_correct: false, order: 0 }, { body: "да", is_correct: true, order: 1 }] })).data;
    const student = await login("student");
    await student.post(`/widgets/${widget.id}/attempts/start`, {}, 403); // книга ещё не опубликована
    await publish(author, book.id);

    const [seen] = (await student.get(`/widgets/${widget.id}/questions`)).data;
    expect(seen.options.map((o: any) => o.is_correct)).toEqual([false, false]);
    const started = await Promise.all([1, 2].map(() => student.post(`/widgets/${widget.id}/attempts/start`)));
    expect(started[0].data.id).toBe(started[1].data.id); // двойной клик - одна попытка
    const attempt = started[0].data;
    expect(attempt).toMatchObject({ attempt_number: 1, status: "in_progress" });

    const answer = (selected_id: number) => student.post(`/attempts/${attempt.id}/answer`, { question_id: q.id, data: { selected_id } });
    expect((await answer(q.options[0].id)).data).toEqual({ is_correct: false, points_earned: 0 });
    expect((await answer(q.options[1].id)).data).toEqual({ is_correct: true, points_earned: 5 });
    await (await login("student")).post(`/attempts/${attempt.id}/complete`, {}, 403);
    expect((await student.post(`/attempts/${attempt.id}/complete`)).data).toMatchObject({ status: "completed", score: 5, max_score: 5, finished_at: expect.any(String) });
    const late = await student.post(`/attempts/${attempt.id}/answer`, { question_id: q.id, data: {} }, 422);
    expect(late.messages[0]).toBeTruthy();
    expect((await student.post(`/widgets/${widget.id}/attempts/start`)).data.attempt_number).toBe(2);
  });
});
