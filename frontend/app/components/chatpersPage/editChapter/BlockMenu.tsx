"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { Block } from "@/app/types/block";
import { getColumnsCount } from "./layoutUtils";
import { useTranslations } from "next-intl";
import { PiArrowDown, PiArrowUp, PiArrowsOut, PiCaretDown, PiColumns, PiDrop, PiGridFour, PiSlidersHorizontal, PiSquare, PiTrash } from "react-icons/pi";
import { confirmDelete } from "@/app/libs/dialogs";
import { buttonClass } from "@/app/components/ui/button";
import { ColorInput, MenuItem, menuClass, NumberInput, Swatch } from "./editorUi";

type Section = "color" | "columns" | "layout" | "size" | "border";

// Color keys for translation
const PRESET_COLOR_KEYS = [
  { key: "colorDefault", value: "" },
  { key: "colorWhite", value: "#ffffff" },
  { key: "colorLightGray", value: "#f3f4f6" },
  { key: "colorBlue", value: "#dbeafe" },
  { key: "colorGreen", value: "#dcfce7" },
  { key: "colorYellow", value: "#fef9c3" },
  { key: "colorPink", value: "#fce7f3" },
  { key: "colorPurple", value: "#ede9fe" },
  { key: "colorOrange", value: "#ffedd5" },
];

const LAYOUT_OPTIONS = [
  { code: "full", label: "1", cols: 1 },
  { code: "two_equal", label: "1 | 1", cols: 2 },
  // { code: "left_wide", label: "2 | 1", cols: 2 },
  // { code: "right_wide", label: "1 | 2", cols: 2 },
  { code: "three_cols", label: "1|1|1", cols: 3 },
  // { code: "three_center_wide", label: "1|2|1", cols: 3 },
];

type BlockMenuProps = {
  currentColor: string;
  currentStyle: Block["style"];
  currentLayoutType: string;
  columnsCount: number;
  widgets: Block["widgets"];
  onColorChange: (color: string) => void;
  onStyleChange: (style: Block["style"]) => void;
  onLayoutChange: (layoutType: string, newColumnsCount: number) => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
};

