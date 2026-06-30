# Kokzhiek — контракт API для бэкенда

Собрано из кода фронта `kokzhiek-next` (папки `app/services`, `app/auth`, `app/(main)/dashboard`, `app/hooks/useChapterPresence.ts`).
Это то, что фронт **уже вызывает**: бэк на Node должен отдавать ровно эти адреса и формы.

Всего: **84 REST-ручки** (83 в таблицах + `POST /presence/leave`) **и WebSocket** (`/ws`). Ручки, помеченные ⚪, описаны в сервисах фронта, но сейчас ни один экран их не вызывает — их можно делать в последнюю очередь.

---

## 1. Общие правила

### Базовый адрес
`{SERVER_URL}/api/v1/...`, где `SERVER_URL` = `NEXT_PUBLIC_SERVER_URL` (сейчас `https://api.next.shaqyrym.online`).

### Заголовки, которые шлёт фронт
| Заголовок | Значение |
|---|---|
| `Authorization` | `Bearer <token>` (токен лежит в cookie `token`, живёт 7 дней) |
| `Content-Type` | `application/json` (кроме запросов с файлами — там `multipart/form-data`) |
| `Accept` | `application/json` |
| `Accept-Language` | `ru` / `kz` / `en` (из cookie `locale`) — тексты ошибок лучше отдавать на этом языке |

Нужен CORS с фронтового домена с разрешёнными заголовками `Authorization`, `Accept-Language`.

### Формат успешного ответа
```json
{ "success": true, "data": <...>, "messages": [] }
```
Фронт почти везде читает `json.data`.

### Формат ошибки
- **Валидация (422)** — фронт показывает ошибки по полям:
  ```json
  { "message": "Текст ошибки", "errors": { "email": ["Неверный email"] } }
  ```
- **Прочие ошибки** — достаточно `{ "success": false, "message": "...", "messages": ["..."] }`.
- Для DELETE фронт принимает и `200`, и `204 No Content`.

### Роли (`user.role.alias`)
`admin`, `author`, `moderator`, `school_admin`, `teacher`, `student`.

Что фронт разрешает по ролям (бэк должен проверять то же самое):
| Действие | Роли |
|---|---|
| Создавать книги | `author` |
| Редактировать книгу | владелец (`created_by`) или соавтор |
| Ключи активации | `school_admin` |
| Участники школы | `school_admin`, `teacher` |
| Статистика, пользователи, настройки | `admin` |
| Presence (кто в главе) | `author` |

---

## 2. Авторизация

| Метод | Путь | Тело запроса | Ответ `data` |
|---|---|---|---|
| POST | `/login` | `{ email, password }` | `{ token }` |
| POST | `/register` | `{ name, email, password, password_confirmation, activation_key? }` | `{ token }` |
| GET | `/me` | — | `User` |
| POST | `/logout` | — | — (важен только статус 2xx) |
| POST | `/password/send-code` | `{ email }` | корень ответа: `{ message, expires_in }` |
| POST | `/password/verify-code` | `{ email, code }` | корень ответа: `{ message, token, expires_in }` |
| POST | `/password/reset` | `{ email, token, password, password_confirmation }` | корень ответа: `{ message }` или `{ message, errors }` |

> ⚠️ `/login`: если в ответе есть поле `message`, фронт считает это **ошибкой** даже при 200. В успешном ответе логина `message` не отдавать.
> `/password/*` — без токена; поля читаются из корня JSON, не из `data`.

---

## 3. Книги

| Метод | Путь | Тело / параметры | Ответ `data` |
|---|---|---|---|
| GET | `/books` | query: `search`, `grade_id`, `subject_id`, `status`, `sort_by` (`recent`\|`title`), `sort_order` (`asc`\|`desc`) | `Book[]` |
| POST | `/books` | **multipart**: `title`, `description?`, `language?`, `grade_id?`, `subject_id?`, `isbn?`, `cover?` (файл) | `Book` |
| GET | `/books/:id` | — | `Book` c `sections[]` и `chapters[]` (см. `docs/api-books-get-structure.md`) |
| PUT | `/books/:id` | `{ title?, description?, cover_image_url?, language?, subject_id?, grade_id?, isbn?, year?, edition?, settings?: { author?, difficulty? } }` | `Book` |
| DELETE | `/books/:id` | — | — |
| POST | `/books/:id/cover` | **multipart**: `cover` (файл) | `Book` |
| DELETE | `/books/:id/cover` | — | `Book` |
| PATCH | `/books/:id/status` | `{ status: "draft"\|"pending"\|"published"\|"archived", reason? }` | `Book` |
| POST | `/books/:id/duplicate` | `{ title? }` | `Book` (новая копия) |

