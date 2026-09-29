export default function ChapterContentSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[860px] animate-pulse" aria-hidden="true">
      <div className="flex items-center gap-5">
        <div className="size-14 rounded-[14px] bg-slate-200 sm:size-18" />
        <div className="flex-1 space-y-3">
          <div className="h-3.5 w-28 rounded bg-slate-200" />
          <div className="h-8 w-2/3 rounded bg-slate-200" />
        </div>
      </div>
      <div className="mt-10 space-y-3">
        {["w-full", "w-11/12", "w-full", "w-3/5"].map((w, i) => (
          <div key={i} className={`h-4 rounded bg-slate-200 ${w}`} />
        ))}
      </div>
      <div className="mt-8 h-56 rounded-2xl bg-slate-200" />
    </div>
  );
}
