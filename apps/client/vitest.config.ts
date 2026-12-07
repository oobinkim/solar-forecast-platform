/// <reference types="vitest" />
import { defineConfig } from "vitest/config";
import { resolve } from "path";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [["babel-plugin-react-compiler"]],
      },
    }),
  ],

  resolve: {
    alias: {
      "@src": resolve(__dirname, "src"),
      "@public": resolve(__dirname, "public"),
      "@mocks": resolve(__dirname, "mock"),
      "@shared-test": resolve(__dirname, "src/shared/lib/test"),
    },
    conditions: ["node", "import", "module", "default"],
  },

  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/shared/lib/test/setup.ts"],
    css: true,
    reporters: ["verbose"],
    testTimeout: 10000,
    include: ["tests/**/*.{test,spec}.{js,ts,tsx}"],
    exclude: ["node_modules/", "dist/", "**/*.d.ts", "**/*.config.*"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        "src/shared/lib/test/",
        "tests/",
        "**/*.d.ts",
        "**/*.config.*",
        "**/coverage/**",
      ],
    },
  },
});
