import { asc, eq } from "drizzle-orm";
import { db } from "../../shared/db/index.js";
import { subjects } from "../../shared/db/schema.js";
import { fieldError } from "../../shared/errors.js";

export const listSubjects = () => db.select().from(subjects).orderBy(asc(subjects.id));

export async function checkSubject(subjectId: number | null | undefined) {
  if (!subjectId) return;
  const [subject] = await db.select().from(subjects).where(eq(subjects.id, subjectId));
  if (!subject) throw fieldError("subject_id", "v_invalid");
}
