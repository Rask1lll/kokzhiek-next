import { toPublic } from "../../shared/storage.js";
import type { FullQuestion, OptionRow } from "./questions.queries.js";

export const optionOut = (option: OptionRow, position: number) => ({
  id: option.id,
  body: option.body,
  image_url: toPublic(option.image_url),
  is_correct: option.is_correct,
  match_id: option.match_id,
  group: option.group,
  order: option.order,
  position,
});

export function questionOut(question: FullQuestion) {
  return {
    id: question.id,
    type: question.type,
    body: question.body,
    data: toPublic(question.data),
    points: question.points,
    order: question.order,
    image_url: toPublic(question.image_url),
    sign_url: toPublic(question.sign_url),
    options: question.options.map(optionOut),
  };
}