export default function BlockMenu({
  currentColor,
  currentStyle,
  currentLayoutType,
  columnsCount,
  widgets,
  onColorChange,
  onStyleChange,
  onLayoutChange,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
}: BlockMenuProps) {
  const t = useTranslations("blockEditor");
  const tUi = useTranslations("editorUi");
  const [isOpen, setIsOpen] = useState(false);
  const [section, setSection] = useState<Section | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const padding = (currentStyle?.padding && typeof currentStyle.padding === 'object' && 'top' in currentStyle.padding)
    ? currentStyle.padding as { top: number; right: number; bottom: number; left: number }
    : { top: 0, right: 0, bottom: 0, left: 0 };
  
  const margin = (currentStyle?.margin && typeof currentStyle.margin === 'object' && 'top' in currentStyle.margin)
    ? currentStyle.margin as { top: number; right: number; bottom: number; left: number }
    : { top: 0, right: 0, bottom: 0, left: 0 };
  
  const border = (currentStyle?.border && typeof currentStyle.border === 'object' && 'width' in currentStyle.border)
    ? currentStyle.border as { width: number; color: string; radius: { topLeft: number; topRight: number; bottomRight: number; bottomLeft: number }; style: string }
    : {
        width: 0,
        color: "#000000",
        radius: { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 },
        style: "solid",
      };

  const handleSizeChange = (
    type: "padding" | "margin",
    side: "top" | "right" | "bottom" | "left",
    value: number
  ) => {
    const newStyle = {
      ...currentStyle,
      [type]: {
        ...(currentStyle?.[type] || { top: 0, right: 0, bottom: 0, left: 0 }),
        [side]: Math.max(0, value),
      },
    };
    onStyleChange(newStyle);
  };

  const handleResetSize = () => {
    const newStyle = {
      ...currentStyle,
      padding: { top: 0, right: 0, bottom: 0, left: 0 },
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    };
    onStyleChange(newStyle);
  };

  const handleBorderChange = (
    field: "width" | "color" | "style",
    value: number | string
  ) => {
    const newStyle = {
      ...currentStyle,
      border: {
        ...border,
        [field]: value,
      },
    };
    onStyleChange(newStyle);
  };

  const handleBorderRadiusChange = (
    corner: "topLeft" | "topRight" | "bottomRight" | "bottomLeft",
    value: number
  ) => {
    const newStyle = {
      ...currentStyle,
      border: {
        ...border,
        radius: {
          ...border.radius,
          [corner]: Math.max(0, value),
        },
      },
    };
    onStyleChange(newStyle);
  };

  const handleResetBorder = () => {
    const newStyle = {
      ...currentStyle,
      border: {
        width: 0,
        color: "#000000",
        radius: { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 },
        style: "solid",
      },
    };
    onStyleChange(newStyle);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [isOpen]);

  const setColumnColor = (index: number, color: string) => {
    const next = [...(currentStyle?.columnColors || Array(columnsCount).fill(""))];
    next[index] = color;
    onStyleChange({ ...currentStyle, columnColors: next });
  };

  const changeLayout = async (code: string) => {
    if (code === currentLayoutType) return;
    const nextCount = getColumnsCount(code);
    if (widgets.some((w) => w.column >= nextCount) && !(await confirmDelete(t("confirmColumnDelete")))) return;
    onLayoutChange(code, nextCount);
  };

  // Разделы раскрываются внутри меню: на телефоне им некуда выезжать вбок
  const sectionItem = (id: Section, icon: ReactNode, label: string, extra?: ReactNode) => (
    <MenuItem icon={icon} aria-expanded={section === id} onClick={() => setSection(section === id ? null : id)}>
      <span className="flex-1">{label}</span>
      {extra}
      <PiCaretDown className={`!size-4 transition-transform ${section === id ? "rotate-180" : ""}`} />
    </MenuItem>
  );
  const sectionClass = "mb-1.5 space-y-4 rounded-lg bg-slate-50 p-3";
  const legend = "mb-2 text-[13px] font-semibold text-slate-800";
  const SIDES = ["top", "right", "bottom", "left"] as const;
  const CORNERS = ["topLeft", "topRight", "bottomLeft", "bottomRight"] as const;
  const cap = (value: string) => value[0].toUpperCase() + value.slice(1);

  return (
    <div className={`relative ${isOpen ? "z-30" : "z-20"}`} ref={menuRef} onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="grid size-9 place-items-center rounded-lg text-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 aria-expanded:bg-ice aria-expanded:text-blue-700"
        title={t("blockMenu")}
        aria-label={t("blockMenu")}
        aria-expanded={isOpen}
      >
        <PiSlidersHorizontal />
      </button>

      {isOpen && (
        <div className={`${menuClass} w-72`}>
          {sectionItem(
            "color",
            <PiDrop />,
            t("backgroundColor"),
            <span className="size-5 rounded-md border border-slate-300" style={{ backgroundColor: currentColor || "#ffffff" }} />
          )}
          {section === "color" && (
            <div className={sectionClass}>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLOR_KEYS.map((color) => (
                  <Swatch
                    key={color.key}
                    color={color.value}
                    label={t(color.key)}
                    active={(currentColor || "") === color.value}
                    onClick={() => onColorChange(color.value)}
                  />
                ))}
              </div>
              <ColorInput label={t("customColor")} value={currentColor || "#ffffff"} onChange={onColorChange} />
            </div>
          )}

          {columnsCount > 1 && sectionItem("columns", <PiColumns />, tUi("columnColors"))}
          {columnsCount > 1 && section === "columns" && (
            <div className={sectionClass}>
              {Array.from({ length: columnsCount }).map((_, i) => {
                const color = currentStyle?.columnColors?.[i] || "";
                return (
                  <div key={i} className="space-y-2">
                    <p className={legend}>{tUi("column", { n: i + 1 })}</p>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLOR_KEYS.map((preset) => (
                        <Swatch
                          key={preset.key}
                          color={preset.value}
                          label={t(preset.key)}
                          active={color === preset.value}
                          onClick={() => setColumnColor(i, preset.value)}
                        />
                      ))}
                    </div>
                    <ColorInput label={t("customColor")} value={color || "#ffffff"} onChange={(value) => setColumnColor(i, value)} />
                  </div>
                );
              })}
              <button
                type="button"
                className={buttonClass("secondary", "sm", "w-full")}
                onClick={() => onStyleChange({ ...currentStyle, columnColors: Array(columnsCount).fill("") })}
              >
                {tUi("reset")}
              </button>
            </div>
          )}

          {sectionItem(
            "layout",
            <PiGridFour />,
            t("blockLayout"),
            <span className="text-sm text-slate-500">{tUi("columnsCount", { n: columnsCount })}</span>
          )}
          {section === "layout" && (
            <div className={`${sectionClass} grid grid-cols-3 gap-2 !space-y-0`}>
              {LAYOUT_OPTIONS.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  aria-pressed={option.code === currentLayoutType}
                  aria-label={tUi("columnsCount", { n: option.cols })}
                  onClick={() => changeLayout(option.code)}
                  className={`flex h-14 gap-1 rounded-lg border-2 bg-white p-1.5 transition-colors ${
                    option.code === currentLayoutType ? "border-blue-700" : "border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {Array.from({ length: option.cols }).map((_, i) => (
                    <span key={i} className={`flex-1 rounded ${option.code === currentLayoutType ? "bg-blue-700" : "bg-sky"}`} />
                  ))}
                </button>
              ))}
            </div>
          )}

          {sectionItem("size", <PiArrowsOut />, t("blockSize"))}
          {section === "size" && (
            <div className={sectionClass}>
              {(["padding", "margin"] as const).map((type) => (
                <div key={type}>
                  <p className={legend}>{t(type)}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {SIDES.map((side) => (
                      <NumberInput
                        key={side}
                        label={t(`${type}${cap(side)}`)}
                        value={(type === "padding" ? padding : margin)[side]}
                        onChange={(value) => handleSizeChange(type, side, value)}
                      />
                    ))}
                  </div>
                </div>
              ))}
              <button type="button" onClick={handleResetSize} className={buttonClass("secondary", "sm", "w-full")}>
                {t("resetSize")}
              </button>
            </div>
          )}

          {sectionItem("border", <PiSquare />, t("border"))}
          {section === "border" && (
            <div className={sectionClass}>
              <div className="grid grid-cols-2 items-end gap-2">
                <NumberInput label={t("borderWidth")} value={border.width} onChange={(value) => handleBorderChange("width", value)} />
                <label className="block text-[13px] text-slate-600">
                  {t("borderStyle")}
                  <select
                    value={border.style || "solid"}
                    onChange={(e) => handleBorderChange("style", e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20"
                  >
                    {["solid", "dashed", "dotted", "none"].map((style) => (
                      <option key={style} value={style}>
                        {t(`borderStyle${cap(style)}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <ColorInput label={t("borderColor")} value={border.color || "#000000"} onChange={(value) => handleBorderChange("color", value)} />
              <div>
                <p className={legend}>{t("borderRadius")}</p>
                <div className="grid grid-cols-2 gap-2">
                  {CORNERS.map((corner) => (
                    <NumberInput
                      key={corner}
                      label={t(`borderRadius${cap(corner)}`)}
                      value={border.radius[corner]}
                      onChange={(value) => handleBorderRadiusChange(corner, value)}
                    />
                  ))}
                </div>
              </div>
              <button type="button" onClick={handleResetBorder} className={buttonClass("secondary", "sm", "w-full")}>
                {t("resetBorder")}
              </button>
            </div>
          )}

          <div className="mx-3 my-1.5 border-t border-slate-200" />
          {canMoveUp && (
            <MenuItem
              icon={<PiArrowUp />}
              onClick={() => {
                onMoveUp?.();
                setIsOpen(false);
              }}
            >
              {t("moveBlockUp")}
            </MenuItem>
          )}
          {canMoveDown && (
            <MenuItem
              icon={<PiArrowDown />}
              onClick={() => {
                onMoveDown?.();
                setIsOpen(false);
              }}
            >
              {t("moveBlockDown")}
            </MenuItem>
          )}
          <MenuItem
            danger
            icon={<PiTrash />}
            onClick={async () => {
              setIsOpen(false);
              if (await confirmDelete(t("confirmDeleteBlock"))) onDelete();
            }}
          >
            {t("deleteBlock")}
          </MenuItem>
        </div>
      )}
    </div>
  );
}
