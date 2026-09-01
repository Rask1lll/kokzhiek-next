"use client";

import { useState, useMemo } from "react";
import { useQuestions } from "@/app/hooks/useQuestions";
import { useAttempt } from "@/app/hooks/useAttempt";
import TaskViewWrapper from "./TaskViewWrapper";
import { useTranslations } from "next-intl";
import TaskFooter from "./TaskFooter";

type DropDownViewProps = {
  widgetId: number;
};

export default function DropDownView({ widgetId }: DropDownViewProps) {
  const t = useTranslations("taskView");
  const { questions } = useQuestions(widgetId);
  const { loading, error, submit } = useAttempt(widgetId);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{
    is_correct: boolean;
    points_earned: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const questionsArray = questions;
  const currentQuestion = questionsArray.length > 0 ? questionsArray[0] : null;
  const body = currentQuestion?.body || "";
  const data = currentQuestion?.data as
    | { dropdowns?: Array<{ id: string; correct_index: number }> }
    | undefined;
  // Extract dropdown IDs from objects
  const dropdowns = useMemo(() => {
    const dropdownsArray = data?.dropdowns || [];
    return dropdownsArray.map((d) => d.id);
  }, [data?.dropdowns]);
  const options = useMemo(
    () => currentQuestion?.options || [],
    [currentQuestion?.options],
  );

  // Create a map of dropdownId -> options array
  const dropdownOptionsMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    dropdowns.forEach((dropdownId) => {
      const dropdownOptions = options
        .filter((opt) => opt.match_id === dropdownId)
        .map((opt) => opt.body)
        .filter(Boolean);
      if (dropdownOptions.length > 0) {
        map[dropdownId] = dropdownOptions;
      }
    });
    return map;
  }, [dropdowns, options]);

  const handleSelect = (dropdownId: string, selectedIndex: number) => {
    const newAnswers = { ...answers, [dropdownId]: selectedIndex };
    setAnswers(newAnswers);
    setResult(null);
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length === 0 || !currentQuestion?.id) {
      return;
    }

    setSubmitting(true);
    const answer = { answers };

    const response = await submit(currentQuestion.id, answer);

    if (response) {
      setResult(response);
    }

    setSubmitting(false);
  };

  // Render text with inline dropdowns
  const renderContent = () => {
    const parts = body.split(/(\{\{[^}]+\}\})/g);

    return parts.map((part, index) => {
      const match = part.match(/\{\{([^}]+)\}\}/);

      if (match) {
        // match[1] contains the ID without curly braces (e.g., "dropdown1")
        // match[0] contains the full match with braces (e.g., "{{dropdown1}}")
        const dropdownId = match[1];
        if (dropdowns.includes(dropdownId)) {
          const dropdownOptions = dropdownOptionsMap[dropdownId] || [];
          return (
            <select
              key={index}
              value={answers[dropdownId] ?? ""}
              onChange={(e) => handleSelect(dropdownId, Number(e.target.value))}
              className={`mx-1 h-11 max-w-full rounded-[10px] border-2 px-3 text-lg font-medium outline-none transition-colors focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 ${
                answers[dropdownId] === undefined ? "border-dashed border-slate-400 bg-white text-slate-600" : "border-blue-700 bg-ice/60 text-blue-800"
              }`}
            >
              <option value="" disabled>
                {t("choose")}
              </option>
              {dropdownOptions.map((opt, optIndex) => (
                <option key={optIndex} value={optIndex}>
                  {opt}
                </option>
              ))}
            </select>
          );
        }
      }
      return <span key={index}>{part}</span>;
    });
  };

  if (!currentQuestion || !body) {
    return null;
  }

  return (
    <TaskViewWrapper widgetId={widgetId} showQuestionBody={false}>
      <div className="text-lg text-lg sm:text-xl text-slate-900 leading-[2.4]">
        {renderContent()}
      </div>

      <TaskFooter
        result={result}
        error={error}
        busy={submitting || loading}
        disabled={Object.keys(answers).length === 0}
        onSubmit={handleSubmit}
      />
    </TaskViewWrapper>
  );
}
