export default function ChapterCardSkeleton() {
  return (
    <div className="flex h-16 animate-pulse items-center gap-4 rounded-2xl border border-slate-200 px-5" aria-hidden="true">
      <div className="size-9 rounded-[10px] bg-slate-200" />
      <div className="h-4 w-1/3 rounded bg-slate-200" />
    </div>
  );
}
