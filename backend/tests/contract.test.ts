import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { app } from "./helpers.js";

type Layer = { route?: { path: string; methods: Record<string, boolean> }; handle?: { stack?: Layer[] } };

function routes(stack: Layer[]): string[] {
  return stack.flatMap((layer) => {
    if (layer.route) return Object.keys(layer.route.methods).map((m) => `${m.toUpperCase()} ${layer.route!.path}`);
    return layer.handle?.stack ? routes(layer.handle.stack) : [];
  });
}
const shape = (route: string) => route.replace("/api/v1", "").replace(/:\w+/g, ":x");

it("все ручки из docs/BACKEND_API.md реализованы", () => {
  const doc = readFileSync(new URL("../docs/BACKEND_API.md", import.meta.url), "utf8");
  const expected = [...doc.matchAll(/^\| (GET|POST|PUT|PATCH|DELETE)(?: ⚪)? \| `([^`]+)`/gm)].map(
    (m) => `${m[1]} ${m[2]}`,
  );
  expected.push("POST /presence/leave");
  expect(expected.length).toBeGreaterThanOrEqual(84);
  const actual = new Set(routes((app as unknown as { router: { stack: Layer[] } }).router.stack).map(shape));
  expect(expected.filter((route) => !actual.has(shape(route)))).toEqual([]);
});
