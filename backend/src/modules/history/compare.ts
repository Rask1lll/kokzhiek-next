import { isDeepStrictEqual } from "node:util";
import type { Snapshot } from "../changes/index.js";

const PARTS = ["sections", "chapters", "blocks", "widgets", "questions", "options", "glossary"] as const;

type Difference = {
  entity: string;
  id: number | null;
  change: "added" | "removed" | "changed";
  before: unknown;
  after: unknown;
};

/** Чем второй снимок отличается от первого. */
export function compareSnapshots(from: Snapshot, to: Snapshot): Difference[] {
  const changes: Difference[] = [];
  if (!isDeepStrictEqual(from.book, to.book)) {
    changes.push({ entity: "book", id: null, change: "changed", before: from.book, after: to.book });
  }
  for (const entity of PARTS) {
    const before = new Map<number, unknown>(from[entity].map((r) => [r.id, r]));
    const after = new Map<number, unknown>(to[entity].map((r) => [r.id, r]));
    for (const [id, row] of after) {
      const old = before.get(id);
      if (!old) changes.push({ entity, id, change: "added", before: null, after: row });
      else if (!isDeepStrictEqual(old, row)) changes.push({ entity, id, change: "changed", before: old, after: row });
    }
    for (const [id, row] of before) {
      if (!after.has(id)) changes.push({ entity, id, change: "removed", before: row, after: null });
    }
  }
  return changes;
}
