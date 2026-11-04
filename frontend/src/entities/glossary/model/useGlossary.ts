import { useCallback, useEffect, useState } from "react";
import { getBookGlossary } from "../api/glossaryApi";
import type { GlossaryWord } from "./types";

/** Слова из словаря книги. null, пока они не загрузились */
export function useGlossary(bookId: string | null) {
  const [words, setWords] = useState<GlossaryWord[] | null>(null);

  const reload = useCallback(async () => {
    if (!bookId) return;
    return getBookGlossary(bookId).then((result) => setWords(result.success ? result.data : []));
  }, [bookId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { words: bookId ? words : [], reload };
}
