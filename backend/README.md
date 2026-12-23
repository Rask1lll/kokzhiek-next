# Бэкенд Көкжиек

Сервер для сайта из папки [frontend](../frontend): Node.js, TypeScript, Express, Drizzle ORM, Postgres, WebSocket.
Описание всех ручек: [docs/BACKEND_API.md](docs/BACKEND_API.md).

## Запуск

Нужен Node.js 20.11 или новее. База ставится вместе с пакетами (PGlite, встроенный Postgres), отдельно ничего поднимать не надо.

```bash
npm install
npm run dev
```

- API: `http://localhost:8000/api/v1`
- WebSocket: `ws://localhost:8080/ws` (и тот же `/ws` на порту 8000)

Таблицы, предметы и демо-пользователи создаются сами при первом запуске.

| Роль | Email |
|---|---|
| Админ | admin@kokzhiek.local |
| Автор | author@kokzhiek.local |
| Модератор | moderator@kokzhiek.local |
| Администратор школы | school@kokzhiek.local |
| Учитель | teacher@kokzhiek.local |
| Ученик | student@kokzhiek.local |

Пароль у всех `password123`.

## Подключить сайт

В папке `frontend` создай файл `.env.local`:

```
NEXT_PUBLIC_SERVER_URL=http://localhost:8000
```

и запусти `npm run dev`. Адреса `localhost:3000` и `localhost:3001` разрешены сразу, другие добавь в `CORS_ORIGIN`.

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | запуск с автоперезапуском при правках |
| `npm run build`, затем `npm start` | сборка и запуск собранной версии |
| `npm test` | тесты |
| `npm run typecheck` | проверка типов |
| `npm run db:generate` | новая миграция после правки `src/shared/db/schema.ts` (применится сама при старте) |

Начать с чистой базы: останови бэк и удали папку `data` (база) и `storage` (загруженные файлы).

## Устройство

```
src/
  server.ts     запуск: база, HTTP, WebSocket
  app.ts        Express: защита, файлы, ошибки
  api.ts        список всех модулей, подключённых к /api/v1
  modules/      по папке на каждую область
  shared/       база, ошибки, переводы, файлы, почта
```

В модуле лежат:

| Файл | Что делает |
|---|---|
| `*.router.ts` | HTTP: права, разбор запроса, ответ. К базе не обращается |
| `*.schemas.ts` | какие данные принимаем (zod) |
| `*.service.ts` | правила и запросы к базе. Про HTTP не знает |
| `*.view.ts` | как запись из базы выглядит в ответе |
| `index.ts` | что модуль отдаёт другим |

| Модуль | За что отвечает |
|---|---|
| `auth` | вход, регистрация, токены, сброс пароля |
| `users`, `school`, `activation-keys` | пользователи и роли, участники школы, ключи регистрации |
| `settings`, `stats`, `catalog` | настройки сайта, статистика, предметы и классы |
| `access` | кто что может читать и менять в книге |
| `books`, `collaborators`, `glossary` | книга и её статус, соавторы, словарь |
| `outline` | разделы, главы и их порядок |
| `constructor` | блоки и виджеты внутри главы |
| `questions`, `attempts` | вопросы заданий и проверка, попытки учеников |
| `changes`, `history` | запись правок со снимком книги; просмотр, сравнение и откат |
| `presence` | кто сейчас в главе (WebSocket) |

Любая правка книги идёт через `changeBook` или `changeChapter` из модуля `changes`: сама правка и запись в историю сохраняются вместе, одной транзакцией.

Отдельного слоя repository нет: запросы и так описывает Drizzle, а лишний слой только пересказывал бы его.

Правила проверяет `tests/architecture.test.ts`: в чужой модуль ходят только через `index.ts`, циклов между модулями нет, роутеры не трогают базу.

## Настройки

Без `.env` всё работает. Чтобы что-то поменять, скопируй `.env.example` в `.env`, там описана каждая настройка.

Без настроек SMTP код для сброса пароля печатается в консоль бэка.

## На сервер

```
NODE_ENV=production
PORT=8000
WS_PORT=
APP_URL=https://api.example.kz
CORS_ORIGIN=https://example.kz
DATABASE_URL=postgres://user:password@localhost:5432/kokzhiek
ADMIN_EMAIL=...
ADMIN_PASSWORD=...
TRUST_PROXY=1
SMTP_HOST=...
```

Первый администратор создаётся из `ADMIN_EMAIL` и `ADMIN_PASSWORD`, пока в базе нет пользователей. Демо-пользователи в production не создаются.

nginx должен пропускать WebSocket и большие файлы (видео до 300 МБ):

```nginx
client_max_body_size 300m;
location / {
    proxy_pass http://127.0.0.1:8000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

Папку `storage` нужно хранить и бэкапить вместе с базой. Бэк рассчитан на один процесс: кто сейчас в главе, хранится в памяти.
