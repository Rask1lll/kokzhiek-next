"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiPlus, PiX } from "react-icons/pi";
import { buttonClass } from "@/app/components/ui/button";

type ListWidgetProps = {
  value: string; // JSON string of items array
  onChange: (value: string) => void;
};

type ListItem = {
  id: string;
  text: string;
};

export default function ListWidget({ value, onChange }: ListWidgetProps) {
  const tr = useTranslations("richText");
  // Parse items from JSON string or default to empty array
  const parseItems = (): ListItem[] => {
    try {
      const parsed = JSON.parse(value || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const [items, setItems] = useState<ListItem[]>(() => {
    const parsed = parseItems();
    return parsed.length > 0 ? parsed : [{ id: crypto.randomUUID(), text: "" }];
  });

  const updateItems = (newItems: ListItem[]) => {
    setItems(newItems);
    onChange(JSON.stringify(newItems));
  };

  const handleItemChange = (id: string, text: string) => {
    const newItems = items.map((item) =>
      item.id === id ? { ...item, text } : item
    );
    updateItems(newItems);
  };

  const addItem = () => {
    const newItems = [...items, { id: crypto.randomUUID(), text: "" }];
    updateItems(newItems);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    const newItems = items.filter((item) => item.id !== id);
    updateItems(newItems);
  };

  const handleKeyDown = (e: React.KeyboardEvent, id: string, index: number) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addItem();
    } else if (
      e.key === "Backspace" &&
      items[index].text === "" &&
      items.length > 1
    ) {
      e.preventDefault();
      removeItem(id);
    }
  };

  return (
    <div className="w-full pr-11">
      <ul className="space-y-0.5">
        {items.map((item, index) => (
          <li key={item.id} className="group/item flex items-center gap-3">
            <span className="size-1.5 shrink-0 rounded-full bg-blue-700" aria-hidden="true" />
            <input
              spellCheck
              type="text"
              value={item.text}
              onChange={(e) => handleItemChange(item.id, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, item.id, index)}
              placeholder={tr("listItem")}
              className="h-10 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-[17px] outline-none placeholder:text-slate-500 focus:bg-slate-50"
              autoFocus={index === items.length - 1 && item.text === ""}
            />
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                title={tr("removeItem")}
                aria-label={tr("removeItem")}
                className={buttonClass("dangerGhost", "icon")}
              >
                <PiX />
              </button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={addItem} className={buttonClass("ghost", "sm", "mt-1 !px-2 !text-blue-700")}>
        <PiPlus className="size-4" />
        {tr("addItem")}
      </button>
    </div>
  );
}
