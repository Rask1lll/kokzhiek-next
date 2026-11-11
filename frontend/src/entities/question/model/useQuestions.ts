import { useCallback, useEffect, useState } from "react";
import type { ApiResult } from "@/shared/api";
import { onQuestionsInvalidated } from "./invalidation";
import type { CreateQuestionPayload, Question, QuestionOption, ReorderQuestionsPayload, UpdateQuestionPayload } from "./types";
import * as api from "../api/questionsApi";

export function useQuestions(widgetId: number | null) {
  const [questions, setQuestions] = useState<Question[]>([]);
  // Только первая загрузка: при перечитывании старые вопросы остаются на экране
  const [loading, setLoading] = useState(widgetId !== null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!widgetId) return;
    return api.getQuestions(widgetId).then((result) => {
      if (result.success) setQuestions(result.data);
      setError(result.success ? null : result.message);
      setLoading(false);
    });
  }, [widgetId]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Тот же вопрос мог измениться в окне настроек
  useEffect(() => {
    if (!widgetId) return;
    return onQuestionsInvalidated(widgetId, reload);
  }, [widgetId, reload]);

  /** Данные ответа или null, если сервер отказал (причина остаётся в error) */
  const unwrap = useCallback(<T>(result: ApiResult<T>): T | null => {
    if (result.success) return result.data;
    setError(result.message);
    return null;
  }, []);

  const replaceQuestion = useCallback((id: number, question: Question) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? question : q)));
  }, []);

  const replaceOption = useCallback((id: number, option: QuestionOption) => {
    setQuestions((prev) => prev.map((q) => ({ ...q, options: q.options?.map((o) => (o.id === id ? option : o)) })));
  }, []);

  const create = useCallback(
    async (payload: CreateQuestionPayload) => {
      if (!widgetId) return null;
      const question = unwrap(await api.createQuestion(widgetId, payload));
      if (question) setQuestions((prev) => [...prev, question]);
      return question;
    },
    [widgetId, unwrap]
  );

  const update = useCallback(
    async (id: number, payload: UpdateQuestionPayload) => {
      const question = unwrap(await api.updateQuestion(id, payload));
      if (question) replaceQuestion(id, question);
      return question;
    },
    [unwrap, replaceQuestion]
  );

  const remove = useCallback(async (id: number) => {
    const { success } = await api.deleteQuestion(id);
    if (success) setQuestions((prev) => prev.filter((q) => q.id !== id));
    return success;
  }, []);

  const reorder = useCallback(
    async (payload: ReorderQuestionsPayload) => {
      if (!widgetId) return false;
      const ordered = unwrap(await api.reorderQuestions(widgetId, payload));
      if (ordered) setQuestions(ordered);
      return ordered !== null;
    },
    [widgetId, unwrap]
  );

  // Картинка варианта ответа

  const uploadImage = useCallback(
    async (optionId: number, file: File) => {
      const result = await api.uploadOptionImage(optionId, file);
      if (!result.success) return null;
      replaceOption(optionId, result.data.option);
      return result.data.image_url;
    },
    [replaceOption]
  );

  const removeImage = useCallback(
    async (optionId: number) => {
      const result = await api.deleteOptionImage(optionId);
      if (result.success) replaceOption(optionId, result.data);
      return result.success;
    },
    [replaceOption]
  );

  // Картинка вопроса

  const uploadQuestionImage = useCallback(
    async (questionId: number, file: File) => {
      const result = await api.uploadQuestionImage(questionId, file);
      if (!result.success) return null;
      replaceQuestion(questionId, result.data.question);
      return result.data.image_url;
    },
    [replaceQuestion]
  );

  const removeQuestionImage = useCallback(
    async (questionId: number) => {
      const result = await api.deleteQuestionImage(questionId);
      if (result.success) replaceQuestion(questionId, result.data);
      return result.success;
    },
    [replaceQuestion]
  );

  // Условный знак

  const uploadSign = useCallback(
    async (questionId: number, file: File) => {
      const result = await api.uploadSignImage(questionId, file);
      if (!result.success) return null;
      replaceQuestion(questionId, result.data.question);
      return result.data.sign_url;
    },
    [replaceQuestion]
  );

  const removeSign = useCallback(
    async (questionId: number) => {
      const result = await api.deleteSignImage(questionId);
      if (result.success) replaceQuestion(questionId, result.data);
      return result.success;
    },
    [replaceQuestion]
  );

  return {
    questions,
    loading,
    error,
    reload,
    create,
    update,
    remove,
    reorder,
    uploadImage,
    removeImage,
    uploadQuestionImage,
    removeQuestionImage,
    uploadSign,
    removeSign,
  };
}
