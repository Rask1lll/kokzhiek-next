import type { QuestionOption } from "../model/types";

export type Pair = { id: string; left: QuestionOption; right: QuestionOption };

/** Пары соединены через match_id и идут в порядке левых половин. Половина без второй в список не попадает */
export const toPairs = (options: QuestionOption[]): Pair[] =>
  [...options]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .flatMap((left) => {
      if (left.group !== "left" || !left.match_id) return [];
      const right = options.find((o) => o.group === "right" && o.match_id === left.match_id);
      return right ? [{ id: left.match_id, left, right }] : [];
    });
