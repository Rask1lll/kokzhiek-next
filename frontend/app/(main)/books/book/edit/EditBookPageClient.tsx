"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useBooks } from "@/app/hooks/useBooks";
import { UpdateBookPayload } from "@/app/types/UpdateBookPayload";
import { Subject } from "@/app/types/subject";
import { fetchSubjects } from "@/app/services/subjectsApi";
import Link from "next/link";
import { PiArrowLeft, PiImage, PiTrash } from "react-icons/pi";
import Book3D from "@/app/components/mosaic/Book3D";
import { PageHeader } from "@/app/components/ui/bits";
import { SoftBackdrop } from "@/app/components/mosaic/SoftScene";
import { buttonClass } from "@/app/components/ui/button";
import { FormAlert, SelectField, TextareaField, TextField } from "@/app/components/ui/fields";
import { GRADES, subjectName } from "@/app/libs/subject";

const LANGUAGE_OPTIONS = [
  { code: "kk", label: "Қазақ тілі" },
  { code: "ru", label: "Русский" },
  { code: "en", label: "English" },
];

const DESK = "min-h-[calc(100dvh-64px)] max-sm:bg-white";
const PAGE = "mx-auto max-w-[1160px] px-5 py-6 sm:px-10 sm:pb-12";
const SHEET = "book-page bg-white sm:px-8 sm:pt-8 lg:px-12 lg:pt-12";

