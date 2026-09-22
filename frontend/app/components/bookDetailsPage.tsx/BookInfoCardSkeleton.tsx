export default function BookInfoCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mb-5 h-9" />
      <div className="book-page bg-white sm:p-8 lg:p-12">
        <div className="grid animate-pulse gap-x-12 gap-y-8 md:grid-cols-[220px_1fr]">
          <div className="aspect-[3/4] w-36 rounded-md bg-slate-200 md:w-full" />
          <div className="space-y-4">
            <div className="h-9 w-3/4 rounded bg-slate-200" />
            <div className="h-4 w-1/3 rounded bg-slate-200" />
            <div className="h-4 w-full max-w-xl rounded bg-slate-200" />
            <div className="h-4 w-4/5 max-w-lg rounded bg-slate-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
