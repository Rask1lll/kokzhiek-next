"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { PiArrowCounterClockwiseBold, PiClockBold, PiSpinnerGap } from "react-icons/pi";
import { C, Tile } from "@/app/components/mosaic/tiles";
import { buttonClass } from "@/app/components/ui/button";
import { FormAlert } from "@/app/components/ui/fields";
import { getNegativeFeedback, getPositiveFeedback } from "@/app/libs/feedback";

export type TaskResult = { is_correct: boolean; points_earned: number };

type TaskFooterProps = {
  result: TaskResult | null;
  error?: string | null;
  busy: boolean;
  disabled: boolean;
  onSubmit: () => void;
  /** Ответ проверит учитель, верно или нет пока неизвестно */
  byTeacher?: boolean;
};

/** Верный ответ: солнце встаёт из раскрытой книги */
function Sunrise() {
  return (
    <svg viewBox="0 0 100 100" className="size-16 shrink-0 self-stretch sm:size-20" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Tile x={0} y={0} bg={C.sky}>
        <circle className="sunrise" cx="50" cy="50" r="27" fill={C.sun} />
        <path d="M0 66C18 56 38 58 50 72V100H0Z" fill={C.leaf} />
        <path d="M100 66C82 56 62 58 50 72V100H100Z" fill={C.ink} />
      </Tile>
    </svg>
  );
}

function ResultPanel({ result, byTeacher }: { result: TaskResult; byTeacher?: boolean }) {
  const t = useTranslations("taskView");
  const tEditor = useTranslations("taskEditor");
  // Фраза выбирается один раз на ответ, иначе она меняется при каждой перерисовке
  const phrase = useMemo(() => (result.is_correct ? getPositiveFeedback() : getNegativeFeedback()), [result]);

  if (byTeacher) {
    return (
      <div role="status" className="mt-5 flex items-center gap-4 overflow-hidden rounded-xl bg-ice pr-4 text-ink">
        <span className="grid size-16 shrink-0 place-items-center self-stretch bg-blue-700 text-2xl text-white">
          <PiClockBold />
        </span>
        <p className="py-3 text-base font-semibold sm:text-lg">{tEditor("answerAccepted")}</p>
      </div>
    );
  }
  return (
    <div
      role="status"
      className={`mt-5 flex items-center gap-4 overflow-hidden rounded-xl pr-4 text-ink ${result.is_correct ? "bg-mint/50" : "bg-coral/20"}`}
    >
      {result.is_correct ? (
        <Sunrise />
      ) : (
        <span className="grid size-16 shrink-0 place-items-center self-stretch bg-coral text-2xl text-ink">
          <PiArrowCounterClockwiseBold />
        </span>
      )}
      <div className="py-3">
        <p className="text-base font-semibold sm:text-lg">{phrase}</p>
        {result.points_earned > 0 && <p className="text-sm font-medium">{t("points", { n: result.points_earned })}</p>}
      </div>
    </div>
  );
}

/** Низ любого задания: результат, ошибка и кнопка */
export default function TaskFooter({ result, error, busy, disabled, onSubmit, byTeacher }: TaskFooterProps) {
  const t = useTranslations("taskView");
  return (
    <div className="print:hidden">
      {result && <ResultPanel result={result} byTeacher={byTeacher} />}
      {error && (
        <div className="mt-5">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <div className="mt-5 flex justify-end">
        <button type="button" onClick={onSubmit} disabled={disabled || busy} aria-busy={busy} className={buttonClass("primary", "lg", "w-full sm:w-auto")}>
          {busy && <PiSpinnerGap className="size-5 animate-spin" aria-hidden="true" />}
          {busy ? t("sending") : t(byTeacher ? "send" : "submit")}
        </button>
      </div>
    </div>
  );
}
