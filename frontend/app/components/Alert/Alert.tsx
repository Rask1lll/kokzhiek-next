"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { PiCheckBold, PiInfo, PiLightbulb, PiWarning, PiWarningCircle, PiX } from "react-icons/pi";
import { buttonClass } from "@/app/components/ui/button";
import { Alert as AlertType } from "@/app/types/alert";

const LOOK: Record<AlertType["type"], { icon: typeof PiX; tile: string }> = {
  success: { icon: PiCheckBold, tile: "bg-leaf text-white" },
  error: { icon: PiWarningCircle, tile: "bg-red-700 text-white" },
  warning: { icon: PiWarning, tile: "bg-sun text-ink" },
  info: { icon: PiInfo, tile: "bg-blue-700 text-white" },
  hint: { icon: PiLightbulb, tile: "bg-sun text-ink" },
};

type AlertProps = {
  alert: AlertType;
  onClose: (id: string) => void;
};

export default function Alert({ alert, onClose }: AlertProps) {
  const t = useTranslations("common");
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const handleClose = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      onClose(alert.id);
    }, 300); // Время для анимации выхода
  }, [alert.id, onClose]);

  useEffect(() => {
    // Анимация появления
    setTimeout(() => setIsVisible(true), 10);

    // Автоматическое закрытие если указана длительность
    if (alert.duration && alert.duration > 0) {
      const timer = setTimeout(() => {
        handleClose();
      }, alert.duration);

      return () => clearTimeout(timer);
    }
  }, [alert.duration, handleClose]);

  const { icon: Icon, tile } = LOOK[alert.type];

  return (
    <div
      role={alert.type === "error" ? "alert" : "status"}
      className={`flex w-[min(420px,calc(100vw-2rem))] items-stretch overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-float transition-[opacity,transform] duration-300 ${
        isVisible && !isExiting ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
      }`}
    >
      <span className={`grid w-14 shrink-0 place-items-center ${tile}`}>
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <p className="min-w-0 flex-1 py-4 pl-4 text-[15px] font-medium leading-snug">{alert.message}</p>
      <button type="button" onClick={handleClose} aria-label={t("close")} className={buttonClass("ghost", "icon", "m-2")}>
        <PiX />
      </button>
    </div>
  );
}
