import type { ReactNode } from "react";

export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-balance text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]">{title}</h1>
        {children && <p className="mt-1.5 text-base text-slate-600">{children}</p>}
      </div>
      {action}
    </div>
  );
}
