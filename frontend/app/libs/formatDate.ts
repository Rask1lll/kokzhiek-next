const KK_MONTHS = ["қаң.", "ақп.", "нау.", "сәу.", "мам.", "мау.", "шіл.", "там.", "қыр.", "қаз.", "қар.", "жел."];

/** Дата на языке интерфейса. Казахские месяцы свои: часть браузеров их не знает и пишет «2026 M12 28» */
export const formatDate = (value: string | Date, locale: string, withTime = false) => {
  const date = new Date(value);
  if (locale === "kk") {
    const day = `${date.getFullYear()} ж. ${date.getDate()} ${KK_MONTHS[date.getMonth()]}`;
    return withTime ? `${day}, ${date.toTimeString().slice(0, 5)}` : day;
  }
  return date.toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime && { hour: "2-digit", minute: "2-digit" }),
  });
};
