import type { QuestionOption } from "@/entities/question";
import { byOrder, moveItem, newOption, patchOption, renumber } from "../lib/options";
import type { TaskQuestion } from "./useTaskQuestion";

/** Действия со списком вариантов ответа */
export function useTaskOptions({ question, edit, save, saveLater, uploadImage, removeImage }: TaskQuestion) {
  const options = byOrder(question.options ?? []);

  const setImage = (id: number, image_url: string | null) =>
    edit((current) => ({ options: patchOption(current.options ?? [], id, { image_url }) }));

  return {
    options,
    add: (fields: Partial<QuestionOption> = {}) =>
      save({ options: [...options, newOption({ order: options.length, ...fields })] }),
    remove: (id: number | undefined) => save({ options: renumber(options.filter((o) => o.id !== id)) }),
    move: (id: number | undefined, step: -1 | 1) =>
      save({ options: renumber(moveItem(options, options.findIndex((o) => o.id === id), step)) }),
    setBody: (id: number | undefined, body: string) => saveLater({ options: patchOption(options, id, { body }) }),
    uploadImage: async (id: number, file: File) => {
      // Сначала недосохранённый текст, иначе он уйдёт следом со старой картинкой
      await save({});
      const url = await uploadImage(id, file);
      if (url) setImage(id, url);
    },
    removeImage: async (id: number) => {
      await save({});
      if (await removeImage(id)) setImage(id, null);
    },
  };
}
