import { useRef, useState } from "react";
import * as api from "../api/attemptsApi";

export type Attempt = ReturnType<typeof useAttempt>;

/** Попытка решить задание: заводится сама при первом ответе */
export function useAttempt(widgetId: number, questionId: number) {
  const attemptId = useRef<number | null>(null);
  const [result, setResult] = useState<api.AnswerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const answer = async (data: Record<string, unknown>) => {
    if (attemptId.current === null) {
      const started = await api.startAttempt(widgetId);
      if (!started.success) return started;
      attemptId.current = started.data.id;
    }
    return api.submitAnswer(attemptId.current, questionId, data);
  };

  const send = async (data: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    const response = await answer(data);
    if (response.success) setResult(response.data);
    else setError(response.message);
    setBusy(false);
  };

  /** Ученик изменил ответ: прежняя оценка к нему уже не относится */
  const reset = () => setResult(null);

  return { result, error, busy, send, reset };
}
