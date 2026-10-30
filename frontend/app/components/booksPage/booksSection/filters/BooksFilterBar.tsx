"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { PiMagnifyingGlass } from "react-icons/pi";
import BooksViewModeToggle, { ViewMode } from "./BooksViewModeToggle";
import { BookStatus } from "@/app/types/book";
import { Subject } from "@/app/types/subject";
import { fetchSubjects } from "@/app/services/subjectsApi";
import { GRADES, subjectName } from "@/app/libs/subject";
import { CompactSelect, controlClass } from "@/app/components/ui/fields";

type StatusFilterId = "all" | BookStatus;
type SortId = "recent-desc" | "recent-asc" | "title-asc" | "title-desc";

export type SortBy = "recent" | "title";
export type SortOrder = "asc" | "desc";

export type BooksFilterState = {
  search: string;
  status: StatusFilterId;
  gradeId: number | null;
  subjectId: number | null;
  sort: SortId;
  sortBy: SortBy;
  sortOrder: SortOrder;
  viewMode: ViewMode;
};

function parseSortOption(sortId: SortId): {
  sortBy: SortBy;
  sortOrder: SortOrder;
} {
  const [sortBy, sortOrder] = sortId.split("-") as [SortBy, SortOrder];
  return { sortBy, sortOrder };
}

type BooksFilterBarProps = {
  onChange?: (state: BooksFilterState) => void;
  hideStatuses?: StatusFilterId[];
};

export default function BooksFilterBar({
  onChange,
  hideStatuses,
}: BooksFilterBarProps) {
  const t = useTranslations("filters");
  const locale = useLocale();
  const tStatus = useTranslations("status");
  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState<StatusFilterId>("all");
  const [gradeId, setGradeId] = useState<number | null>(null);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sortOption, setSortOption] = useState<SortId>("recent-desc");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  useEffect(() => {
    fetchSubjects().then((res) => {
      if (res?.data) {
        setSubjects(res.data);
      }
    });
  }, []);

  const STATUS_FILTERS = (
    [
      { id: "all", label: t("allBooks") },
      { id: "draft", label: tStatus("draft") },
      { id: "pending", label: tStatus("pending") },
      { id: "published", label: tStatus("published") },
    ] as const
  ).filter((f) => !hideStatuses?.includes(f.id));

  const SORT_OPTIONS = [
    { id: "recent-desc", label: t("newestFirst") },
    { id: "recent-asc", label: t("oldestFirst") },
    { id: "title-asc", label: t("titleAZ") },
    { id: "title-desc", label: t("titleZA") },
  ] as const;

  const emitChange = (next: Partial<BooksFilterState>) => {
    if (!onChange) return;

    const currentSort = next.sort ?? sortOption;
    const { sortBy, sortOrder } = parseSortOption(currentSort);
    const currentViewMode = next.viewMode ?? viewMode;
    const currentSearch = next.search ?? search;
    const currentStatus = next.status ?? activeStatus;
    const currentGradeId = next.gradeId !== undefined ? next.gradeId : gradeId;
    const currentSubjectId =
      next.subjectId !== undefined ? next.subjectId : subjectId;

    const fullState: BooksFilterState = {
      search: currentSearch,
      status: currentStatus,
      gradeId: currentGradeId,
      subjectId: currentSubjectId,
      sort: currentSort,
      sortBy,
      sortOrder,
      viewMode: currentViewMode,
    };

    onChange(fullState);
  };

  // Ищем сами, как только человек перестал печатать
  const emit = useRef(emitChange);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    emit.current = emitChange;
  });
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => emit.current({ search: value }), value ? 350 : 0);
  };

  const handleSearch = () => {
    clearTimeout(searchTimer.current);
    emitChange({ search });
  };

  const handleStatusChange = (id: string) => {
    const typedId = id as StatusFilterId;
    setActiveStatus(typedId);
    emitChange({ status: typedId });
  };

  const handleGradeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value ? Number(e.target.value) : null;
    setGradeId(value);
    emitChange({ gradeId: value });
  };

  const handleSubjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value ? Number(e.target.value) : null;
    setSubjectId(value);
    emitChange({ subjectId: value });
  };

  const handleSortChange = (id: string) => {
    const typedId = id as SortId;
    setSortOption(typedId);
    emitChange({ sort: typedId });
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    emitChange({ viewMode: mode });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 lg:flex-row">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          className="relative flex-1"
        >
          <PiMagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            aria-label={t("searchBooks")}
            placeholder={t("searchBooks")}
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className={controlClass(false, "!h-10 pl-11")}
          />
        </form>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <CompactSelect aria-label={t("grade")} value={gradeId ?? ""} onChange={handleGradeChange}>
            <option value="">{t("allGrades")}</option>
            {GRADES.map((n) => (
              <option key={n} value={n}>
                {t("gradeN", { n })}
              </option>
            ))}
          </CompactSelect>
          <CompactSelect className="sm:max-w-52" aria-label={t("subject")} value={subjectId ?? ""} onChange={handleSubjectChange}>
            <option value="">{t("allSubjects")}</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subjectName(subject, locale)}
              </option>
            ))}
          </CompactSelect>
          <CompactSelect aria-label={t("sort")} value={sortOption} onChange={(e) => handleSortChange(e.target.value)}>
            {SORT_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </CompactSelect>
          <BooksViewModeToggle mode={viewMode} onChange={handleViewModeChange} />
        </div>
      </div>

      {STATUS_FILTERS.length > 2 && (
        <div role="group" aria-label={t("status")} className="-mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              aria-pressed={activeStatus === filter.id}
              onClick={() => handleStatusChange(filter.id)}
              className={`h-9 shrink-0 rounded-[10px] px-3.5 text-sm font-medium transition-colors ${
                activeStatus === filter.id ? "bg-ice text-blue-800" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
