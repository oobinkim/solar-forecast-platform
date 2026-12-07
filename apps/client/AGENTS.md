# Repository Guidelines

## Project Structure & Module Organization
This repository is a React 19 + Vite + TypeScript frontend organized with Feature-Sliced Design. Main code lives in `src/`: `app/` for bootstrapping and routing, `pages/` for route-level screens, `widgets/` for composed UI blocks, `features/` for user actions, `entities/` for domain models, and `shared/` for reusable UI, test helpers, and utilities. Static assets live in `public/`, mock handlers in `mock/`, and design or planning notes in `docs/`.

Tests are centralized under `tests/` and mirror the app structure, for example `src/features/map/` pairs with `tests/features/map/`.

## Build, Test, and Development Commands
Use npm with the existing lockfile.

- `npm run dev` starts the Vite dev server.
- `npm run build` runs TypeScript project build checks and creates a production bundle.
- `npm run lint` runs import checks, ESLint, and Prettier checks.
- `npm run fix` applies ESLint and Prettier fixes.
- `npm run test` starts Vitest in watch mode.
- `npm run test:run` runs the full test suite once.
- `npm run check` is the pre-push gate: lint, type-check, and tests.

## Coding Style & Naming Conventions
Prettier defines the baseline: 2-space indentation, semicolons, double quotes, `printWidth: 80`, and LF line endings. ESLint enforces TypeScript, React, import ordering, and export sorting. Keep imports grouped and alphabetized; prefer type imports where possible.

Follow existing FSD naming. Put feature code in the matching slice, keep reusable helpers in `src/shared/`, and use path aliases such as `@src`, `@public`, `@mocks`, and `@shared-test`.

## Testing Guidelines
Vitest runs in `jsdom` with React Testing Library and MSW. Test files must live under `tests/` and use `*.test.ts`, `*.test.tsx`, `*.spec.ts`, or `*.spec.tsx`. Coverage uses the V8 provider. The current test guide requires test descriptions and assertions to be written in Korean.

## Commit & Pull Request Guidelines
Recent history uses short, imperative commits with a type prefix, usually `feat:` or `fix:`. Continue that pattern, for example `feat: add quotation export flow` or `fix: correct estimate total`.

Pull requests should include a concise summary, linked issue or task reference, impacted areas, and screenshots or short recordings for UI changes. Run `npm run check` before opening or updating a PR.
