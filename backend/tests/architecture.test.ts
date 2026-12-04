import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

const SRC = path.resolve(import.meta.dirname, "../src");

const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".ts"))
  .map((f) => {
    const file = f.split(path.sep).join("/");
    const text = readFileSync(path.join(SRC, f), "utf8");
    const imports = [...text.matchAll(/^(?:import|export)\s[^;]*?from "([^"]+)"/gm)].map((m) =>
      m[1]!.startsWith(".") ? path.posix.join(path.posix.dirname(file), m[1]!) : m[1]!,
    );
    return { file, imports };
  });

const moduleOf = (file: string) => /^modules\/([^/]+)\//.exec(file)?.[1];

/** Собирает нарушения в виде "файл -> импорт", чтобы упавший тест сразу показывал место. */
const violations = (bad: (file: string, from: string) => boolean) =>
  files.flatMap(({ file, imports }) => imports.filter((from) => bad(file, from)).map((from) => `${file} -> ${from}`));

it("проверка видит файлы и импорты", () => {
  expect(files.length).toBeGreaterThan(50);
  expect(files.flatMap((f) => f.imports).length).toBeGreaterThan(200);
});

it("shared ничего не знает о модулях", () => {
  expect(violations((file, from) => file.startsWith("shared/") && from.startsWith("modules/"))).toEqual([]);
});

it("в чужой модуль ходят только через его index", () => {
  expect(
    violations((file, from) => {
      const target = moduleOf(from);
      return target !== undefined && target !== moduleOf(file) && from !== `modules/${target}/index.js`;
    }),
  ).toEqual([]);
});

it("роутеры не обращаются к базе", () => {
  expect(
    violations((file, from) => file.endsWith(".router.ts") && (from.startsWith("shared/db/") || from.startsWith("drizzle-orm"))),
  ).toEqual([]);
});

it("сервисы не знают об HTTP", () => {
  const http = ["express", "shared/http.js", "shared/uploads.js"];
  expect(violations((file, from) => file.endsWith(".service.ts") && http.includes(from))).toEqual([]);
});

it("между модулями нет циклов", () => {
  const graph = new Map<string, Set<string>>();
  for (const { file, imports } of files) {
    const from = moduleOf(file);
    if (!from) continue;
    const targets = graph.get(from) ?? graph.set(from, new Set()).get(from)!;
    for (const i of imports) {
      const to = moduleOf(i);
      if (to && to !== from) targets.add(to);
    }
  }
  const cycles: string[] = [];
  const visit = (name: string, trail: string[]) => {
    if (trail.includes(name)) return void cycles.push([...trail.slice(trail.indexOf(name)), name].join(" -> "));
    for (const next of graph.get(name) ?? []) visit(next, [...trail, name]);
  };
  for (const name of graph.keys()) visit(name, []);
  expect(cycles).toEqual([]);
});
