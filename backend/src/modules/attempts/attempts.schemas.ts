import { z } from "zod";
import { id, json } from "../../shared/schemas.js";

export const answerInput = z.object({ question_id: id, data: json });
export type AnswerInput = z.output<typeof answerInput>;
