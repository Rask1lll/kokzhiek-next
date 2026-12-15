import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

// Проверяет границы FSD: слой импортирует только слои ниже, в слайс ходят через его index.ts
export default defineConfig([
  ...fsd.configs.recommended,
  {
    // Правило советует слить слайс с единственным местом, где он используется.
    // Действия пользователя держим отдельно, даже если страница у них одна: так их проще найти.
    rules: { "fsd/insignificant-slice": "off" },
  },
]);
