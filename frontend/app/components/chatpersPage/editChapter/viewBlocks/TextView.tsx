"use client";

type TextViewProps = {
  value: string;
};

export default function TextView({ value }: TextViewProps) {
  return (
    <div
      className="max-w-none text-[17px] leading-[1.7] text-slate-900 text-wrap wrap-anywhere [&_a]:text-blue-700 [&_a]:underline [&_ol]:ml-6 [&_ol]:list-decimal [&_p+p]:mt-3 [&_ul]:ml-6 [&_ul]:list-disc [&_li]:marker:text-blue-700"
      dangerouslySetInnerHTML={{ __html: value || "" }}
    />
  );
}
