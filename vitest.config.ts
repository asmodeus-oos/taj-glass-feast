import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Plain Node: the suites cover pure business logic (pricing, cart maths,
    // hours, reorder), not DOM rendering, so no jsdom is required.
    globals: false,
  },
});