### Соавторы
| Метод | Путь | Тело | Ответ `data` |
|---|---|---|---|
| GET | `/books/:id/collaborators` | — | `Collaborator[]` |
| POST | `/books/:id/collaborators` | `{ email }` | `Collaborator` |
| DELETE | `/books/:id/collaborators/:userId` | — | — |

### История изменений
| Метод | Путь | Тело / параметры | Ответ `data` |
|---|---|---|---|
| GET | `/books/:id/history/sessions` | — | `HistorySession[]` |
| GET | `/books/:id/history/sessions/:sessionId` | — | `HistoryEvent[]` |
| GET | `/books/:id/history/events` | — | `HistoryEvent[]` |
| POST | `/books/:id/history/restore` | `{ version_id?, session_id?, event_id? }` | любой |
| POST | `/books/:id/history/restore/session/:sessionId` | — | любой |
| GET | `/books/:id/history/compare` | query: `version_id_1`, `version_id_2`, `session_id_1`, `session_id_2` | любой |

### Глоссарий книги
| Метод | Путь | Тело | Ответ `data` |
|---|---|---|---|
| GET | `/books/:id/glossary` | — | `GlossaryWord[]` |
| GET ⚪ | `/books/:id/glossary/:wordId` | — | `GlossaryWord` |
| POST | `/books/:id/glossary` | `{ word, translation, language? }` | `GlossaryWord` |
| PUT | `/books/:id/glossary/:wordId` | `{ word?, translation?, language? }` | `GlossaryWord` |
| DELETE | `/books/:id/glossary/:wordId` | — | — |

---

## 4. Разделы и главы

| Метод | Путь | Тело | Ответ `data` |
|---|---|---|---|
| GET ⚪ | `/books/:id/sections` | — | `Section[]` |
| POST | `/books/:id/sections` | `{ title }` | `Section` |
| PUT | `/sections/:id` | `{ title }` | `Section` |
| DELETE | `/sections/:id` | — | — |
| PUT ⚪ | `/books/:id/sections/order` | `[{ id, order }]` | — |
| POST | `/books/:id/chapters` | `{ title, section_id? }` | `Chapter` |
| PUT | `/chapters/:id` | `{ title?, section_id? }` (`section_id: null` = вынести из раздела) | `Chapter` |
| DELETE | `/chapters/:id` | — | — |
| PUT ⚪ | `/books/:id/chapters/order` | `[{ id, order }]` | — |
| PUT ⚪ | `/sections/:id/chapters/order` | `[{ id, order }]` | — |
| PUT | `/books/:id/content/order` | массив, см. ниже | — |

Тело `PUT /books/:id/content/order` — общий порядок разделов и глав вне разделов:
```json
[
  { "type": "section", "id": 3, "order": 1, "chapters": [ { "id": 10, "order": 1 }, { "id": 11, "order": 2 } ] },
  { "type": "chapter", "id": 12, "order": 2 }
]
```

---

## 5. Конструктор глав: блоки, виджеты

| Метод | Путь | Тело | Ответ `data` |
|---|---|---|---|
| GET ⚪ | `/books/:id/constructor` | — | `ConstructorState` |
| GET | `/books/:id/constructor/chapters/:chapterId` | — | `ConstructorState` |

### Блоки
| Метод | Путь | Тело | Ответ `data` |
|---|---|---|---|
| POST | `/chapters/:id/blocks` | `{ layout_type }` | `Block` |
| PUT | `/chapters/:id/blocks/order` | `[{ id, order }]` | `Block[]` |
| PUT | `/blocks/:id` | `{ layout_type }` **или** `{ style }` | `Block` |
| DELETE | `/blocks/:id` | — | — |

### Виджеты
| Метод | Путь | Тело | Ответ `data` |
|---|---|---|---|
| POST | `/blocks/:id/widgets` | JSON `{ type, data, row, column, parent_id? }` **или** multipart `type`, `file`, `row`, `column` | `Widget` |
| PUT | `/widgets/:id` | `{ data }` **или** `{ row, column }` | `Widget` |
| POST | `/widgets/:id` | **multipart**: `file` — заменить файл виджета | `Widget` |
| DELETE | `/widgets/:id` | — | — |
| PUT | `/widgets/:id/move-to-block` | `{ block_id, row, column }` | `Widget` |
| PUT ⚪ | `/blocks/:id/widgets/reorder` | `[{ id, order }]` | `Widget[]` |
| PUT ⚪ | `/blocks/:id/widgets/swap` | `{ first_id, second_id }` | `Widget[]` |
| PUT ⚪ | `/widgets/:id/children/reorder` | `[{ id, row, column }]` | `Widget[]` |

> `parent_id` — для дочерних виджетов внутри контейнера (таблица, карусель).
> Для файловых виджетов (`image`, `video`, `audio`) бэк сохраняет файл и кладёт ссылку в `data.url`.

---

## 6. Задания (вопросы внутри виджета)

