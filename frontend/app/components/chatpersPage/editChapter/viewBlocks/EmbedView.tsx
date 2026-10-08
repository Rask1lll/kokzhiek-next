"use client";

type EmbedViewProps = {
  value: string;
};

export default function EmbedView({ value }: EmbedViewProps) {
  if (!value) {
    return null;
  }

  return (
    <div
      className="w-full overflow-hidden rounded-2xl [&_iframe]:max-w-full"
      dangerouslySetInnerHTML={{ __html: value }}
    />
  );
}
