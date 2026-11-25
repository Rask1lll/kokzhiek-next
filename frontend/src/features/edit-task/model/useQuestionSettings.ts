import { invalidateQuestions } from "@/entities/question";
import { useTaskQuestion } from "./useTaskQuestion";

/** Вопрос в окне настроек: после каждого сохранения перечитывает его и под окном */
export function useQuestionSettings(widgetId: number) {
  const refresh = () => invalidateQuestions(widgetId);
  const { question, loading, edit, save, saveLater, ...images } = useTaskQuestion(widgetId, refresh);

  const setImage = async (field: "image_url" | "sign_url", file: File | null) => {
    if (!question) return;
    const isSign = field === "sign_url";
    let url: string | null = null;
    if (file) {
      url = await (isSign ? images.uploadSign : images.uploadQuestionImage)(question.id, file);
      if (!url) return;
    } else if (!(await (isSign ? images.removeSign : images.removeQuestionImage)(question.id))) return;
    edit(() => ({ [field]: url }));
    refresh();
  };

  return { question, loading, save, saveLater, setImage };
}
