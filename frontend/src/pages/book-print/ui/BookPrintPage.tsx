import { Suspense } from "react";
import { Loading } from "@/shared/ui/loading";
import { BookPrintPageContent } from "./BookPrintPageContent";

export function BookPrintPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <span className="size-10 text-blue-700">
            <Loading />
          </span>
        </div>
      }
    >
      <BookPrintPageContent />
    </Suspense>
  );
}
