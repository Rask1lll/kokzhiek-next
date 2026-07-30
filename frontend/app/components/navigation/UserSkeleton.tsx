export default function UserSkeleton() {
  return (
    <div className="flex animate-pulse items-center gap-2.5" aria-hidden="true">
      <div className="size-9 rounded-[10px] bg-slate-200" />
      <div className="hidden space-y-1.5 md:block">
        <div className="h-3.5 w-28 rounded bg-slate-200" />
        <div className="h-3 w-16 rounded bg-slate-200" />
      </div>
    </div>
  );
}
