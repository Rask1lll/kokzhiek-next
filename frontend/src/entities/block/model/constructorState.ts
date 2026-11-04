import type { Book } from "@/entities/book/@x/block";
import type { Chapter } from "@/entities/chapter/@x/block";
import type { Block } from "./types";

export type ConstructorState = {
  book: Book;
  current_chapter: Chapter;
  prev_chapter: Chapter | null;
  next_chapter: Chapter | null;
  blocks: Block[];
  available_widget_types: string[];
};
