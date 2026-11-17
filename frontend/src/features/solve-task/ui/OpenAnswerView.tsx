"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { controlClass } from "@/shared/ui/fields";
import { TaskFooter } from "./TaskFooter";
import { taskView } from "./TaskView";

export const OpenAnswerView = taskView(function OpenAnswer({ question, attempt }) {
  const t = useTranslations("taskEditor");
  const [answer, setAnswer] = useState("");

  return (
    <>
      <textarea
        spellCheck
        value={answer}
        onChange={(e) => {
          setAnswer(e.target.value);
          attempt.reset();
        }}
        placeholder={t("studentAnswerPlaceholder")}
        aria-label={t("studentAnswerPlaceholder")}
        className={controlClass(false, "!h-auto min-h-36 resize-y py-3 text-lg leading-relaxed")}
      />
      <TaskFooter
        attempt={attempt}
        disabled={!answer.trim()}
        onSubmit={() => attempt.send({ answer: answer.trim() })}
        byTeacher={!question.data?.has_correct_answer}
      />
    </>
  );
});
