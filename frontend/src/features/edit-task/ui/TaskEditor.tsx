"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { type TaskQuestion, useTaskQuestion } from "../model/useTaskQuestion";

export type TaskFormProps = TaskQuestion & { widgetId: number };

/** Оборачивает форму задания: загружает вопрос и показывает форму, когда он готов */
export function taskEditor<Extra extends object = object>(Form: (props: TaskFormProps & Extra) => ReactNode) {
  return function TaskEditor(props: { widgetId: number } & Extra) {
    const t = useTranslations("taskEditor");
    const { question, loading, ...task } = useTaskQuestion(props.widgetId);

    if (loading) {
      return <div role="status" aria-label={t("loading")} className="h-40 w-full animate-pulse rounded-xl bg-slate-200" />;
    }
    if (!question) return <div className="rounded-xl bg-sun/25 p-4 text-[15px]">{t("loadError")}</div>;
    return <Form key={question.id} {...props} {...task} loading={loading} question={question} />;
  };
}
