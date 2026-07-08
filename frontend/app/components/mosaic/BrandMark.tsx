/** Знак «Көкжиек»: солнце встаёт из раскрытой книги. Упрощённая версия большой плитки мозаики. */
export default function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#1447E6" />
      <circle cx="20" cy="18" r="8.5" fill="#FFC531" />
      <path d="M5 18.5c6-2.6 11.500-1.500 15 3.500v11.500c-3.500-4-9-5-15-3z" fill="#fff" />
      <path d="M35 18.5c-6-2.600-11.500-1.500-15 3.500v11.500c3.500-4 9-5 15-3z" fill="#CFE2FF" />
    </svg>
  );
}
