import { useRef, useState } from "react";
import { type Question, useQuestions } from "@/entities/question";
import { useDebouncedSave } from "@/shared/lib/react";

/** В data каждый редактор шлёт только свои поля, остальные сервер сохранит */
export type QuestionChanges = Partial<Pick<Question, "body" | "data" | "options" | "points" | "image_url" | "sign_url">>;

const merge = <T extends QuestionChanges>(base: T, changes: QuestionChanges): T => ({
  ...base,
  ...changes,
  ...(changes.data && { data: { ...base.data, ...changes.data } }),
});

/** Вопрос задания в редакторе: правки видны сразу, на сервер уходят по save или saveLater */
export function useTaskQuestion(widgetId: number, onSaved?: () => void) {
  const questions = useQuestions(widgetId);
  const { schedule, cancel } = useDebouncedSave();
  const [draft, setDraft] = useState<Question | null>(null);
  const unsaved = useRef<QuestionChanges>({});
  const lastRequest = useRef(0);

  // У задания один вопрос. Пока правят его же, показываем черновик, а не ответ сервера
  const loaded = questions.questions[0] ?? null;
  const pick = (current: Question | null) => (current && current.id === loaded?.id ? current : loaded);
  const question = pick(draft);

  const send = async () => {
    const changes = unsaved.current;
    if (!question || Object.keys(changes).length === 0) return;
    unsaved.current = {};
    const request = ++lastRequest.current;
    const saved = await questions.update(question.id, changes);
    // Ответ нужен ради id новых вариантов. Если за это время напечатали ещё, он уже устарел
    const isFresh = request === lastRequest.current && Object.keys(unsaved.current).length === 0;
    if (saved && isFresh) setDraft(saved);
    if (saved) onSaved?.();
  };

  /** Меняет только то, что на экране */
  const edit = (getChanges: (question: Question) => QuestionChanges) =>
    setDraft((prev) => {
      const current = pick(prev);
      return current && merge(current, getChanges(current));
    });

  /** Сохраняет сразу вместе со всем, что ещё ждало своей очереди */
  const save = (changes: QuestionChanges) => {
    // Новый вариант появится на экране, когда сервер даст ему id: без id его нельзя править
    if (!changes.options?.some((option) => !option.id)) edit(() => changes);
    unsaved.current = merge(unsaved.current, changes);
    cancel("save");
    return send();
  };

  /** Сохраняет после паузы в наборе */
  const saveLater = (changes: QuestionChanges) => {
    edit(() => changes);
    unsaved.current = merge(unsaved.current, changes);
    schedule("save", send);
  };

  const { loading, uploadImage, removeImage, uploadQuestionImage, removeQuestionImage, uploadSign, removeSign } = questions;
  return {
    question,
    loading,
    edit,
    save,
    saveLater,
    uploadImage,
    removeImage,
    uploadQuestionImage,
    removeQuestionImage,
    uploadSign,
    removeSign,
  };
}

/** То же самое, когда вопрос уже загружен */
export type TaskQuestion = ReturnType<typeof useTaskQuestion> & { question: Question };
