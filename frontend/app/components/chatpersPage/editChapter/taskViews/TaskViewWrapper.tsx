"use client";

import { ReactNode, useEffect, useState } from "react";
import Image from "next/image";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useActivationKeys } from "@/app/hooks/useActivationKeys";
import { useAlert } from "@/app/hooks/useAlert";
import { useTranslations } from "next-intl";
import Button from "@/app/components/Button/Button";
import { PiLightbulb } from "react-icons/pi";

type TaskViewWrapperProps = {
  widgetId: number;
  children: ReactNode;
  showQuestionBody?: boolean; // Whether to show question body in wrapper or let child handle it
};

export default function TaskViewWrapper({
  widgetId,
  children,
  showQuestionBody = true,
}: TaskViewWrapperProps) {
  const { questions, loading, error } = useQuestions(widgetId);
  const [showHint, setShowHint] = useState(false);
  const t = useTranslations();

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const hint = (currentQuestion?.data as { hint?: string })?.hint || "";
  const imageUrl = currentQuestion?.image_url;
  const body = currentQuestion?.body || "";
  const conditionalSign =
    currentQuestion?.data &&
    typeof currentQuestion.data === "object" &&
    "conditionalSign" in currentQuestion.data &&
    typeof currentQuestion.data.conditionalSign === "string"
      ? currentQuestion.data.conditionalSign
      : "";
  const conditionalSignMode =
    currentQuestion?.data &&
    typeof currentQuestion.data === "object" &&
    "conditionalSignMode" in currentQuestion.data &&
    typeof (currentQuestion.data as { conditionalSignMode?: string })
      .conditionalSignMode === "string"
      ? (
          currentQuestion.data as {
            conditionalSignMode?: string;
          }
        ).conditionalSignMode
      : "inline";
  const { showAlert } = useAlert();

  useEffect(() => {
    const timeout = setTimeout(() => {
      setShowHint(false);
    }, 15000);
    return () => {
      clearTimeout(timeout);
    };
  }, [showHint]);

  if (loading) {
    return <div className="h-48 w-full animate-pulse rounded-2xl bg-slate-200" role="status" aria-label={t("taskEditor.loading")} />;
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-coral/20 p-4">
        <p className="text-ink">
          {t("taskEditor.loadErrorPrefix")} {error}
        </p>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="rounded-2xl bg-sun/25 p-4">
        <p className="text-ink">{t("taskEditor.questionNotFound")}</p>
      </div>
    );
  }

  const bgColor =
    currentQuestion.data &&
    "bgColor" in currentQuestion.data &&
    typeof currentQuestion.data === "object" &&
    typeof currentQuestion.data.bgColor === "string"
      ? currentQuestion.data.bgColor
      : "#ffffff";

  return (
    <div
      className="relative w-full rounded-2xl border border-slate-200 p-4 sm:p-6"
      style={{
        backgroundColor: bgColor,
      }}
    >
      {/* Background image */}
      {imageUrl && (
        <div className="absolute inset-0 z-0 overflow-hidden rounded-2xl">
          <Image
            src={imageUrl}
            alt="Background"
            fill
            className="object-cover opacity-50"
            unoptimized
          />
        </div>
      )}

      {/* Content */}
      <div className="relative z-10">
        {/* Absolute mode: знак слева, выпирает за контент */}
        {conditionalSignMode === "absolute" && conditionalSign && (
          <span className="absolute -left-4 top-0 text-xl font-bold text-blue-700 sm:-left-6 sm:text-2xl">
            {conditionalSign}
          </span>
        )}

        {conditionalSignMode === "absolute" ? (
          // Обычный контент, знак позиционируется абсолютно
          <div>
            {/* Header with question body and hint button */}
            <div className="mb-4 flex items-start justify-between gap-4 empty:hidden">
              {showQuestionBody && body && (
                <div className="flex-1">
                  <div className="whitespace-pre-line text-lg font-semibold leading-snug text-slate-900 sm:text-xl">
                    {body}
                  </div>
                </div>
              )}
              {hint && (
                <button
                  type="button"
                  onClick={() => {
                    showAlert(hint, "hint", 10000);
                  }}
                  className="-mt-1.5 flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-sun/35 px-3 text-sm font-semibold text-ink transition-colors hover:bg-sun/60"
                  title={t("taskEditor.showHint")}
                >
                  <PiLightbulb className="size-4.5" />
                  <span>{t("taskEditor.hint")}</span>
                </button>
              )}
            </div>

            {/* Task content */}
            {children}
          </div>
        ) : (
          // Inline mode: знак стоит в одной строке с контентом
          <div className="flex items-start gap-2 ">
            {conditionalSign && (
              <span className="shrink-0 text-2xl font-bold leading-snug text-blue-700">
                {conditionalSign}
              </span>
            )}
            <div className="min-w-0 flex-1">
              {/* Header with question body and hint button */}
              <div className="mb-4 flex items-start justify-between gap-4 empty:hidden">
                {showQuestionBody && body && (
                  <div className="flex-1">
                    <div className="whitespace-pre-line text-lg font-semibold leading-snug text-slate-900 sm:text-xl">
                      {body}
                    </div>
                  </div>
                )}
                {hint && (
                  <button
                    type="button"
                    onClick={() => {
                      showAlert(hint, "hint", 10000);
                    }}
                    className="-mt-1.5 flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-sun/35 px-3 text-sm font-semibold text-ink transition-colors hover:bg-sun/60"
                    title={t("taskEditor.showHint")}
                  >
                    <PiLightbulb className="size-4.5" />
                    <span>{t("taskEditor.hint")}</span>
                  </button>
                )}
              </div>

              {/* Task content */}
              {children}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
