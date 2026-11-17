"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PiCaretDown, PiCaretUp } from "react-icons/pi";
import { buttonClass } from "@/shared/ui/button";
import { shuffle } from "../lib/shuffle";
import { TaskFooter } from "./TaskFooter";
import { taskView, type TaskViewProps } from "./TaskView";

function Order({ options, attempt }: TaskViewProps) {
  const t = useTranslations("taskView");
  const [order, setOrder] = useState(() => shuffle(options.map((option) => option.id)));

  const move = (index: number, step: -1 | 1) => {
    const next = [...order];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setOrder(next);
    attempt.reset();
  };

  return (
    <>
      <p className="text-sm font-medium text-slate-600">{t("orderHint")}</p>
      <ol className="mt-3 space-y-2.5">
        {order.map((optionId, index) => {
          const option = options.find((o) => o.id === optionId);
          if (!option) return null;

          return (
            <li key={optionId} className="flex items-center gap-3.5 rounded-xl border-2 border-slate-200 bg-white p-2.5 pl-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ice text-base font-bold text-blue-800">{index + 1}</span>
              {option.image_url && (
                <span className="relative size-14 shrink-0">
                  <Image src={option.image_url} alt={option.body || ""} fill className="rounded-md object-cover" unoptimized />
                </span>
              )}
              <span className="min-w-0 flex-1 text-lg font-medium leading-snug wrap-anywhere">{option.body || t("empty")}</span>
              <span className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`${t("up")}: ${option.body}`}
                  title={t("up")}
                  className={buttonClass("secondary", "icon", "!size-10")}
                >
                  <PiCaretUp />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === order.length - 1}
                  aria-label={`${t("down")}: ${option.body}`}
                  title={t("down")}
                  className={buttonClass("secondary", "icon", "!size-10")}
                >
                  <PiCaretDown />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <TaskFooter attempt={attempt} disabled={order.length === 0} onSubmit={() => attempt.send({ order: order.map(String) })} />
    </>
  );
}

export const OrderView = taskView(Order, { isEmpty: (question) => !question.options?.length });
