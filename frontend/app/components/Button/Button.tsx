"use client";

import { ReactNode } from "react";
import { buttonClass } from "@/app/components/ui/button";

type ButtonProps = {
  size?: "xl" | "lg" | "md" | "sm";
  /** Осталось от прежнего вида: теперь все кнопки редактора одинаковые */
  color?: string;
  isActive?: boolean;
  onClick: (value: string) => void;
  content: string;
  value?: string;
  icon?: ReactNode;
};

export default function Button({ size = "sm", isActive = false, onClick, content, value, icon }: ButtonProps) {
  return (
    <button
      type="button"
      className={buttonClass(isActive ? "primary" : "secondary", size === "xl" ? "lg" : size, isActive ? "" : "!text-blue-700")}
      onClick={() => onClick(value || "")}
    >
      {icon}
      {content}
    </button>
  );
}
