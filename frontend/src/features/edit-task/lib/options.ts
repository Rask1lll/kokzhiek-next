import type { QuestionOption } from "@/entities/question";

export const newOption = (fields: Partial<QuestionOption>): QuestionOption => ({
  body: "",
  image_url: null,
  is_correct: false,
  match_id: null,
  group: null,
  order: 0,
  ...fields,
});

export const patchOption = (options: QuestionOption[], id: number | undefined, patch: Partial<QuestionOption>) =>
  options.map((option) => (option.id === id ? { ...option, ...patch } : option));

export const byOrder = (options: QuestionOption[]) => [...options].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

export const renumber = (options: QuestionOption[]) => options.map((option, order) => ({ ...option, order }));

/** Меняет местами с соседом. Для крайних элементов возвращает список как есть */
export function moveItem<T>(items: T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (index < 0 || target < 0 || target >= items.length) return items;
  const moved = [...items];
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
}

/** Метка, по которой связаны колонки, пары и строки задания */
export const newId = () => String(Date.now());
