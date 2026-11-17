"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PiLightbulb } from "react-icons/pi";
import { type Question, type QuestionOption, useQuestions } from "@/entities/question";
import { useAlert } from "@/shared/lib/dialogs";
import { WithSign } from "@/shared/ui/sign";
import { type Attempt, useAttempt } from "../model/useAttempt";

export type TaskViewProps = {
  widgetId: number;
  question: Question;
  options: QuestionOption[];
  attempt: Attempt;
};

type TaskViewConfig = {
  /** Задание само показывает текст вопроса: в нём пропуски */
  ownBody?: boolean;
  /** Автор ещё не заполнил задание, ученику его не показываем */
  isEmpty?: (question: Question) => boolean;
};

/** Оборачивает задание ученика: загружает вопрос, рисует рамку с текстом и подсказкой, заводит попытку */
export function taskView(View: (props: TaskViewProps) => ReactNode, { ownBody, isEmpty }: TaskViewConfig = {}) {
  function LoadedTask({ widgetId, question }: { widgetId: number; question: Question }) {
    const attempt = useAttempt(widgetId, question.id);
    return <View widgetId={widgetId} question={question} options={question.options ?? []} attempt={attempt} />;
  }

  return function TaskView({ widgetId }: { widgetId: number }) {
    const t = useTranslations("taskEditor");
    const { questions, loading, error } = useQuestions(widgetId);
    const question = questions[0];

    if (loading) {
      return <div className="h-48 w-full animate-pulse rounded-2xl bg-slate-200" role="status" aria-label={t("loading")} />;
    }
    if (error) {
      return (
        <div className="rounded-2xl bg-coral/20 p-4 text-ink">
          {t("loadErrorPrefix")} {error}
        </div>
      );
    }
    if (!question || isEmpty?.(question)) return null;
    return (
      <TaskFrame question={question} showBody={!ownBody}>
        <LoadedTask key={question.id} widgetId={widgetId} question={question} />
      </TaskFrame>
    );
  };
}

/** Рамка задания: фон, условный знак, текст вопроса и подсказка */
function TaskFrame({ question, showBody, children }: { question: Question; showBody: boolean; children: ReactNode }) {
  const t = useTranslations("taskEditor");
  const { showAlert } = useAlert();
  const { hint, bgColor, signSize, conditionalSignMode } = (question.data ?? {}) as Record<string, string | undefined>;

  return (
    <div
      className="relative w-full rounded-2xl border border-slate-200 p-4 sm:p-6"
      style={{ backgroundColor: bgColor || "#ffffff" }}
    >
      {question.image_url && (
        <div className="absolute inset-0 z-0 overflow-hidden rounded-2xl">
          <Image src={question.image_url} alt="" fill className="object-cover opacity-50" unoptimized />
        </div>
      )}

      <div className="relative z-10">
        <WithSign url={question.sign_url} size={signSize} mode={conditionalSignMode}>
          <div className="mb-4 flex items-start justify-between gap-4 empty:hidden">
            {showBody && question.body && (
              <div className="flex-1 whitespace-pre-line text-lg font-semibold leading-snug text-slate-900 sm:text-xl">
                {question.body}
              </div>
            )}
            {hint && (
              <button
                type="button"
                onClick={() => showAlert(hint, "hint", 10000)}
                className="-mt-1.5 flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-sun/35 px-3 text-sm font-semibold text-ink transition-colors hover:bg-sun/60"
                title={t("showHint")}
              >
                <PiLightbulb className="size-4.5" />
                <span>{t("hint")}</span>
              </button>
            )}
          </div>
          {children}
        </WithSign>
      </div>
    </div>
  );
}
