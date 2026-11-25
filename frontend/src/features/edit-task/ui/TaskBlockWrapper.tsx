"use client";

import type { ReactNode } from "react";
import { useQuestions } from "@/entities/question";
import { WithSign } from "@/shared/ui/sign";

/** Фон и условный знак задания в редакторе */
export function TaskBlockWrapper({ widgetId, children }: { widgetId: number; children: ReactNode }) {
  const question = useQuestions(widgetId).questions[0];
  const { bgColor, signSize, conditionalSignMode } = (question?.data ?? {}) as Record<string, string | undefined>;

  return (
    <div className="w-full rounded-xl p-1" style={{ backgroundColor: bgColor || "#ffffff" }}>
      <WithSign url={question?.sign_url} size={signSize} mode={conditionalSignMode}>
        {children}
      </WithSign>
    </div>
  );
}
