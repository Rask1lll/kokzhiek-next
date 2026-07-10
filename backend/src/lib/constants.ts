export const ROLES = [
  { id: 1, alias: "admin", ru: "Администратор", kz: "Әкімші", en: "Administrator" },
  { id: 2, alias: "author", ru: "Автор", kz: "Автор", en: "Author" },
  { id: 3, alias: "moderator", ru: "Модератор", kz: "Модератор", en: "Moderator" },
  { id: 4, alias: "school_admin", ru: "Администратор школы", kz: "Мектеп әкімшісі", en: "School administrator" },
  { id: 5, alias: "teacher", ru: "Учитель", kz: "Мұғалім", en: "Teacher" },
  { id: 6, alias: "student", ru: "Ученик", kz: "Оқушы", en: "Student" },
] as const;

export type RoleAlias = (typeof ROLES)[number]["alias"];

export const GRADE_IDS = Array.from({ length: 12 }, (_, i) => i + 1);

export const BOOK_STATUSES = ["draft", "pending", "published", "archived"] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export const TASK_TYPES = [
  "multiple_choice",
  "single_choice",
  "dropdown",
  "fill_blank",
  "match_pairs",
  "concept_map",
  "drag_drop",
  "sort",
  "order",
  "sentence_order",
  "word_search",
  "crossword",
  "open_answer",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const isTaskType = (type: string): type is TaskType => (TASK_TYPES as readonly string[]).includes(type);

export const WIDGET_TYPES = [
  "heading",
  "subheading",
  "text",
  "glossary_text",
  "glossary",
  "quote",
  "list",
  "image",
  "video",
  "audio",
  "formula",
  "divider",
  "embed",
  "banner",
  "widget_table",
  "widget_carousel",
  ...TASK_TYPES,
] as const;

export const DEFAULT_SETTINGS = {
  site_name: "Көкжиек",
  site_description: "Образовательная платформа",
  registration_enabled: true,
  require_registration_key: false,
  default_user_role: "student" as RoleAlias,
  max_books_per_user: 10,
  max_chapters_per_book: 50,
};
export type Settings = typeof DEFAULT_SETTINGS;
