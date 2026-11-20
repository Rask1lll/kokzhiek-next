import { z } from "zod";
import { TASK_TYPES } from "../../shared/constants.js";
import { id, json, position } from "../../shared/schemas.js";

const optionInput = z.object({
  id: id.nullish(),
  body: z.string().max(10_000).default(""),
  image_url: z.string().max(2000).nullish(),
  is_correct: z.boolean().default(false),
  match_id: z.string().max(255).nullish(),
  group: z.string().max(255).nullish(),
  order: position.optional(),
});
export type OptionInput = z.output<typeof optionInput>;

export const questionPatch = z.object({
  type: z.enum(TASK_TYPES).optional(),
  body: z.string().max(50_000).optional(),
  data: json.nullish(),
  points: z.number().int().min(0).max(10_000).optional(),
  options: z.array(optionInput).max(500).optional(),
});
export type QuestionPatch = z.output<typeof questionPatch>;

export const questionInput = questionPatch.required({ type: true });
export type QuestionInput = z.output<typeof questionInput>;
