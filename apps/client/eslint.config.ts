/* eslint-disable @typescript-eslint/no-explicit-any */

import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";

import * as js from "@eslint/js";
import * as globals from "globals";
import * as pluginReact from "eslint-plugin-react";
import * as importPlugin from "eslint-plugin-import";
import * as tanstackQueryPlugin from "@tanstack/eslint-plugin-query";
import * as perfectionist from "eslint-plugin-perfectionist";

export default defineConfig([
  { ignores: ["coverage/**", "dist/**"] },

  // ========================================
  // 모든 파일 공통 설정
  // ========================================
  {
    files: [
      "src/**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}",
      "tests/**/*.{js,mjs,cjs,ts,mts,cts,jsx,tsx}",
    ],
    languageOptions: {
      globals: globals.browser,
      ecmaVersion: "latest",
      sourceType: "module",
      ecmaFeatures: { jsx: true },
      parserOptions: {
        project: ["./tsconfig.json", "./tsconfig.test.json"],
      },
    },
    settings: {
      react: { version: "detect" },
      "import/parsers": {
        "@typescript-eslint/parser": [".ts", ".tsx"],
      },
      "import/resolver": {
        typescript: { alwaysTryTypes: true },
        node: {
          extensions: [".js", ".jsx", ".ts", ".tsx"],
        },
      },
    },
  },

  // ========================================
  // 권장 설정 적용
  // ========================================

  // JS Recommended
  js.configs.recommended,

  // TypeScript Recommended
  ...tseslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,

  // React Recommended (Flat Config)
  pluginReact.configs.flat.recommended,

  // ========================================
  // Plugin 및 Rule 범위 조정
  // ========================================
  {
    plugins: {
      "@typescript-eslint": tseslint.plugin,
      import: importPlugin,
      "@tanstack/query": tanstackQueryPlugin as any,
      perfectionist,
    },
    rules: {
      // TanStack Query Recommended Rules
      ...(tanstackQueryPlugin as any).configs.recommended.rules,

      // ----- React -----
      "react/react-in-jsx-scope": "off",
      "react/jsx-uses-react": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      // ----- 일반 규칙 -----
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-unreachable": "error",
      "no-unsafe-optional-chaining": "error",

      // ----- Unused Vars (TS 우선 적용) -----
      "@typescript-eslint/no-unused-vars": ["error"],
      "@typescript-eslint/consistent-type-imports": "error",
      "no-unused-vars": "off",

      // ----- import/order -----
      "import/no-self-import": "error",
      "import/no-cycle": [
        "error",
        {
          maxDepth: Infinity,
          ignoreExternal: true, // node_modules 등 외부는 무시
        },
      ],
      "import/order": [
        "error",
        {
          groups: [
            ["builtin", "external"],
            ["internal"],
            ["parent", "sibling", "index"],
          ],
          pathGroups: [
            {
              pattern: "{react,react-dom,@react**,react-*}",
              group: "external",
              position: "before",
            },
            {
              pattern: "@src/**",
              group: "internal",
              position: "before",
            },
          ],
          pathGroupsExcludedImportTypes: ["react"],
          alphabetize: {
            order: "asc",
            caseInsensitive: true,
          },
          named: {
            types: "types-first",
          },
          "newlines-between": "always",
        },
      ],

      // ----- export/order (type → 변수 → 함수 순) -----
      "perfectionist/sort-exports": [
        "error",
        {
          type: "natural",
          order: "asc",
          groups: [
            "type", // import/export type
            "variable", // const/let/var
            "function", // 함수
            "class",
            "unknown",
          ],
        },
      ],
    },
  },
]);