| Метод | Путь | Тело | Ответ `data` |
|---|---|---|---|
| GET | `/widgets/:id/questions` | — | `Question[]` |
| POST | `/widgets/:id/questions` | `{ type, body, data?, points, options: QuestionOption[] }` | `Question` |
| GET ⚪ | `/questions/:id` | — | `Question` |
| PUT | `/questions/:id` | `{ type?, body?, data?, points?, options? }` (у существующих опций есть `id`, у новых нет) | `Question` |
| DELETE | `/questions/:id` | — | — |
| PUT | `/widgets/:id/questions/reorder` | `[{ id, order }]` | `Question[]` |
| POST | `/questions/:id/image` | **multipart**: `image` | `{ image_url, question }` |
| DELETE | `/questions/:id/image` | — | `Question` |
| POST | `/questions/:id/sign` | **multipart**: `image` | `{ sign_url, question }` |
| DELETE | `/questions/:id/sign` | — | `Question` (или пустой `204`) |
| POST | `/options/:id/image` | **multipart**: `image` | `{ image_url, option }` |
| DELETE | `/options/:id/image` | — | `QuestionOption` |

Типы заданий (`type`): `multiple_choice`, `single_choice`, `dropdown`, `fill_blank`, `match_pairs`, `concept_map`, `drag_drop`, `sort`, `order`, `sentence_order`, `word_search`, `crossword`, `open_answer`.

### Попытки прохождения (ученик)
| Метод | Путь | Тело | Ответ `data` |
|---|---|---|---|
| POST | `/widgets/:id/attempts/start` | — | `{ id, attempt_number, status: "in_progress", started_at }` |
| POST | `/attempts/:id/answer` | `{ question_id, data: {...ответ} }` | `{ is_correct, points_earned }` |
| POST | `/attempts/:id/complete` | — | `Attempt` |

> При ошибке (например, лимит попыток) фронт показывает `messages` из ответа — их надо заполнять.

---

## 7. Школа

| Метод | Путь | Тело / параметры | Ответ `data` |
|---|---|---|---|
| GET | `/activation-keys` | query: `role_type` (`student`\|`teacher`), `status` (`active`\|`used`\|`expired`) | `ActivationKey[]` |
| POST | `/activation-keys` | `{ role_type, expires_at? }` | `ActivationKey[]` (массив, даже если ключ один) |
| DELETE | `/activation-keys/:id` | — | — ; **400**, если ключ уже использован |
| GET | `/school/members` | query: `role` (`teacher`\|`student`) | `Member[]` |
| POST | `/school/members/:userId/reset-password` | `{ password, password_confirmation }` | `{ message }` |

---

## 8. Админка

| Метод | Путь | Тело / параметры | Ответ `data` |
|---|---|---|---|
| GET | `/admin/users` | query: `search`, `role_id` | `AdminUser[]` |
| GET | `/admin/roles` | — | `Role[]` |
| PATCH | `/admin/users/:id/role` | `{ role_id }` | `AdminUser` |
| POST | `/admin/users/:id/reset-password` | `{ password, password_confirmation }` | `{ message }` |
| GET | `/admin/stats` | — | `Stats` (см. модели) |
| GET | `/settings` | — | `Settings` |
| PUT | `/settings` | `Settings` | `Settings` |

## 9. Справочники

| Метод | Путь | Ответ |
|---|---|---|
| GET | `/subjects` | `{ data: Subject[] }` |

> Ручки для классов (`grade`) фронт не вызывает, но `Book.grade` отдаётся в книге, и при создании книги шлётся `grade_id`. Скорее всего, понадобится `GET /grades`.

---

## 10. Presence: кто сейчас в главе (WebSocket)

- Адрес: `wss://<api-домен>/ws` (локально фронт ждёт `ws://localhost:8080/ws`).
- Используется только для роли `author`.

**Клиент → сервер**
```json
{ "type": "presence.join",  "bookId": "1", "chapterId": "5", "user": { "id": "7", "name": "...", "email": "...", "avatar": null } }
{ "type": "presence.leave", "bookId": "1", "chapterId": "5", "user": { "id": "7" } }
{ "type": "presence.book",  "bookId": "1" }
{ "event": "pong" }
```

**Сервер → клиент**
```json
{ "type": "presence.chapter", "chapterId": "5", "users": [PresenceUser] }
{ "type": "presence.joined",  "chapterId": "5", "user": PresenceUser }
{ "type": "presence.left",    "chapterId": "5", "user": { "id": "7" } }
{ "type": "presence.book",    "bookId": "1", "chapters": { "5": [PresenceUser], "6": [] } }
{ "event": "ping" }
```

**REST-запасной путь** при закрытии вкладки (`navigator.sendBeacon`, без заголовков, тело — строка JSON):
`POST /presence/leave` с тем же телом, что `presence.leave`.

