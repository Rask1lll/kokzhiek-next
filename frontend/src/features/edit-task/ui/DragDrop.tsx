"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { PiTrash } from "react-icons/pi";
import { newOption, renumber } from "../lib/options";
import { useTaskOptions } from "../model/useTaskOptions";
import { ImageUploadButton, inputClass, RemoveImageButton } from "./OptionRow";
import { taskEditor, type TaskFormProps } from "./TaskEditor";

/** В тексте стоят метки {{{0}}}, правильный ответ контейнера лежит в варианте на том же месте */
function DragDropForm(task: TaskFormProps) {
  const t = useTranslations("taskEditor");
  const { question, save, saveLater } = task;
  const actions = useTaskOptions(task);
  const { options } = actions;
  const cells = (question.data?.cells as string[]) ?? [];

  const addCell = () => {
    // Метка не должна повторить ту, что осталась после удаления соседней
    const id = String(Math.max(-1, ...cells.map(Number)) + 1);
    save({
      body: `${question.body}{{{${id}}}}`,
      data: { cells: [...cells, id] },
      options: [...options, newOption({ is_correct: true, order: options.length })],
    });
  };

  const setAnswer = (index: number, body: string) => {
    if (options[index]) actions.setBody(options[index].id, body);
    else save({ options: [...options, newOption({ body, is_correct: true, order: index })] });
  };

  const removeCell = (id: string, index: number) =>
    save({
      body: question.body.replace(`{{{${id}}}}`, ""),
      data: { cells: cells.filter((cell) => cell !== id) },
      options: renumber(options.filter((_, i) => i !== index)),
    });

  return (
    <div className="w-full space-y-4">
      {/* Заголовок с кнопкой */}
      <div className="flex flex-wrap items-start justify-between gap-3 pr-12">
        <div>
          <p className="text-sm font-medium text-slate-700">{t("taskText")}</p>
          <p className="mt-0.5 text-sm text-slate-600">{t("hintContainers", { placeholder: "{{{id}}}" })}</p>
        </div>
        <button
          onClick={addCell}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[10px] border border-slate-300 bg-white px-3.5 text-sm font-semibold text-blue-700 hover:border-slate-400"
        >
          <span>+</span>
          {t("addContainer")}
        </button>
      </div>

      {/* Текстовое поле */}
      <textarea
        spellCheck
        className="min-h-24 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-blue-700 focus:ring-3 focus:ring-blue-700/20 resize-y"
        placeholder={t("questionPlaceholder")}
        value={question.body}
        onChange={(e) => {
          saveLater({ body: e.target.value });
          e.target.style.height = `${e.target.scrollHeight}px`;
        }}
      />

      {/* Контейнеры */}
      <div className="rounded-xl bg-slate-50 p-4">
        <div className="flex items-center gap-2 mb-4">
          <h3 className="text-sm font-medium text-slate-700">
            {t("answerContainers")}
          </h3>
        </div>

        {cells.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-slate-300 px-4 py-6 text-center text-[15px] text-slate-600">
            {t("noContainers")}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {cells.map((cellId, index) => {
              const option = options[index];
              return (
                <div
                  key={cellId}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2"
                >
                  <div className="flex items-center gap-3">
                    <div className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ice font-bold text-blue-800">
                      {cellId}
                    </div>
                    <input
                      spellCheck
                      type="text"
                      placeholder={t("enterCorrectAnswer")}
                      value={option?.body || ""}
                      className={`${inputClass} basis-40`}
                      onChange={(e) => setAnswer(index, e.target.value)}
                    />
                    <ImageUploadButton onUpload={(file) => option?.id && actions.uploadImage(option.id, file)} />
                    <button
                      onClick={() => removeCell(cellId, index)}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                    >
                      <PiTrash className="w-5 h-5" />
                    </button>
                  </div>
                  {/* Image preview */}
                  {option?.image_url && (
                    <div className="relative ml-12 mt-1 w-fit">
                      <Image
                        src={option.image_url}
                        alt={option.body || ""}
                        width={100}
                        height={100}
                        className="h-auto w-40 rounded-xl"
                      />
                      <RemoveImageButton onClick={() => option.id && actions.removeImage(option.id)} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export const DragDrop = taskEditor(DragDropForm);
