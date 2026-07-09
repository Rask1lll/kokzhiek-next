import path from "node:path";

try {
  process.loadEnvFile();
} catch {
  // .env необязателен
}

const env = process.env;
const production = env.NODE_ENV === "production";

const port = Number(env.PORT || 8000);

export const config = {
  production,
  port,
  wsPort: env.WS_PORT === undefined ? (production ? null : 8080) : Number(env.WS_PORT) || null,
  appUrl: (env.APP_URL || `http://localhost:${port}`).replace(/\/+$/, ""),
  corsOrigins: (env.CORS_ORIGIN || "http://localhost:3000,http://localhost:3001")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  databaseUrl: env.DATABASE_URL || null,
  dataDir: env.DATA_DIR || path.resolve("data/pg"),
  storageDir: path.resolve(env.STORAGE_DIR || "storage"),
  seedDemo: env.SEED_DEMO ? env.SEED_DEMO === "true" : !production,
  admin: env.ADMIN_EMAIL && env.ADMIN_PASSWORD ? { email: env.ADMIN_EMAIL.trim().toLowerCase(), password: env.ADMIN_PASSWORD } : null,
  wsRequireToken: env.WS_REQUIRE_TOKEN === "true",
  trustProxy: Number(env.TRUST_PROXY || 0),
  smtp: env.SMTP_HOST
    ? {
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT || 587),
        user: env.SMTP_USER || "",
        pass: env.SMTP_PASS || "",
        from: env.SMTP_FROM || env.SMTP_USER || "",
      }
    : null,
};
