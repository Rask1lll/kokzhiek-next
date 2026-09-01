"use client";

import { useMemo } from "react";

type ListViewProps = {
  value: string;
};

type ListItem = {
  id: string;
  text: string;
};

function parseItems(value: string): ListItem[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ListView({ value }: ListViewProps) {
  const items = useMemo(() => parseItems(value), [value]);

  if (items.length === 0) {
    return null;
  }

  return (
    <ul className="ml-6 list-disc space-y-1.5 text-[17px] leading-relaxed text-slate-900 marker:text-blue-700">
      {items.map((item) => (
        <li className="text-wrap wrap-anywhere" key={item.id}>
          {item.text}
        </li>
      ))}
    </ul>
  );
}
