"use client";

type QuoteViewProps = {
  value: string;
};

export default function QuoteView({ value }: QuoteViewProps) {
  return (
    <blockquote className="rounded-r-xl border-l-4 border-sun py-1 pl-5 text-xl font-medium leading-snug text-slate-900 text-wrap wrap-anywhere">
      {value}
    </blockquote>
  );
}
