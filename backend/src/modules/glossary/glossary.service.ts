import { and, asc, eq } from "drizzle-orm";
import type { User } from "../../shared/current-user.js";
import { db } from "../../shared/db/index.js";
import { glossaryWords } from "../../shared/db/schema.js";
import { notFound } from "../../shared/errors.js";
import { changeBook, type Change } from "../changes/index.js";
import type { WordInput, WordPatch } from "./glossary.schemas.js";

type WordRow = typeof glossaryWords.$inferSelect;

const wordOut = (w: WordRow) => ({
  id: String(w.id),
  word: w.word,
  translation: w.translation,
  language: w.language ?? undefined,
  created_at: w.created_at,
  updated_at: w.updated_at,
});

const wordChange = (word: WordRow): Change => ({
  type: "glossary_updated",
  entity: `word:${word.id}`,
  label: word.word,
});

const wordIn = (bookId: number, wordId: number) => and(eq(glossaryWords.id, wordId), eq(glossaryWords.book_id, bookId));

export async function listWords(bookId: number) {
  const rows = await db
    .select()
    .from(glossaryWords)
    .where(eq(glossaryWords.book_id, bookId))
    .orderBy(asc(glossaryWords.id));
  return rows.map(wordOut);
}

export async function getWord(bookId: number, wordId: number) {
  const [word] = await db.select().from(glossaryWords).where(wordIn(bookId, wordId));
  if (!word) throw notFound();
  return wordOut(word);
}

export async function createWord(user: User, bookId: number, input: WordInput) {
  const word = await changeBook(user, bookId, wordChange, async (tx) => {
    const [created] = await tx.insert(glossaryWords).values({ ...input, book_id: bookId }).returning();
    return created!;
  });
  return wordOut(word);
}

export async function updateWord(user: User, bookId: number, wordId: number, input: WordPatch) {
  const word = await changeBook(user, bookId, (w: WordRow) => ({ ...wordChange(w), merge: true }), async (tx) => {
    const [updated] = await tx
      .update(glossaryWords)
      .set({ ...input, updated_at: new Date() })
      .where(wordIn(bookId, wordId))
      .returning();
    if (!updated) throw notFound();
    return updated;
  });
  return wordOut(word);
}

export async function deleteWord(user: User, bookId: number, wordId: number) {
  await changeBook(user, bookId, wordChange, async (tx) => {
    const [deleted] = await tx.delete(glossaryWords).where(wordIn(bookId, wordId)).returning();
    if (!deleted) throw notFound();
    return deleted;
  });
}
