import { Suspense } from "react";
import { BookPageContent, BookPageSkeleton } from "./BookPageContent";

export function BookPage() {
  return (
    <Suspense fallback={<BookPageSkeleton />}>
      <BookPageContent />
    </Suspense>
  );
}
