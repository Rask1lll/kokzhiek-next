import { Suspense } from "react";
import { EditBookPageContent, EditBookPageSkeleton } from "./EditBookPageContent";

export function EditBookPage() {
  return (
    <Suspense fallback={<EditBookPageSkeleton />}>
      <EditBookPageContent />
    </Suspense>
  );
}
