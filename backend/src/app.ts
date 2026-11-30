import cors from "cors";
import express from "express";
import helmet from "helmet";
import { apiRouter } from "./api.js";
import { presenceRouter } from "./modules/presence/index.js";
import { config } from "./shared/config.js";
import { notFound } from "./shared/errors.js";
import { errorHandler } from "./shared/http.js";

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

  app.use("/api/v1", presenceRouter); // до разбора JSON: эта ручка читает тело сама
  app.use("/api/v1", express.json({ limit: "10mb" }), apiRouter);

  app.use(() => {
    throw notFound();
  });
  app.use(errorHandler);
  return app;
}
