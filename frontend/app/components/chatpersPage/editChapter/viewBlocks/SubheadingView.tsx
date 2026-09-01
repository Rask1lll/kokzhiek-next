"use client";

type SubheadingViewProps = {
  value: string;
};

export default function SubheadingView({ value }: SubheadingViewProps) {
  return (
    <h3 className="text-xl font-semibold leading-snug text-slate-800 text-wrap wrap-anywhere">
      {value}
    </h3>
  );
}
