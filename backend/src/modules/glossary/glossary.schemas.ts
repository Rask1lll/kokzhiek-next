import { z } from "zod";

const text = z.string().trim().min(1).max(1000);
const language = z.string().trim().max(10).nullish();

export const wordInput = z.object({ word: text, translation: text, language });
export type WordInput = z.output<typeof wordInput>;

export const wordPatch = wordInput.partial();
export type WordPatch = z.output<typeof wordPatch>;
