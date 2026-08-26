"use client";

import { useState } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import ChoiceList from "./ChoiceList";
import TaskFooter from "./TaskFooter";

type MultipleChoiceViewProps = {
  widgetId: number;
};

export default function MultipleChoiceView({
  widgetId,
}: MultipleChoiceViewProps) {
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const options = currentQuestion?.options || [];

  const handleToggle = (optionId: number | undefined) => {
    if (optionId === undefined) return;

    const newSelected = selectedIds.includes(optionId)
      ? selectedIds.filter((id) => id !== optionId)
      : [...selectedIds, optionId];

    setSelectedIds(newSelected);
    setResult(null);
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0 || !currentQuestion?.id) {
      return;
    }

    setSubmitting(true);
    const answer = { selected_ids: selectedIds };

    const response = await submit(currentQuestion.id, answer);

    if (response) {
      setResult(response);
    }

    setSubmitting(false);
  };

  if (!currentQuestion || options.length === 0) {
    return null;
  }

  return (
    <TaskViewWrapper widgetId={widgetId}>
      <ChoiceList
        type="checkbox"
        name={`choice-${widgetId}`}
        options={options}
        isSelected={(id) => selectedIds.includes(id)}
        onSelect={handleToggle}
      />
      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={selectedIds.length === 0}
        onSubmit={handleSubmit}
      />
    </TaskViewWrapper>
  );
}
