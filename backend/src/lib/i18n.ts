import type { Request } from "express";
import { ROLES } from "./constants.js";

export type Locale = "ru" | "kz" | "en";

const messages = {
  unauthorized: ["Нужно войти в аккаунт", "Аккаунтқа кіру керек", "Please sign in"],
  forbidden: ["Недостаточно прав", "Рұқсат жеткіліксіз", "You don't have permission to do this"],
  not_found: ["Не найдено", "Табылмады", "Not found"],
  server_error: ["Ошибка сервера", "Сервер қатесі", "Server error"],
  bad_json: ["Некорректный JSON в запросе", "Сұраныстағы JSON қате", "Malformed JSON in the request"],
  validation: ["Проверьте заполненные поля", "Толтырылған өрістерді тексеріңіз", "Please check the form fields"],
  too_many: [
    "Слишком много попыток, попробуйте позже",
    "Әрекет саны тым көп, кейінірек қайталаңыз",
    "Too many attempts, try again later",
  ],
  v_required: ["Обязательное поле", "Міндетті өріс", "This field is required"],
  v_email: ["Неверный email", "Email қате", "Invalid email"],
  v_invalid: ["Недопустимое значение", "Жарамсыз мән", "Invalid value"],
  v_too_long: ["Слишком длинное значение", "Мән тым ұзын", "Value is too long"],
  v_too_small: ["Слишком маленькое значение", "Мән тым аз", "Value is too small"],
  v_too_big: ["Слишком большое значение", "Мән тым үлкен", "Value is too big"],
  v_password_short: [
    "Пароль должен содержать минимум 8 символов",
    "Құпиясөз кемінде 8 таңбадан тұруы керек",
    "Password must be at least 8 characters",
  ],
  v_password_mismatch: ["Пароли не совпадают", "Құпиясөздер сәйкес емес", "Passwords do not match"],
  v_date_past: ["Дата должна быть в будущем", "Күн болашақта болуы керек", "The date must be in the future"],
  bad_credentials: ["Неверный email или пароль", "Email немесе құпиясөз қате", "Wrong email or password"],
  email_taken: ["Этот email уже занят", "Бұл email бос емес", "This email is already taken"],
  registration_disabled: ["Регистрация отключена", "Тіркелу өшірілген", "Registration is disabled"],
  key_required: ["Нужен ключ активации", "Белсендіру кілті керек", "An activation key is required"],
  key_invalid: [
    "Ключ недействителен или уже использован",
    "Кілт жарамсыз немесе қолданылған",
    "The key is invalid or already used",
  ],
  key_used: [
    "Ключ уже использован, удалить его нельзя",
    "Кілт қолданылған, оны жоюға болмайды",
    "The key is already used and cannot be deleted",
  ],
  no_school: ["Вы не привязаны к школе", "Сіз мектепке тіркелмегенсіз", "You are not linked to a school"],
  code_sent: [
    "Если такой email зарегистрирован, мы отправили на него код",
    "Егер бұл email тіркелген болса, оған код жіберілді",
    "If this email is registered, we have sent a code to it",
  ],
  code_ok: ["Код подтверждён", "Код расталды", "Code confirmed"],
  code_invalid: [
    "Код неверный или устарел",
    "Код қате немесе мерзімі өткен",
    "The code is wrong or has expired",
  ],
  reset_link_invalid: [
    "Время на сброс пароля вышло, начните заново",
    "Құпиясөзді қалпына келтіру уақыты өтті, қайта бастаңыз",
    "The password reset has expired, please start again",
  ],
  password_changed: ["Пароль изменён", "Құпиясөз өзгертілді", "Password changed"],
  mail_subject: ["Код для сброса пароля", "Құпиясөзді қалпына келтіру коды", "Password reset code"],
  mail_text: [
    "Ваш код: {code}. Он действует 10 минут.",
    "Сіздің кодыңыз: {code}. Ол 10 минут жарамды.",
    "Your code: {code}. It is valid for 10 minutes.",
  ],
  self_role: ["Нельзя изменить собственную роль", "Өз рөліңізді өзгерте алмайсыз", "You cannot change your own role"],
  books_limit: [
    "Достигнут лимит книг: {max}",
    "Кітаптар шегіне жетті: {max}",
    "Book limit reached: {max}",
  ],
  chapters_limit: [
    "Достигнут лимит глав в книге: {max}",
    "Кітаптағы тараулар шегіне жетті: {max}",
    "Chapter limit reached: {max}",
  ],
  status_forbidden: [
    "Нельзя перевести книгу в этот статус",
    "Кітапты бұл күйге ауыстыруға болмайды",
    "The book cannot be moved to this status",
  ],
  reason_required: ["Укажите причину отказа", "Бас тарту себебін көрсетіңіз", "Please give a reason"],
  collaborator_missing: [
    "Пользователь с таким email не найден",
    "Мұндай email бар пайдаланушы табылмады",
    "No user with this email",
  ],
  collaborator_not_author: [
    "Соавтором может быть только пользователь с ролью «Автор»",
    "Тек «Автор» рөлі бар пайдаланушы қосалқы автор бола алады",
    "Only a user with the Author role can be a co-author",
  ],
  collaborator_exists: ["Этот пользователь уже автор книги", "Бұл пайдаланушы кітап авторы", "Already an author of this book"],
  file_required: ["Файл не передан", "Файл жіберілмеді", "No file was sent"],
  file_type: ["Такой тип файла не поддерживается", "Бұл файл түріне қолдау жоқ", "This file type is not supported"],
  file_size: ["Файл слишком большой", "Файл тым үлкен", "The file is too large"],
  attempt_finished: ["Попытка уже завершена", "Әрекет аяқталған", "This attempt is already finished"],
  not_a_task: ["Этот виджет не задание", "Бұл виджет тапсырма емес", "This widget is not a task"],
  copy_title: ["{title} (копия)", "{title} (көшірме)", "{title} (copy)"],
  h_book_created: ["Создана книга", "Кітап құрылды", "Book created"],
  h_book_updated: ["Изменены данные книги", "Кітап деректері өзгертілді", "Book details changed"],
  h_cover_updated: ["Изменена обложка", "Мұқаба өзгертілді", "Cover changed"],
  h_status_changed: ["Изменён статус: {label}", "Күйі өзгертілді: {label}", "Status changed: {label}"],
  h_section_created: ["Добавлен раздел «{label}»", "«{label}» бөлімі қосылды", "Section “{label}” added"],
  h_section_updated: ["Изменён раздел «{label}»", "«{label}» бөлімі өзгертілді", "Section “{label}” changed"],
  h_section_deleted: ["Удалён раздел «{label}»", "«{label}» бөлімі жойылды", "Section “{label}” deleted"],
  h_chapter_created: ["Добавлена глава «{label}»", "«{label}» тарауы қосылды", "Chapter “{label}” added"],
  h_chapter_updated: ["Изменена глава «{label}»", "«{label}» тарауы өзгертілді", "Chapter “{label}” changed"],
  h_chapter_deleted: ["Удалена глава «{label}»", "«{label}» тарауы жойылды", "Chapter “{label}” deleted"],
  h_chapter_content: [
    "Изменено содержимое главы «{label}»",
    "«{label}» тарауының мазмұны өзгертілді",
    "Content of chapter “{label}” changed",
  ],
  h_content_reordered: ["Изменён порядок глав", "Тараулар реті өзгертілді", "Chapters reordered"],
  h_glossary_updated: ["Изменён глоссарий: {label}", "Глоссарий өзгертілді: {label}", "Glossary changed: {label}"],
  h_book_restored: ["Книга восстановлена из истории", "Кітап тарихтан қалпына келтірілді", "Book restored from history"],
} satisfies Record<string, [string, string, string]>;

export type MessageKey = keyof typeof messages;
const INDEX: Record<Locale, 0 | 1 | 2> = { ru: 0, kz: 1, en: 2 };

export function localeOf(req: Request): Locale {
  const lang = String(req.headers["accept-language"] ?? "").slice(0, 2).toLowerCase();
  if (lang === "kz" || lang === "kk") return "kz";
  if (lang === "en") return "en";
  return "ru";
}

export function t(locale: Locale, key: MessageKey, params: Record<string, string | number> = {}) {
  return messages[key][INDEX[locale]].replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole));
}

export const isMessageKey = (key: string): key is MessageKey => Object.hasOwn(messages, key);

export function roleOut(alias: string, locale: Locale) {
  const role = ROLES.find((r) => r.alias === alias) ?? ROLES[ROLES.length - 1]!;
  return { id: role.id, alias: role.alias, label: role[locale], name: role[locale] };
}

export function gradeOut(id: number | null, locale: Locale) {
  if (!id) return undefined;
  const label = { ru: `${id} класс`, kz: `${id}-сынып`, en: `Grade ${id}` }[locale];
  return { id, level: id, section: null, label };
}
