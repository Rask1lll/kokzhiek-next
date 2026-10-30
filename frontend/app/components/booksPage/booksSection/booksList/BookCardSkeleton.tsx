import { ViewMode } from "../filters/BooksViewModeToggle";

export default function BookCardSkeleton({ viewMode = "grid" }: { viewMode?: ViewMode }) {
  if (viewMode === "list") {
    return (
      <div className="flex animate-pulse items-center gap-5 py-4" aria-hidden="true">
        <div className="aspect-[3/4] w-14 rounded-lg bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/3 rounded bg-slate-200" />
          <div className="h-3.5 w-1/5 rounded bg-slate-200" />
        </div>
      </div>
    );
  }
  return (
    <article aria-hidden="true">
      <div className="animate-pulse px-[12%] sm:px-8">
        <div className="aspect-[3/4] rounded-md bg-slate-200" />
      </div>
      <div className="shelf" />
      <div className="animate-pulse px-2 sm:px-5">
        <div className="mt-4 h-4 w-3/4 rounded bg-slate-200" />
        <div className="mt-2 h-3.5 w-1/2 rounded bg-slate-200" />
      </div>
    </article>
  );
}
