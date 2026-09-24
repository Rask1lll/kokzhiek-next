"use client";

import { useState } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import ChoiceList from "./ChoiceList";
import TaskFooter from "./TaskFooter";

type SingleChoiceViewProps = {
  widgetId: number;
  onChange?: (value: string) => void;
};

export default function SingleChoiceView({ widgetId }: SingleChoiceViewProps) {
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const options = currentQuestion?.options || [];

  const handleSelect = (optionId: number | undefined) => {
    if (optionId === undefined) return;
    setSelectedOptionId(optionId);
    setResult(null); // Сбрасываем предыдущий результат
  };

  const handleSubmit = async () => {
    if (selectedOptionId === null || !currentQuestion?.id) {
      return;
    }

    setSubmitting(true);
    const answer = { selected_id: selectedOptionId };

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
        type="radio"
        name={`choice-${widgetId}`}
        options={options}
        isSelected={(id) => selectedOptionId === id}
        onSelect={handleSelect}
      />
      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={selectedOptionId === null}
        onSubmit={handleSubmit}
      />
    </TaskViewWrapper>
  );
}
