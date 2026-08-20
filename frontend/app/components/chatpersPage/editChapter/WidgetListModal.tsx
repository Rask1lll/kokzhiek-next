"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiMagnifyingGlass } from "react-icons/pi";
import { DialogCard } from "@/app/components/ui/Dialog";
import { controlClass } from "@/app/components/ui/fields";
import { containers, widgets } from "@/app/libs/widgets";
import { tasks } from "@/app/libs/tasks";

type WidgetListModalProps = {
  onSelect?: (type: string) => void;
};

export default function WidgetListModal({ onSelect }: WidgetListModalProps) {
  const t = useTranslations("widgetModal");
  const tUi = useTranslations("editorUi");
  const tWidgets = useTranslations("widgetTypes");
  const tTasks = useTranslations("taskTypes");
  const tContainers = useTranslations("containerTypes");
  const [query, setQuery] = useState("");

  const text = query.trim().toLowerCase();
  const groups = [
    { title: t("widgets"), items: widgets, name: tWidgets },
    { title: t("tasks"), items: tasks, name: tTasks },
    { title: t("containers"), items: containers, name: tContainers },
  ]
    .map((group) => ({
      title: group.title,
      items: group.items
        .map((item) => ({ ...item, name: group.name(item.type), about: group.name(`${item.type}Desc`) }))
        .filter((item) => !text || `${item.name} ${item.about}`.toLowerCase().includes(text)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <DialogCard title={t("title")} wide>
      <div className="relative">
        <PiMagnifyingGlass className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tUi("search")}
          aria-label={tUi("search")}
          className={controlClass(false, "pl-11")}
        />
      </div>

      {groups.length === 0 && <p className="py-10 text-center text-slate-600">{tUi("nothing")}</p>}
      {groups.map((group) => (
        <section key={group.title} className="mt-6">
          <h3 className="mb-3 text-base font-semibold">{group.title}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {group.items.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => onSelect?.(item.type)}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200 p-3 text-left transition-colors hover:border-blue-700 hover:bg-ice/40"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-ice">{item.icon}</span>
                <span>
                  <span className="block font-semibold leading-snug">{item.name}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-slate-600">{item.about}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </DialogCard>
  );
}
