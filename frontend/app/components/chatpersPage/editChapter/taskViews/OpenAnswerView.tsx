"use client";

import { useState } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import { controlClass } from "@/app/components/ui/fields";
import TaskFooter from "./TaskFooter";
import { useTranslations } from "next-intl";

type OpenAnswerViewProps = {
  widgetId: number;
};

export default function OpenAnswerView({ widgetId }: OpenAnswerViewProps) {
  const t = useTranslations("taskEditor");
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const currentQuestion =
    Array.isArray(questions) && questions.length > 0 ? questions[0] : null;

  const hasCorrectAnswer =
    (currentQuestion?.data as { has_correct_answer?: boolean })
      ?.has_correct_answer ?? false;

  const handleSubmit = async () => {
    if (!answer.trim() || !currentQuestion?.id) return;

    setSubmitting(true);
    const response = await submit(currentQuestion.id, { answer: answer.trim() });

    if (response) {
      setResult(response);
    }
    setSubmitting(false);
  };

  if (!currentQuestion) {
    return null;
  }

  return (
    <TaskViewWrapper widgetId={widgetId}>
      <textarea
        spellCheck
        value={answer}
        onChange={(e) => {
          setAnswer(e.target.value);
          setResult(null);
        }}
        placeholder={t("studentAnswerPlaceholder")}
        aria-label={t("studentAnswerPlaceholder")}
        className={controlClass(false, "!h-auto min-h-36 resize-y py-3 text-lg leading-relaxed")}
      />

      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={!answer.trim()}
        onSubmit={handleSubmit}
        byTeacher={!hasCorrectAnswer}
      />
    </TaskViewWrapper>
  );
}
