import type { DragEventHandler } from "react";
import Image from "next/image";
import { PiCheckBold } from "react-icons/pi";
import type { QuestionOption } from "@/entities/question";

export type MatchItemState = "idle" | "selected" | "dimmed" | "target" | "hover";

const STATE_CLASS: Record<MatchItemState, string> = {
  idle: "border-slate-300 bg-white hover:border-blue-700",
  selected: "border-blue-700 bg-ice ring-3 ring-blue-700/20",
  dimmed: "border-slate-200 bg-slate-50 opacity-50",
  target: "border-dashed border-blue-700 bg-ice/40",
  hover: "border-blue-700 bg-ice",
};

type MatchItemProps = {
  /** По нему ищутся концы линии */
  itemId: string;
  option: QuestionOption;
  state: MatchItemState;
  /** Цвет линии, если карточка уже соединена */
  color?: string;
  height: number;
  onClick: () => void;
  draggable?: boolean;
  onDragStart?: DragEventHandler;
  onDragEnd?: DragEventHandler;
  onDragOver?: DragEventHandler;
  onDragLeave?: DragEventHandler;
  onDrop?: DragEventHandler;
};

export function MatchItem({ itemId, option, state, color, height, onClick, ...drag }: MatchItemProps) {
  return (
    <div
      data-item={itemId}
      role="button"
      tabIndex={0}
      aria-pressed={color !== undefined || state === "selected"}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        onClick();
      }}
      style={{ minHeight: height, ...(color && { borderColor: color, backgroundColor: `${color}22` }) }}
      className={`relative flex w-full cursor-pointer select-none flex-col items-center justify-center rounded-xl border-2 p-3 text-center transition-[background-color,border-color,opacity] ${
        color ? "" : STATE_CLASS[state]
      }`}
      {...drag}
    >
      {option.image_url && (
        <div className="relative w-full flex-1 min-h-0 mb-2 max-h-[60%]">
          <Image src={option.image_url} alt="" fill className="object-contain rounded" unoptimized />
        </div>
      )}
      {color && (
        <div
          className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full text-xs text-white"
          style={{ backgroundColor: color }}
        >
          <PiCheckBold />
        </div>
      )}
      <p className="text-base sm:text-lg leading-snug text-slate-900 wrap-anywhere">{option.body || "\u00A0"}</p>
    </div>
  );
}
