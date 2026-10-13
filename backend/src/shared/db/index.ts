import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { sql, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import pg from "pg";
import { config } from "../config.js";
import * as schema from "./schema.js";

export type Database = PgliteDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type Conn = Database | Tx;

const migrationsFolder = path.resolve(import.meta.dirname, "../../../drizzle");

export let db: Database;
let close: () => Promise<void> = async () => {};

// PGlite нельзя открывать двумя процессами сразу: папка с базой испортится.
function lockDataDir(dir: string) {
  const lock = `${dir}.lock`;
  mkdirSync(path.dirname(dir), { recursive: true });
  if (existsSync(lock)) {
    const pid = Number(readFileSync(lock, "utf8"));
    if (pid !== process.pid && isAlive(pid)) {
      throw new Error(
        `База ${dir} уже открыта процессом ${pid}. Останови его. Если такого процесса нет, удали файл ${lock}`,
      );
    }
  }
  writeFileSync(lock, String(process.pid));
  return () => rmSync(lock, { force: true });
}

function isAlive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** url - обычный Postgres; без url - встроенный PGlite в папке dataDir ("memory://" - в памяти). */
export async function connectDb(url: string | null = config.databaseUrl, dataDir: string = config.dataDir) {
  if (url) {
    const pool = new pg.Pool({ connectionString: url });
    pool.on("error", (err) => console.error("Postgres:", err.message));
    const conn = drizzlePg(pool, { schema });
    await migratePg(conn, { migrationsFolder });
    db = conn as unknown as Database;
    close = () => pool.end();
    await pickCollation();
    return;
  }
  const inMemory = dataDir.startsWith("memory://");
  const unlock = inMemory ? () => {} : lockDataDir(dataDir);
  const client = await PGlite.create(dataDir);
  db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder });
  close = async () => {
    await client.close();
    unlock();
  };
  await pickCollation();
}

let collation: SQL = sql``;

/** В базе с локалью C функция lower() не трогает кириллицу. Берём первую сортировку, которая с ней справляется. */
async function pickCollation() {
  for (const candidate of [sql``, sql` collate "pg_c_utf8"`, sql` collate "und-x-icu"`]) {
    try {
      const result = await db.execute<{ ok: boolean }>(sql`select lower('ФӘ'::text${candidate}) = 'фә' as ok`);
      if (result.rows[0]?.ok) {
        collation = candidate;
        return;
      }
    } catch {
      // Такой сортировки в этой версии Postgres нет
    }
  }
  console.warn("База не различает регистр кириллицы: поиск будет учитывать большие и маленькие буквы");
}

/** Текст в нижнем регистре: для поиска и сортировки без учёта регистра. */
export const lower = (column: PgColumn): SQL => sql`lower(${column}${collation})`;

/** Содержит ли колонка текст; % и _ из запроса ищутся буквально. */
export const contains = (column: PgColumn, text: string): SQL =>
  sql`${lower(column)} like ${`%${text.toLowerCase().replace(/[\\%_]/g, "\\$&")}%`}`;

export const closeDb = () => close();
