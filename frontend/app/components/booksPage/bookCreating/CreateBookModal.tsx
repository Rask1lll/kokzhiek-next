"use client";

import { useId, useState, useEffect, useRef, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { PiCaretDown, PiImage } from "react-icons/pi";
import Book3D from "@/app/components/mosaic/Book3D";
import { buttonClass } from "@/app/components/ui/button";
import { DialogCard } from "@/app/components/ui/Dialog";
import { FormAlert, SelectField, TextareaField, TextField } from "@/app/components/ui/fields";
import { GRADES, subjectName } from "@/app/libs/subject";
import { useModalWindowStore } from "@/app/store/modalWindowStore";
import { CreateBookPayload } from "@/app/types/CreateBookPayload";
import { useBooks } from "@/app/hooks/useBooks";
import { Subject } from "@/app/types/subject";
import { fetchSubjects } from "@/app/services/subjectsApi";

const LANGUAGE_CODE_MAP: Record<string, "kk" | "ru" | "en"> = {
  "Қазақ тілі": "kk",
  Русский: "ru",
  English: "en",
};

export default function CreateBookModal() {
  const t = useTranslations("createBookModal");
  const locale = useLocale();
  const router = useRouter();
  const formId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [grade, setGrade] = useState("1");
  const [language, setLanguage] = useState("Қазақ тілі");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState("A1");
  const [isbn, setIsbn] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const { createBook } = useBooks();
  const { removeContent } = useModalWindowStore();

  const DIFFICULTY_OPTIONS = [
    { value: "A1", label: t("difficultyA1") },
    { value: "A2", label: t("difficultyA2") },
    { value: "B1", label: t("difficultyB1") },
    { value: "B2", label: t("difficultyB2") },
    { value: "C1", label: t("difficultyC1") },
    { value: "C2", label: t("difficultyC2") },
  ];

  useEffect(() => {
    async function loadSubjects() {
      setSubjectsLoading(true);

      const response = await fetchSubjects();
      if (response?.data) {
        setSubjects(response.data);
        if (response.data.length > 0) {
          setSubjectId(response.data[0].id);
        }
      }

      setSubjectsLoading(false);
    }
    loadSubjects();
  }, []);

  const handleCoverChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setCoverFile(file);

    if (coverPreview) {
      URL.revokeObjectURL(coverPreview);
    }

    if (file) {
      setCoverPreview(URL.createObjectURL(file));
    } else {
      setCoverPreview(null);
    }
  };

  const removeCover = () => {
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    if (fileRef.current) fileRef.current.value = "";
    setCoverFile(null);
    setCoverPreview(null);
  };

  async function handleCreateBook() {
    const languageCode = LANGUAGE_CODE_MAP[language] ?? "kk";

    const gradeId = grade ? Number(grade) : undefined;

    const payload: CreateBookPayload = {
      title: title.trim(),
      description: description.trim() || undefined,
      language: languageCode || undefined,
      grade_id: gradeId || undefined,
      subject_id: subjectId ?? undefined,
      isbn: isbn.trim() || undefined,
      cover: coverFile || undefined,
      settings: {
        author: author.trim() || undefined,
        difficulty,
      },
    };

    setError("");
    setIsCreating(true);
    const created = await createBook(payload);
    setIsCreating(false);
    if (!created?.success) {
      // Сервер говорит точнее, например что кончился лимит книг
      setError(created?.messages?.[0] || t("createError"));
      return;
    }
    // Сразу в новую книгу: следующий шаг там, это первая глава
    removeContent();
    router.push(`/books/book?book=${created.data.id}`);
  }

  const subject = subjects.find((s) => s.id === subjectId);

  return (
    <DialogCard
      wide
      title={t("title")}
      subtitle={t("subtitle")}
      footer={
        <button
          type="submit"
          form={formId}
          disabled={isCreating || !title.trim()}
          className={buttonClass("primary", "lg", "w-full sm:w-auto")}
        >
          {isCreating ? t("creating") : t("createButton")}
        </button>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && !isCreating) handleCreateBook();
        }}
        className="grid gap-x-8 gap-y-6 sm:grid-cols-[200px_1fr]"
      >
        {/* Обложка собирается на глазах из предмета и класса */}
        <div className="flex items-start gap-5 sm:block">
          <div className="w-28 shrink-0 sm:w-full">
            <Book3D live title={title} coverUrl={coverPreview} subject={subject?.alias} />
          </div>
          <div className="sm:mt-4">
            <label
              className={buttonClass(
                "secondary",
                "sm",
                "cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-blue-700/40 sm:w-full",
              )}
            >
              <PiImage className="size-4.5" />
              {t("selectFile")}
              <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={handleCoverChange} />
            </label>
            {coverPreview ? (
              <button
                type="button"
                onClick={removeCover}
                className={buttonClass("dangerGhost", "sm", "mt-2 sm:w-full")}
              >
                {t("removeCover")}
              </button>
            ) : (
              <p className="mt-2.5 text-[13px] leading-snug text-slate-500">
                {t("autoCover")}. {t("coverHint")}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <TextField
            autoFocus
            label={t("bookTitle")}
            spellCheck
            placeholder={t("bookTitlePlaceholder")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="grid gap-5 sm:grid-cols-[1fr_140px]">
            <SelectField
              label={t("subject")}
              value={subjectId ?? ""}
              onChange={(e) => setSubjectId(Number(e.target.value))}
              disabled={subjectsLoading}
            >
              {subjectsLoading ? (
                <option value="">{t("loadingSubjects")}</option>
              ) : subjects.length === 0 ? (
                <option value="">{t("noSubjects")}</option>
              ) : (
                subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {subjectName(s, locale)}
                  </option>
                ))
              )}
            </SelectField>
            <SelectField label={t("grade")} value={grade} onChange={(e) => setGrade(e.target.value)}>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </SelectField>
          </div>
          <SelectField label={t("language")} value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="Қазақ тілі">Қазақ тілі</option>
            <option value="Русский">Русский</option>
            <option value="English">English</option>
          </SelectField>
          <details className="group/more border-t border-slate-200 pt-4">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-[15px] font-semibold text-blue-700 [&::-webkit-details-marker]:hidden">
              <PiCaretDown className="size-4 transition-transform group-open/more:rotate-180" />
              {t("more")}
            </summary>
            <div className="mt-5 space-y-5">
              <TextField
                label={t("author")}
                spellCheck
                placeholder={t("authorPlaceholder")}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              />
              <TextareaField
                label={t("description")}
                rows={3}
                spellCheck
                placeholder={t("descriptionPlaceholder")}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField label={t("lang_level")} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectField>
                <TextField
                  label={t("isbn")}
                  placeholder={t("isbnPlaceholder")}
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                />
              </div>
            </div>
          </details>
          <FormAlert>{error}</FormAlert>
        </div>
      </form>
    </DialogCard>
  );
}
