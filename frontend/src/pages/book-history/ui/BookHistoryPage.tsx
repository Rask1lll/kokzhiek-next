import { Suspense } from "react";
import { BookHistoryPageContent, BookHistorySkeleton } from "./BookHistoryPageContent";

export function BookHistoryPage() {
  return (
    <Suspense fallback={<BookHistorySkeleton />}>
      <BookHistoryPageContent />
    </Suspense>
  );
}

