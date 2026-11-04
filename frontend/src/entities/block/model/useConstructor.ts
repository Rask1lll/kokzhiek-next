"use client";

import { useEffect, useState } from "react";
import { getChapterState } from "../api/constructorApi";
import { useBlocksStore } from "./blocksStore";

type UseConstructorOptions = {
  bookId: string | null;
  chapterId: string | null;
};

/** Загружает главу в хранилище блоков и чистит его при уходе со страницы */
export function useConstructor({ bookId, chapterId }: UseConstructorOptions) {
  const { blocks, setBlocks, setChapterId, setAdjacentChapters, clearBlocks } = useBlocksStore();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!bookId || !chapterId) return;

    const load = async () => {
      setIsLoading(true);
      const result = await getChapterState(bookId, chapterId);
      if (result.success) {
        const { current_chapter, prev_chapter, next_chapter, blocks } = result.data;
        setChapterId(current_chapter.id);
        setBlocks(blocks);
        setAdjacentChapters(prev_chapter ?? null, next_chapter ?? null);
      }
      setIsLoading(false);
    };

    load();
  }, [bookId, chapterId, setBlocks, setChapterId, setAdjacentChapters]);

  useEffect(() => clearBlocks, [clearBlocks]);

  return { blocks, isLoading };
}