> Токен в WebSocket фронт сейчас **не передаёт** — пользователь берётся из сообщения. Если бэк хочет проверять токен, придётся поменять и фронт.

---

## 11. Модели данных

```ts
type User = {
  id: number; name: string; email: string;
  email_verified_at: string | null; publisher_id: number | null;
  role: { id: number; alias: RoleAlias; label: string; name: string };
  created_at: string; updated_at: string;
};

type Book = {
  id: number; title: string; language: string;
  status?: "draft" | "pending" | "published" | "archived";
  rejection_reason?: string | null;
  subject?: Subject;
  grade?: { id: number; level: number; section: string | null; label: string };
  description?: string; cover_image_url?: string;
  settings?: { author?: string; difficulty?: string };
  sections?: Section[];   // главы внутри разделов
  chapters?: Chapter[];   // главы без раздела
  publication?: { is_published: boolean; publisher_id: number | null; year: number | null; edition: string | null; isbn: string | null };
  created_at?: string; updated_at?: string;
  created_by?: number; updated_by?: number | null;
  collaborators?: Collaborator[];
};

type Collaborator = { id: number; name: string; email: string };
type Section = { id: number; title: string; order: number; chapters: Chapter[] };
type Chapter = { id: number; title: string; order: number; section_id?: number | null };

type ConstructorState = {
  book: Book;
  current_chapter: Chapter;
  prev_chapter: Chapter | null;
  next_chapter: Chapter | null;
  blocks: Block[];
  available_widget_types: string[];
};

type Block = {
  id: number; layout_type: string; order: number; widgets: Widget[];
  style?: { color?: string; columnWidths?: number[]; columnColors?: string[]; [k: string]: unknown };
};

type Widget = {
  id: number; type: string; row: number; column: number;
  data: Record<string, unknown>;
  parent_id?: number | null; children?: Widget[];
};

type Question = {
  id?: number; type: string; body: string; data?: Record<string, unknown>;
  points: number; order?: number; options?: QuestionOption[];
  image_url: string | null; sign_url?: string | null;
};

type QuestionOption = {
  id?: number; body: string; image_url?: string | null; is_correct: boolean;
  match_id?: string | null; group?: string | null; order: number; position?: number;
};

type Attempt = {
  id: number; attempt_number: number; status: "in_progress" | "completed";
  started_at: string; finished_at?: string; score?: number; max_score?: number;
};

type GlossaryWord = { id: string; word: string; translation: string; language?: string; created_at?: string; updated_at?: string };

type HistorySession = { id: string; created_at: string; updated_at?: string; user_id?: number; user_name?: string; user_email?: string; events_count?: number };
type HistoryEvent = { id: string; session_id?: string; created_at: string; user_id?: number; user_name?: string; user_email?: string; event_type?: string; description?: string };

type Subject = { id: number; alias: string; name_ru: string; name_kz: string; name_en: string };

type ActivationKey = {
  id: number; key: string; role_type: "student" | "teacher";
  is_used: boolean; used_at: string | null; expires_at: string | null; created_at: string;
  user: { id: number; name: string; email: string } | null;
};

type Member = { id: number; name: string; email: string; role: { id: number; alias: "teacher" | "student"; label: string; name: string }; created_at: string; updated_at: string };

type Role = { id: number; alias: string; name: string };
type AdminUser = { id: number; name: string; email: string; role: Role; created_at: string };

type Stats = {
  totals: { users: number; books: number; chapters: number; activation_keys: number };
  users_by_role: { role: string; alias: string; count: number }[];
  books_by_status: { draft: number; pending: number; published: number; archived: number };
  activation_keys: { total: number; used: number; available: number };
  recent_30_days: { registrations: number; books_created: number };
};

type Settings = {
  site_name: string; site_description: string;
  registration_enabled: boolean; require_registration_key: boolean;
  default_user_role: string; max_books_per_user: number; max_chapters_per_book: number;
};

type PresenceUser = { id: string; name: string; email: string; avatar: string | null };
```

---

## 12. Что учесть

1. ID глоссария и истории — **строки** (`string`), всё остальное — числа.
2. ID в WebSocket-сообщениях тоже строки (`"5"`), а не числа.
3. `GET /subjects` отдаёт `{ data, errors }`, а не общий формат — можно отдавать общий, фронт читает только `data`.
4. Ответы с файлами: фронт ждёт готовые публичные ссылки (`cover_image_url`, `image_url`, `sign_url`, `data.url`), нужен файловый сторедж (S3/MinIO или локальная папка + раздача статики).
5. Старый бэк `vibecoderkz/kokzhiek-backend` (Express + Drizzle + PostgreSQL) работает на `/api/...` без `v1` и с другой структурой — его можно взять за основу (auth, роли, книги, главы, блоки), но ручки придётся привести к этому контракту.
