import { Suspense } from "react";
import EditBookPageClient, { EditBookPageSkeleton } from "./EditBookPageClient";

export const dynamic = "force-dynamic";

export default function EditBookPage() {
  return (
    <Suspense fallback={<EditBookPageSkeleton />}>
      <EditBookPageClient />
    </Suspense>
  );
}
