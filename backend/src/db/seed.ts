import { db } from "./index.js";
import { schools, subjects, users } from "./schema.js";
import { config } from "../config.js";
import type { RoleAlias } from "../lib/constants.js";
import { hashPassword } from "../lib/crypto.js";

const SUBJECTS = [
  ["kazakh_language", "Казахский язык", "Қазақ тілі", "Kazakh language"],
  ["kazakh_literature", "Казахская литература", "Қазақ әдебиеті", "Kazakh literature"],
  ["russian_language", "Русский язык", "Орыс тілі", "Russian language"],
  ["russian_literature", "Русская литература", "Орыс әдебиеті", "Russian literature"],
  ["english", "Английский язык", "Ағылшын тілі", "English"],
  ["mathematics", "Математика", "Математика", "Mathematics"],
  ["algebra", "Алгебра", "Алгебра", "Algebra"],
  ["geometry", "Геометрия", "Геометрия", "Geometry"],
  ["informatics", "Информатика", "Информатика", "Computer science"],
  ["physics", "Физика", "Физика", "Physics"],
  ["chemistry", "Химия", "Химия", "Chemistry"],
  ["biology", "Биология", "Биология", "Biology"],
  ["geography", "География", "География", "Geography"],
  ["natural_science", "Естествознание", "Жаратылыстану", "Natural science"],
  ["history_kz", "История Казахстана", "Қазақстан тарихы", "History of Kazakhstan"],
  ["world_history", "Всемирная история", "Дүниежүзі тарихы", "World history"],
  ["self_knowledge", "Самопознание", "Өзін-өзі тану", "Self-knowledge"],
  ["art", "Художественный труд", "Көркем еңбек", "Arts and crafts"],
  ["music", "Музыка", "Музыка", "Music"],
  ["other", "Другое", "Басқа", "Other"],
] as const;

export const DEMO_PASSWORD = "password123";
const DEMO: { role: RoleAlias; name: string }[] = [
  { role: "admin", name: "Демо Админ" },
  { role: "author", name: "Демо Автор" },
  { role: "moderator", name: "Демо Модератор" },
  { role: "school_admin", name: "Демо Школа" },
  { role: "teacher", name: "Демо Учитель" },
  { role: "student", name: "Демо Ученик" },
];

/** Предметы нужны всегда; пользователи создаются только в пустой базе. */
export async function seed(demo: boolean = config.seedDemo) {
  await db
    .insert(subjects)
    .values(SUBJECTS.map(([alias, name_ru, name_kz, name_en]) => ({ alias, name_ru, name_kz, name_en })))
    .onConflictDoNothing({ target: subjects.alias });

  if ((await db.$count(users)) > 0) return;
  if (config.admin) {
    const { email, password } = config.admin;
    await db.insert(users).values({ name: "Admin", email, password_hash: await hashPassword(password), role: "admin" });
    console.log(`Создан администратор ${email}`);
  }
  if (!demo) return;
  const [school] = await db.insert(schools).values({ name: "Демо-школа" }).returning();
  const password_hash = await hashPassword(DEMO_PASSWORD);
  const inSchool: RoleAlias[] = ["school_admin", "teacher", "student"];
  await db.insert(users).values(
    DEMO.map(({ role, name }) => ({
      name,
      email: `${role.replace("_admin", "")}@kokzhiek.local`,
      password_hash,
      role,
      school_id: inSchool.includes(role) ? school!.id : null,
      email_verified_at: new Date(),
    })),
  );
  console.log(`Созданы демо-пользователи (пароль у всех ${DEMO_PASSWORD}):`);
  for (const { role } of DEMO) console.log(`  ${role.replace("_admin", "")}@kokzhiek.local`);
}
