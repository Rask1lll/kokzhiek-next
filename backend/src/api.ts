import { Router } from "express";
import { activationKeysRouter } from "./modules/activation-keys/index.js";
import { attemptsRouter } from "./modules/attempts/index.js";
import { authRouter, requireAuth } from "./modules/auth/index.js";
import { booksRouter } from "./modules/books/index.js";
import { catalogRouter } from "./modules/catalog/index.js";
import { collaboratorsRouter } from "./modules/collaborators/index.js";
import { constructorRouter } from "./modules/constructor/index.js";
import { glossaryRouter } from "./modules/glossary/index.js";
import { historyRouter } from "./modules/history/index.js";
import { outlineRouter } from "./modules/outline/index.js";
import { questionsRouter } from "./modules/questions/index.js";
import { schoolRouter } from "./modules/school/index.js";
import { settingsRouter } from "./modules/settings/index.js";
import { statsRouter } from "./modules/stats/index.js";
import { usersRouter } from "./modules/users/index.js";

/** Все ручки /api/v1. Вход и регистрация открыты, остальное - только с токеном. */
export const apiRouter = Router();

apiRouter.use(authRouter);
apiRouter.use(requireAuth);
apiRouter.use(
  // Книга и её содержимое
  catalogRouter,
  booksRouter,
  outlineRouter,
  collaboratorsRouter,
  glossaryRouter,
  historyRouter,
  constructorRouter,
  questionsRouter,
  attemptsRouter,
  // Люди и управление сайтом
  schoolRouter,
  activationKeysRouter,
  usersRouter,
  statsRouter,
  settingsRouter,
);
