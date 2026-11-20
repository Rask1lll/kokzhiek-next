import type { FullQuestion, OptionRow } from "./questions.queries.js";
import type { questionOut } from "./questions.view.js";

type Answer = Record<string, unknown>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const record = (value: unknown) => (isRecord(value) ? value : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Регистр и лишние (в том числе неразрывные) пробелы не считаются ошибкой. */
const normalize = (value: unknown) => String(value ?? "").replace(/\s+/g, " ").trim().toLowerCase();

/** Две карточки с одинаковыми текстом и картинкой ученик различить не может. */
const looksLike = (o: OptionRow) => `${normalize(o.body)}\n${o.image_url ?? ""}`;

/**
 * Проверяет ответ ученика. null - проверять не с чем (открытый вопрос без
 * эталонного ответа, схема понятий): ответ просто принимается.
 */
export function gradeAnswer(question: FullQuestion, answer: Answer): boolean | null {
  const { options, data } = question;
  const byId = new Map(options.map((o) => [String(o.id), o]));

  switch (question.type) {
    case "single_choice":
      return byId.get(String(answer.selected_id))?.is_correct ?? false;

    case "multiple_choice": {
      const selected = new Set(list(answer.selected_ids).map(String));
      const correct = options.filter((o) => o.is_correct);
      return correct.length > 0 && correct.length === selected.size && correct.every((o) => selected.has(String(o.id)));
    }

    case "dropdown": {
      const answers = record(answer.answers);
      const dropdowns = list(data.dropdowns).map(record);
      return (
        dropdowns.length > 0 &&
        dropdowns.every((dropdown) => {
          const own = options.filter((o) => o.match_id === dropdown.id);
          // Ученик не видит пустые варианты, поэтому его индекс считается без них
          const chosen = own.filter((o) => o.body)[Number(answers[String(dropdown.id)] ?? NaN)];
          return chosen !== undefined && chosen === own[Number(dropdown.correct_index)];
        })
      );
    }

    case "fill_blank": {
      const answers = record(answer.answers);
      const blanks = list(data.blanks).map((b) => String(isRecord(b) ? b.id : b));
      return (
        blanks.length > 0 &&
        blanks.every((blank) => {
          const given = normalize(answers[blank]);
          return given !== "" && options.some((o) => o.match_id === blank && normalize(o.body) === given);
        })
      );
    }

    case "match_pairs": {
      const matches = record(answer.matches);
      const right = new Map(options.filter((o) => o.group === "right").map((o) => [o.match_id, o]));
      const left = options.filter((o) => o.group === "left" && right.has(o.match_id));
      return (
        left.length > 0 &&
        left.every((o) => {
          const chosen = byId.get(String(matches[String(o.id)]));
          return chosen?.group === "right" && looksLike(chosen) === looksLike(right.get(o.match_id)!);
        })
      );
    }

    case "drag_drop": {
      const placements = record(answer.placements);
      const cells = list(data.cells).map(String);
      return (
        cells.length > 0 &&
        cells.every((cell, i) => {
          const chosen = byId.get(String(placements[cell]));
          const expected = options[i];
          return chosen !== undefined && expected !== undefined && looksLike(chosen) === looksLike(expected);
        })
      );
    }

    case "sort": {
      const assignments = record(answer.assignments);
      return options.length > 0 && options.every((o) => o.group !== null && assignments[String(o.id)] === o.group);
    }

    case "order":
    case "sentence_order": {
      const order = list(answer.order).map(String);
      return (
        options.length > 0 &&
        order.length === options.length &&
        new Set(order).size === order.length &&
        order.every((id, i) => {
          const chosen = byId.get(id);
          return chosen !== undefined && looksLike(chosen) === looksLike(options[i]!);
        })
      );
    }

    case "word_search": {
      const found = new Set(list(answer.found).map(normalize));
      const words = new Set(options.map((o) => normalize(o.body)).filter(Boolean));
      return words.size > 0 && words.size === found.size && [...words].every((w) => found.has(w));
    }

    case "crossword": {
      const answers = record(answer.answers);
      const items = list(data.questions).map(record);
      return (
        items.length > 0 &&
        items.every((q) => normalize(q.answer) !== "" && normalize(answers[String(q.id)]) === normalize(q.answer))
      );
    }

    case "open_answer": {
      if (!data.has_correct_answer) return null;
      const given = normalize(answer.answer);
      return given !== "" && options.some((o) => normalize(o.body) === given);
    }

    default:
      return null;
  }
}

const shuffle = <T>(items: T[]) =>
  items
    .map((item) => ({ item, key: Math.random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);

/**
 * Убирает из вопроса правильные ответы перед отправкой ученику.
 * Полностью спрятать нельзя только пары: фронт сам соединяет их по match_id.
 */
export function hideAnswers(question: ReturnType<typeof questionOut>): ReturnType<typeof questionOut> {
  const data = question.data;
  const options = question.options.map((o) => ({ ...o, is_correct: false }));

  switch (question.type) {
    case "fill_blank":
    case "word_search":
    case "open_answer":
      return { ...question, options: [] };
    case "dropdown":
      return {
        ...question,
        options,
        data: { ...data, dropdowns: list(data.dropdowns).map((d) => ({ id: record(d).id })) },
      };
    case "crossword": {
      const { keyword: _keyword, ...rest } = data;
      // Фронту нужна только длина слова, чтобы нарисовать клетки
      const items = list(data.questions).map((q) => {
        const item = record(q);
        return { ...item, answer: "*".repeat(String(item.answer ?? "").length) };
      });
      return { ...question, options: [], data: { ...rest, questions: items } };
    }
    case "drag_drop":
    case "order":
    case "sentence_order":
      return { ...question, options: shuffle(options).map((o, i) => ({ ...o, order: i, position: i })) };
    case "sort":
      return { ...question, options: shuffle(options).map((o, i) => ({ ...o, group: null, order: i, position: i })) };
    default:
      return { ...question, options };
  }
}
