/** Делит текст с метками {{id}} на куски. У метки есть key, у обычного текста его нет. braces - сколько скобок у метки */
export function splitTemplate(text: string, braces: 2 | 3 = 2): { text: string; key?: string }[] {
  const mark = `\\{{${braces}}([^}]+)\\}{${braces}}`;
  return text
    .split(new RegExp(`(${mark.replace("([^}]+)", "[^}]+")})`))
    .map((part) => ({ text: part, key: part.match(new RegExp(`^${mark}$`))?.[1] }));
}
