export enum TaskType {
  MULTIPLE_CHOICE = "multiple_choice",
  SINGLE_CHOICE = "single_choice",
  DROPDOWN = "dropdown",
  FILL_BLANK = "fill_blank",
  MATCH_PAIRS = "match_pairs",
  CONCEPT_MAP = "concept_map",
  DRAG_DROP = "drag_drop",
  SORT = "sort",
  ORDER = "order",
  SENTENCE_ORDER = "sentence_order",
  WORD_SEARCH = "word_search",
  CROSSWORD = "crossword",
  OPEN_ANSWER = "open_answer",
}

const TASK_TYPES = new Set<string>(Object.values(TaskType));

/** Задание (у него есть вопросы), а не просто содержимое вроде текста или картинки */
export const isTaskWidget = (type: string) => TASK_TYPES.has(type);
