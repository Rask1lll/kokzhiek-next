import { describe, expect, it } from "vitest";
import { gradeAnswer, hideAnswers } from "../src/modules/questions/grading.js";
import type { FullQuestion, OptionRow } from "../src/modules/questions/questions.queries.js";
import { questionOut } from "../src/modules/questions/questions.view.js";

const option = (id: number, extra: Partial<OptionRow> = {}): OptionRow => ({
  id,
  question_id: 1,
  body: `o${id}`,
  image_url: null,
  is_correct: false,
  match_id: null,
  group: null,
  order: id,
  ...extra,
});
const question = (type: string, options: OptionRow[], data: Record<string, unknown> = {}): FullQuestion => ({
  id: 1, widget_id: 1, type, body: "", data, points: 1, order: 0, image_url: null, sign_url: null, options,
});

/** Для каждого типа: вопрос, верные ответы, неверные ответы - в том виде, в каком их шлёт фронт. */
const cases: [FullQuestion, object[], object[]][] = [
  [question("single_choice", [option(1), option(2, { is_correct: true })]), [{ selected_id: 2 }], [{ selected_id: 1 }, {}, { selected_id: 77 }]],
  [
    question("multiple_choice", [option(1, { is_correct: true }), option(2), option(3, { is_correct: true })]),
    [{ selected_ids: [3, 1] }],
    [{ selected_ids: [1] }, { selected_ids: [1, 2, 3] }, { selected_ids: [] }, {}],
  ],
  [question("multiple_choice", [option(1)]), [], [{ selected_ids: [] }]],
  [
    // Первый вариант пустой: ученик его не видит, поэтому индекс "Б" у него 1, а в correct_index - 2
    question("dropdown", [option(1, { match_id: "d1", body: "" }), option(2, { match_id: "d1", body: "А" }), option(3, { match_id: "d1", body: "Б" })], { dropdowns: [{ id: "d1", correct_index: 2 }] }),
    [{ answers: { d1: 1 } }],
    [{ answers: { d1: 0 } }, { answers: { d1: 2 } }, { answers: {} }, {}],
  ],
  [
    question("fill_blank", [option(1, { match_id: "blank1", body: "Нур Султан" })], { blanks: ["blank1"] }),
    [{ answers: { blank1: " нур\u00a0 султан " } }],
    [{ answers: { blank1: "" } }, { answers: { blank1: "Астана" } }, {}],
  ],
  [
    question("match_pairs", [
      option(1, { match_id: "p1", group: "left" }), option(2, { match_id: "p1", group: "right", body: "X" }),
      option(3, { match_id: "p2", group: "left" }), option(4, { match_id: "p2", group: "right", body: "Y" }),
    ]),
    [{ matches: { "1": "2", "3": "4" } }],
    [{ matches: { "1": "4", "3": "2" } }, { matches: { "1": "2" } }, {}],
  ],
  [
    question("drag_drop", [option(5), option(6), option(7, { body: "o5" })], { cells: ["0", "1", "3"] }),
    [{ placements: { "0": "5", "1": "6", "3": "7" } }, { placements: { "0": "7", "1": "6", "3": "5" } }],
    [{ placements: { "0": "6", "1": "5", "3": "7" } }, { placements: { "0": "5" } }, {}],
  ],
  [
    question("sort", [option(1, { group: "a" }), option(2, { group: "b" })], { columns: [{ id: "a" }, { id: "b" }] }),
    [{ assignments: { "1": "a", "2": "b" } }],
    [{ assignments: { "1": "b", "2": "a" } }, { assignments: { "1": "a" } }, {}],
  ],
  [question("order", [option(1), option(2), option(3)]), [{ order: ["1", "2", "3"] }], [{ order: ["2", "1", "3"] }, { order: ["1", "2"] }, {}]],
  [
    question("sentence_order", [option(1, { body: "и" }), option(2), option(3, { body: "и" })]),
    [{ order: ["1", "2", "3"] }, { order: ["3", "2", "1"] }],
    [{ order: ["1", "3", "2"] }, { order: ["1", "2", "1"] }],
  ],
  [question("word_search", [option(1, { body: "кот" }), option(2, { body: "пёс" })]), [{ found: ["ПЁС", "КОТ"] }], [{ found: ["КОТ"] }, { found: ["КОТ", "ПЁС", "АБВ"] }, {}]],
  [question("crossword", [], { keyword: "К", questions: [{ id: "q1", answer: "КОТ" }] }), [{ answers: { q1: "кот" } }], [{ answers: { q1: "КИТ" } }, {}]],
  [question("open_answer", [option(1, { body: "42" })], { has_correct_answer: true }), [{ answer: "42" }], [{ answer: "41" }, {}]],
];

describe.each(cases)("%#", (q, right, wrong) => {
  it(q.type, () => {
    for (const answer of right) expect(gradeAnswer(q, answer as Record<string, unknown>)).toBe(true);
    for (const answer of wrong) expect(gradeAnswer(q, answer as Record<string, unknown>)).toBe(false);
  });
});

it("открытый ответ без эталона и схема не проверяются", () => {
  expect(gradeAnswer(question("open_answer", []), { answer: "x" })).toBeNull();
  expect(gradeAnswer(question("concept_map", []), {})).toBeNull();
});

it("ученику не уходят ответы", () => {
  const hidden = (q: FullQuestion) => hideAnswers(questionOut(q));
  const crossword = hidden(cases[11]![0]);
  expect(crossword.data).toEqual({ questions: [{ id: "q1", answer: "***" }] });
  expect(hidden(cases[3]![0]).data).toEqual({ dropdowns: [{ id: "d1" }] });
  expect(hidden(cases[4]![0]).options).toEqual([]);
  expect(hidden(cases[7]![0]).options.every((o) => o.group === null)).toBe(true);
  expect(hidden(cases[1]![0]).options.some((o) => o.is_correct)).toBe(false);
});
