import { request, toFormData } from "@/shared/api";
import type { CreateQuestionPayload, Question, QuestionOption, ReorderQuestionsPayload, UpdateQuestionPayload } from "../model/types";

export const getQuestions = (widgetId: number) => request<Question[]>(`/widgets/${widgetId}/questions`);

export const createQuestion = (widgetId: number, body: CreateQuestionPayload) =>
  request<Question>(`/widgets/${widgetId}/questions`, { method: "POST", body });

export const updateQuestion = (questionId: number, body: UpdateQuestionPayload) =>
  request<Question>(`/questions/${questionId}`, { method: "PUT", body });

export const deleteQuestion = (questionId: number) => request(`/questions/${questionId}`, { method: "DELETE" });

export const reorderQuestions = (widgetId: number, body: ReorderQuestionsPayload) =>
  request<Question[]>(`/widgets/${widgetId}/questions/reorder`, { method: "PUT", body });

// Картинка варианта ответа

export const uploadOptionImage = (optionId: number, image: File) =>
  request<{ image_url: string; option: QuestionOption }>(`/options/${optionId}/image`, { method: "POST", body: toFormData({ image }) });

export const deleteOptionImage = (optionId: number) => request<QuestionOption>(`/options/${optionId}/image`, { method: "DELETE" });

// Картинка вопроса

export const uploadQuestionImage = (questionId: number, image: File) =>
  request<{ image_url: string; question: Question }>(`/questions/${questionId}/image`, { method: "POST", body: toFormData({ image }) });

export const deleteQuestionImage = (questionId: number) => request<Question>(`/questions/${questionId}/image`, { method: "DELETE" });

// Условный знак

export const uploadSignImage = (questionId: number, image: File) =>
  request<{ sign_url: string; question: Question }>(`/questions/${questionId}/sign`, { method: "POST", body: toFormData({ image }) });

export const deleteSignImage = (questionId: number) => request<Question>(`/questions/${questionId}/sign`, { method: "DELETE" });
