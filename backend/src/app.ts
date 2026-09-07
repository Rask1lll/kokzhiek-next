import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { errorHandler, notFound } from "./lib/http.js";
import { authRouter } from "./routes/auth.js";
import { booksRouter } from "./routes/books.js";
import { constructorRouter } from "./routes/constructor.js";
import { historyRouter } from "./routes/history.js";
import { peopleRouter } from "./routes/people.js";
import { questionsRouter } from "./routes/questions.js";
import { requireAuth } from "./services/auth.js";
import { presence } from "./ws/presence.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", config.trustProxy);
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: config.corsOrigins, credentials: true, maxAge: 600 }));

  app.use(
    "/storage",
    // Файлы загружают люди: внутри SVG может лежать скрипт, sandbox не даёт ему запуститься
    (_req, res, next) => {
      res.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
      next();
    },
    express.static(config.storageDir, { index: false, dotfiles: "deny", maxAge: "30d", immutable: true }),
    () => {
      throw notFound();
    },
  );

  app.get("/health", (_req, res) => void res.json({ ok: true }));

  // sendBeacon шлёт JSON как text/plain и без токена
  app.post("/api/v1/presence/leave", express.text({ type: () => true, limit: "16kb" }), (req, res) => {
    try {
      presence.leaveByBeacon(JSON.parse(String(req.body)));
    } catch {
      // Вкладка уже закрылась, отвечать об ошибке некому
    }
    res.json({ success: true, data: null, messages: [] });
  });

  const api = express.Router();
  api.use(express.json({ limit: "10mb" }));
  api.use(authRouter);
  api.use(requireAuth);
  api.use(booksRouter, historyRouter, constructorRouter, questionsRouter, peopleRouter);
  app.use("/api/v1", api);

  app.use(() => {
    throw notFound();
  });
  app.use(errorHandler);
  return app;
}
