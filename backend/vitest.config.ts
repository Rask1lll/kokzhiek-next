import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: {
      APP_URL: "http://api.test",
      CORS_ORIGIN: "http://front.test",
      STORAGE_DIR: path.join(tmpdir(), "kokzhiek-api-tests"),
      // Пустые значения не дают личному .env влиять на тесты
      DATABASE_URL: "",
      SMTP_HOST: "",
      ADMIN_EMAIL: "",
      TRUST_PROXY: "0",
      WS_REQUIRE_TOKEN: "false",
    },
  },
});