export function EditBookPageSkeleton() {
  return (
    <main className={DESK} aria-hidden="true">
      <SoftBackdrop />
      <div className={PAGE}>
        <div className="mb-5 h-9" />
        <div className={`${SHEET} sm:pb-8`}>
          <div className="h-9 w-72 animate-pulse rounded bg-slate-200" />
          <div className="mt-8 grid animate-pulse gap-8 md:grid-cols-[220px_1fr] md:gap-12">
            <div className="aspect-[3/4] w-32 rounded-2xl bg-slate-200 md:w-full" />
            <div className="space-y-6">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-[10px] bg-slate-200" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function EditBookPageClient() {
  const t = useTranslations("editBook");
  const locale = useLocale();
  const searchParams = useSearchParams();
  const router = useRouter();
  const bookId = searchParams.get("book");
  const { getBook, editBook, uploadCover, deleteCover } = useBooks();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const DIFFICULTY_OPTIONS = [
    { value: "A1", label: t("difficultyA1") },
    { value: "A2", label: t("difficultyA2") },
    { value: "B1", label: t("difficultyB1") },
    { value: "B2", label: t("difficultyB2") },
    { value: "C1", label: t("difficultyC1") },
    { value: "C2", label: t("difficultyC2") },
  ];

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("kk");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [gradeId, setGradeId] = useState<number>(1);
  const [isbn, setIsbn] = useState("");
  const [year, setYear] = useState<number | undefined>();
  const [edition, setEdition] = useState("");
  const [difficulty, setDifficulty] = useState("A1");
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);

  useEffect(() => {
    async function loadSubjects() {
      setSubjectsLoading(true);
      const response = await fetchSubjects();
      if (response?.data) {
        setSubjects(response.data);
      }
      setSubjectsLoading(false);
    }
    loadSubjects();
  }, []);

  useEffect(() => {
    if (!bookId) return;

    async function loadBook() {
      setIsLoading(true);
      const book = await getBook(Number(bookId));
      if (book) {
        setTitle(book.title || "");
        setAuthor(book.settings?.author || "");
        setDescription(book.description || "");
        setLanguage(book.language || "kk");
        setSubjectId(book.subject?.id ?? null);
        setGradeId(book.grade?.id ?? 1);
        setIsbn(book.publication?.isbn || "");
        setYear(book.publication?.year ?? undefined);
        setEdition(book.publication?.edition || "");
        setDifficulty(book.settings?.difficulty || "A1");
        setCoverImageUrl(book.cover_image_url || null);
      }
      setIsLoading(false);
    }
    loadBook();
  }, []);
  // }, [bookId, getBook]); // хз иишка поставил его так я убрал

  const handleSave = async () => {
    if (!bookId) return;

    setErrors({});
    setGeneralError(null);
    setIsSaving(true);

    const payload: UpdateBookPayload = {
      title: title.trim(),
      description: description.trim() || undefined,
      language,
      subject_id: subjectId ?? undefined,
      grade_id: gradeId,
      isbn: isbn.trim() || undefined,
      year: year || undefined,
      edition: edition.trim() || undefined,
      settings: {
        author: author.trim() || undefined,
        difficulty,
      },
    };

    const result = await editBook(Number(bookId), payload);
    setIsSaving(false);

    if (result.success) {
      router.push(`/books/book?book=${bookId}`);
    } else {
      setErrors(result.errors);
      setGeneralError(result.message);
    }
  };

  const getFieldError = (field: string) => errors[field]?.[0];

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !bookId) return;

    setIsUploadingCover(true);
    const result = await uploadCover(Number(bookId), file);
    setIsUploadingCover(false);

    if (result.success) {
      setCoverImageUrl(result.data.cover_image_url || null);
    } else {
      setGeneralError(result.message);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCoverDelete = async () => {
    if (!bookId) return;

    setIsUploadingCover(true);
    const result = await deleteCover(Number(bookId));
    setIsUploadingCover(false);

    if (result.success) {
      setCoverImageUrl(null);
    } else {
      setGeneralError(result.message);
    }
  };

  if (isLoading) return <EditBookPageSkeleton />;

  const subject = subjects.find((s) => s.id === subjectId);
  const bookHref = `/books/book?book=${bookId}`;

  return (
    <main className={DESK}>
      <SoftBackdrop />
      <div className={PAGE}>
        <Link href={bookHref} className={buttonClass("ghost", "sm", "-ml-3.5 mb-5")}>
          <PiArrowLeft className="size-4.5" />
          {t("backToBook")}
        </Link>
        <div className={SHEET}>
          <PageHeader title={t("title")} />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
            className="mt-8 grid gap-8 md:grid-cols-[220px_1fr] md:gap-12"
          >
            <div className="flex items-start gap-5 md:block">
              <div className="w-32 shrink-0 md:w-full">
                <Book3D
                  live
                  title={title}
                  coverUrl={coverImageUrl}
                  subject={subject?.alias}
                  className={`transition-opacity ${isUploadingCover ? "opacity-50" : ""}`}
                />
              </div>
              <div className="space-y-2 md:mt-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingCover}
                  className={buttonClass("secondary", "sm", "md:w-full")}
                >
                  <PiImage className="size-4.5" />
                  {isUploadingCover ? t("uploadingCover") : coverImageUrl ? t("changeCover") : t("uploadCover")}
                </button>
                {coverImageUrl && (
                  <button
                    type="button"
                    onClick={handleCoverDelete}
                    disabled={isUploadingCover}
                    className={buttonClass("dangerGhost", "sm", "md:w-full")}
                  >
                    <PiTrash className="size-4.5" />
                    {t("deleteCover")}
                  </button>
                )}
                <p className="text-[13px] leading-snug text-slate-500">{t("coverHint")}</p>
              </div>
            </div>

            <div className="space-y-5">
              <TextField
                label={t("bookTitle")}
                spellCheck
                placeholder={t("bookTitlePlaceholder")}
                value={title}
                error={getFieldError("title")}
                onChange={(e) => setTitle(e.target.value)}
              />
              <TextField
                label={t("author")}
                spellCheck
                placeholder={t("authorPlaceholder")}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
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
                    <>
                      {subjectId === null && <option value="" disabled />}
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {subjectName(s, locale)}
                        </option>
                      ))}
                    </>
                  )}
                </SelectField>
                <SelectField label={t("grade")} value={gradeId} onChange={(e) => setGradeId(Number(e.target.value))}>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </SelectField>
              </div>
              <TextareaField
                label={t("description")}
                rows={4}
                spellCheck
                placeholder={t("descriptionPlaceholder")}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField label={t("language")} value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </SelectField>
                <SelectField label={t("lang_level")} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <TextField
                  label={t("isbn")}
                  placeholder={t("isbnPlaceholder")}
                  value={isbn}
                  error={getFieldError("isbn")}
                  onChange={(e) => setIsbn(e.target.value)}
                />
                <TextField
                  label={t("year")}
                  type="number"
                  placeholder={t("yearPlaceholder")}
                  value={year || ""}
                  error={getFieldError("year")}
                  onChange={(e) => setYear(e.target.value ? Number(e.target.value) : undefined)}
                />
                <TextField
                  label={t("edition")}
                  spellCheck
                  placeholder={t("editionPlaceholder")}
                  value={edition}
                  onChange={(e) => setEdition(e.target.value)}
                />
              </div>

              <FormAlert>{generalError}</FormAlert>

              <div className="sticky bottom-0 -mx-5 flex justify-end gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:mx-0 sm:px-0">
                <Link href={bookHref} className={buttonClass("secondary")}>
                  {t("cancel")}
                </Link>
                <button type="submit" disabled={isSaving || !title.trim()} className={buttonClass()}>
                  {isSaving ? t("saving") : t("save")}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
