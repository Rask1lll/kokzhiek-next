import { request } from "@/shared/api";

export type Attempt = {
  id: number;
  attempt_number: number;
  status: "in_progress" | "completed";
  started_at: string;
  finished_at?: string;
  score?: number;
  max_score?: number;
};

export type AnswerResult = {
  is_correct: boolean;
  points_earned: number;
};

/** Незаконченную попытку сервер отдаёт ту же самую, новую не заводит */
export const startAttempt = (widgetId: number) => request<Attempt>(`/widgets/${widgetId}/attempts/start`, { method: "POST" });

export const submitAnswer = (attemptId: number, questionId: number, data: Record<string, unknown>) =>
  request<AnswerResult>(`/attempts/${attemptId}/answer`, { method: "POST", body: { question_id: questionId, data } });
