import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { settings } from "../db/schema.js";
import { DEFAULT_SETTINGS, type Settings } from "../lib/constants.js";

export async function getSettings(): Promise<Settings> {
  const [row] = await db.select().from(settings).where(eq(settings.id, 1));
  return { ...DEFAULT_SETTINGS, ...(row?.data as Partial<Settings> | undefined) };
}

export async function saveSettings(data: Settings): Promise<Settings> {
  await db
    .insert(settings)
    .values({ id: 1, data })
    .onConflictDoUpdate({ target: settings.id, set: { data } });
  return data;
}
