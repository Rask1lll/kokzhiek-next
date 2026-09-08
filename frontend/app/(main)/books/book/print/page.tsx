import { Suspense } from "react";
import Loading from "@/app/components/Loading/Loading";
import BookPrintClient from "./BookPrintClient";

export const dynamic = "force-dynamic";

export default function BookPrintPage() {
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
      <BookPrintClient />
    </Suspense>
  );
}
