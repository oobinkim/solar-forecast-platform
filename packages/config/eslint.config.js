import js from "@eslint/js";
import tseslint from "typescript-eslint";

/**
 * 공통 ESLint flat config 베이스.
 * 각 앱/패키지의 eslint.config.js 에서 spread 해서 사용하세요:
 *
 * import baseConfig from "@solar/config/eslint";
 * export default [...baseConfig, { ... 앱별 규칙 ... }];
 */
export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  {
    ignores: ["dist/**", "build/**", "node_modules/**"],
  },
);
