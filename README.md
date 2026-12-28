# Көкжиек

Платформа, где авторы собирают интерактивные учебники, а ученики читают их и решают задания прямо в тексте. Пет-проект. Интерфейс на русском и казахском.

![Книги автора](docs/screenshots/books.jpg)

## Что умеет

**Автор** собирает книгу из разделов и глав, а главу из блоков: текст, картинки, формулы, таблицы, видео, словарь и 13 видов заданий. Блоки переставляются мышкой, несколько авторов могут работать над книгой вместе.

**Ученик** читает главу, смотрит перевод подчёркнутых слов, решает задания и сразу видит результат.

**Модератор и школа** проверяют книги перед публикацией, выдают ключи доступа и смотрят статистику.

## Экраны

### Создание книги

Для начала хватает названия. Обложка собирается сама из названия и предмета, можно поставить свою картинку.

![Создание книги](docs/screenshots/create.jpg)

### Страница книги

![Страница книги](docs/screenshots/book.jpg)

### Редактор главы

Панель форматирования появляется под шапкой, когда автор ставит курсор в текст.

![Редактор главы](docs/screenshots/editor.jpg)

### Чтение глазами ученика

![Глава в режиме чтения](docs/screenshots/read.jpg)

### Задания

![Задание с проверкой ответа](docs/screenshots/task.jpg)

### Телефон

<p>
  <img src="docs/screenshots/mobile-books.jpg" width="260" alt="Список книг на телефоне">
  <img src="docs/screenshots/mobile-book.jpg" width="260" alt="Страница книги на телефоне">
  <img src="docs/screenshots/mobile-read.jpg" width="260" alt="Чтение на телефоне">
</p>

## На чём сделано

Сайт, папка `frontend`:

- Next.js 16, React 19, TypeScript
- Tailwind CSS 4, иконки Phosphor, шрифт Geologica
- Zustand для состояния, dnd-kit для перетаскивания, next-intl для двух языков

Сервер, папка `backend`:

- Node.js, Express 5, TypeScript
- PostgreSQL и Drizzle ORM. Для запуска на своём компьютере базу ставить не нужно, она встроена (PGlite)
- WebSocket: видно, кто сейчас правит главу
- Тесты на Vitest

## Что где лежит

```
frontend/   сайт на Next.js
backend/    API, WebSocket и база
docs/       скриншоты
```

## Запуск

Нужен Node.js 20.11 или новее. Сайт и сервер запускаются в двух терминалах.

Сервер:

```bash
cd backend
npm install
npm run dev
```

Сайт:

```bash
cd frontend
echo "NEXT_PUBLIC_SERVER_URL=http://localhost:8000" > .env.local
npm install
npm run dev
```

Сайт откроется на [localhost:3000](http://localhost:3000). Демо-пользователи создаются сами, их список и настройки сервера описаны в [backend/README.md](backend/README.md).

Описание API лежит в [backend/docs/BACKEND_API.md](backend/docs/BACKEND_API.md), правила дизайна в [frontend/DESIGN.md](frontend/DESIGN.md).

## Картинки на скриншотах

Обложки взяты у настоящих школьных учебников Казахстана и принадлежат их издательствам, здесь они только для примера. Тексты глав написаны для демо и к этим учебникам не относятся. Фото поезда: [Matti Blume](https://commons.wikimedia.org/wiki/File:Talgo_200_Tulpar,_Almaty_(P1180169).jpg), CC BY-SA 4.0, кадр обрезан.
