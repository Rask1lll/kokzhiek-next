"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PiCaretDown, PiX } from "react-icons/pi";
import { splitTemplate } from "@/entities/question";
import { Button } from "@/shared/ui/button";
import { byOrder, newOption, patchOption, renumber } from "../lib/options";
import { inputClass } from "./OptionRow";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

type Dropdown = { id: string; correct_index: number };

/** В тексте стоят метки {{dropdown1}}, варианты каждого списка связаны с ней через match_id */
function DropDownForm({ question, save, saveLater }: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const [editingId, setEditingId] = useState<string | null>(null);

  const options = question.options ?? [];
  const dropdowns = (question.data?.dropdowns as Dropdown[]) ?? [];
  const editing = dropdowns.find((d) => d.id === editingId);
  const optionsOf = (dropdownId: string) => byOrder(options.filter((o) => o.match_id === dropdownId));

  const withCorrectIndex = (dropdown: Dropdown, correct_index: number) =>
    dropdowns.map((d) => (d.id === dropdown.id ? { ...d, correct_index } : d));

  const insertDropdown = () => {
    const id = `dropdown${dropdowns.length + 1}`;
    save({
      body: `${question.body}{{${id}}}`,
      data: { dropdowns: [...dropdowns, { id, correct_index: 0 }] },
      options: [
        ...options,
        newOption({ is_correct: true, match_id: id, order: 0 }),
        newOption({ match_id: id, order: 1 }),
      ],
    });
  };

  const removeDropdown = async (dropdown: Dropdown) => {
    await save({
      body: question.body.replace(`{{${dropdown.id}}}`, ""),
      data: { dropdowns: dropdowns.filter((d) => d.id !== dropdown.id) },
      options: options.filter((o) => o.match_id !== dropdown.id),
    });
    setEditingId(null);
  };

  const addOption = (dropdown: Dropdown) =>
    save({ options: [...options, newOption({ match_id: dropdown.id, order: optionsOf(dropdown.id).length })] });

  const removeOption = (dropdown: Dropdown, index: number) => {
    const others = options.filter((o) => o.match_id !== dropdown.id);
    const rest = optionsOf(dropdown.id).filter((_, i) => i !== index);
    const shift = index <= dropdown.correct_index ? 1 : 0;
    save({
      options: [...others, ...renumber(rest)],
      data: { dropdowns: withCorrectIndex(dropdown, Math.max(0, dropdown.correct_index - shift)) },
    });
  };

  const setCorrectIndex = (dropdown: Dropdown, index: number) =>
    save({ data: { dropdowns: withCorrectIndex(dropdown, index) } });

  return (
    <div className="w-full space-y-4">
      {/* Text editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">
            {t("taskLabel")}
          </span>
          <Button
            content={t("insertList")}
            color="blue"
            size="sm"
            onClick={insertDropdown}
          />
        </div>

        <textarea
          spellCheck
          value={question.body}
          onChange={(e) => saveLater({ body: e.target.value })}
          placeholder={t("insertListPlaceholder")}
          className="min-h-24 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 resize-y"
        />

        <p className="text-sm text-slate-600">
          {t("hintDropdown", { placeholder: "{{id}}" })}
        </p>
      </div>

      {/* Preview */}
      {question.body && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            {t("previewClick")}
          </span>
          <div className="text-lg leading-loose text-slate-900">
            {splitTemplate(question.body).map(({ text, key }, index) => {
              const dropdown = dropdowns.find((d) => d.id === key);
              if (!dropdown) return <span key={index}>{text}</span>;
              const correctOption = optionsOf(dropdown.id)[dropdown.correct_index];
              return (
                <span key={index} className="inline-block mx-1">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingId(
                        editingId === dropdown.id ? null : dropdown.id
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-[10px] border-2 px-3 py-1 text-base font-semibold leading-snug transition-colors ${
                      editingId === dropdown.id
                        ? "border-blue-700 bg-blue-700 text-white"
                        : "border-blue-700 bg-ice/60 text-blue-800 hover:bg-ice"
                    }`}
                  >
                    {correctOption?.body || "..."}
                    <PiCaretDown className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Dropdown editor */}
      {editing && (
        <div className="space-y-3 rounded-xl border-2 border-blue-700 bg-ice/40 p-4">
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-blue-800">
              {t("editingList")}
            </span>
            <div className="flex gap-2">
              <Button
                content={t("deleteList")}
                color="red"
                size="sm"
                onClick={() => removeDropdown(editing)}
              />
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <PiX className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-700">
              {t("optionsCorrect")}
            </span>
            {optionsOf(editing.id).map((option, index) => (
              <div key={option.id || index} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correct-${editing.id}`}
                  checked={editing.correct_index === index}
                  onChange={() => setCorrectIndex(editing, index)}
                  className="size-5 cursor-pointer accent-blue-700"
                />
                <input
                  spellCheck={false}
                  type="text"
                  value={option.body || ""}
                  onChange={(e) => saveLater({ options: patchOption(options, option.id, { body: e.target.value }) })}
                  placeholder={t("Variant")}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => removeOption(editing, index)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                >
                  <PiX className="w-4 h-4" />
                </button>
              </div>
            ))}
            <Button
              content={t("addVariant")}
              color="slate"
              size="sm"
              onClick={() => addOption(editing)}
            />
          </div>
        </div>
      )}

      {/* List of all dropdowns */}
      {dropdowns.length > 0 && !editingId && (
        <div className="space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t("allLists")}
          </span>
          {dropdowns.map((dropdown, index) => {
            const dropdownOptions = optionsOf(dropdown.id);
            const correctOption = dropdownOptions[dropdown.correct_index];

            return (
              <button
                type="button"
                key={dropdown.id}
                onClick={() => setEditingId(dropdown.id)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left transition-colors hover:border-blue-700"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-600">
                    #{index + 1}
                  </span>
                  <span className="text-base text-slate-800">
                    {dropdownOptions.map((opt) => opt.body).join(" / ")}
                  </span>
                </div>
                <span className="text-[15px] font-semibold text-leaf">
                  ✓ {correctOption?.body || "..."}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const DropDown = taskEditor(DropDownForm);
