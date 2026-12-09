import { Suspense } from "react";
import { ChapterPageContent, ChapterPageSkeleton } from "./ChapterPageContent";

export function ChapterPage() {
  return (
    <Suspense fallback={<ChapterPageSkeleton />}>
      <ChapterPageContent />
    </Suspense>
  );
}
