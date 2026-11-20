import { isDeepStrictEqual } from "node:util";

/**
 * Редакторы заданий шлют в data только своё (например { cells }), поэтому новое
 * накладывается на старое: иначе пропали бы подсказка и цвет фона.
 * Исключение - удаление подсказки: окно подсказки шлёт все прежние поля без hint.
 * У кроссворда такой запрос неотличим от обычного сохранения, там подсказку не трогаем.
 */
export function mergeQuestionData(
  type: string,
  current: Record<string, unknown>,
  incoming: Record<string, unknown>,
  onlyData: boolean,
) {
  const { hint, ...withoutHint } = current;
  if (onlyData && type !== "crossword" && hint !== undefined && isDeepStrictEqual(withoutHint, incoming)) {
    return incoming;
  }
  return { ...current, ...incoming };
}
