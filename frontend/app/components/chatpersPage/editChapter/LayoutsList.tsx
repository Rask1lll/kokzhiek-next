"use client";

import { JSX } from "react/jsx-dev-runtime";
import { useTranslations } from "next-intl";
import { DialogCard } from "@/app/components/ui/Dialog";

type blockType = {
  nameKey: string;
  structure: JSX.Element;
  code: string;
};

const blocks: blockType[] = [
  // Single column
  {
    nameKey: "fullPage",
    structure: (
      <span className="block h-full w-full p-2">
        <span className="block h-full rounded-md bg-blue-700" />
      </span>
    ),
    code: "full",
  },

  // 2 columns
  {
    nameKey: "twoEqual",
    structure: (
      <span className="w-full h-full grid grid-cols-2 gap-2 p-2">
        <span className="bg-blue-700 rounded-md h-full" />
        <span className="bg-sky rounded-md h-full" />
      </span>
    ),
    code: "two_equal",
  },
  {
    nameKey: "leftWide",
    structure: (
      <span className="w-full h-full flex gap-2 p-2">
        <span className="bg-blue-700 rounded-md h-full flex-2" />
        <span className="bg-sun rounded-md h-full flex-1" />
      </span>
    ),
    code: "left_wide",
  },
  {
    nameKey: "rightWide",
    structure: (
      <span className="w-full h-full flex gap-2 p-2">
        <span className="bg-sun rounded-md h-full flex-1" />
        <span className="bg-blue-700 rounded-md h-full flex-2" />
      </span>
    ),
    code: "right_wide",
  },

  // 3 columns
  {
    nameKey: "threeCols",
    structure: (
      <span className="w-full h-full grid grid-cols-3 gap-2 p-2">
        <span className="bg-blue-700 rounded-md h-full" />
        <span className="bg-sky rounded-md h-full" />
        <span className="bg-sun rounded-md h-full" />
      </span>
    ),
    code: "three_cols",
  },
  {
    nameKey: "threeCenterWide",
    structure: (
      <span className="w-full h-full flex gap-2 p-2">
        <span className="bg-blue-700 rounded-md h-full flex-1" />
        <span className="bg-sky rounded-md h-full flex-2" />
        <span className="bg-sun rounded-md h-full flex-1" />
      </span>
    ),
    code: "three_center_wide",
  },

  // Sidebar layouts
  {
    nameKey: "sidebarLeft",
    structure: (
      <span className="w-full h-full flex gap-2 p-2">
        <span className="bg-blue-700 rounded-md h-full w-1/4" />
        <span className="bg-sun rounded-md h-full flex-1" />
      </span>
    ),
    code: "sidebar_left",
  },
  {
    nameKey: "sidebarRight",
    structure: (
      <span className="w-full h-full flex gap-2 p-2">
        <span className="bg-sun rounded-md h-full flex-1" />
        <span className="bg-blue-700 rounded-md h-full w-1/4" />
      </span>
    ),
    code: "sidebar_right",
  },
];

type LayoutsListProps = {
  onSelect: (layoutCode: string) => void;
};

export default function LayoutsList({ onSelect }: LayoutsListProps) {
  const t = useTranslations("chapterEditor");
  return (
    <DialogCard title={t("selectBlockType")} wide>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {blocks.map((el) => (
          <button
            key={el.code}
            type="button"
            onClick={() => onSelect(el.code)}
            className="rounded-xl border-2 border-slate-200 p-2 pb-3 transition-colors hover:border-blue-700 hover:bg-ice/40"
          >
            <span className="block h-24" aria-hidden="true">
              {el.structure}
            </span>
            <span className="mt-1 block px-1 text-sm font-semibold leading-snug">{t(el.nameKey)}</span>
          </button>
        ))}
      </div>
    </DialogCard>
  );
}
