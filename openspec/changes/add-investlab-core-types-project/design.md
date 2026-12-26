# Design

## Context

See proposal.md - Why. `packages/http-client` and `packages/ts-types` already have the `unit` + `types` layout; `nx.json` already defines the `test:types*` targets; `tsconfig.test.json` exists and coverage already excludes `*.test-d.ts`.

## Goals / Non-Goals

**Goals:** the existing type tests run in a `types` project, through the standard script names.

**Non-Goals:** see proposal.md. Also no new type tests and no threshold changes.

## Decisions

- **Copy the inline `projects` of `packages/http-client`** (no `extends`, no `include`): defaults separate `*.test.ts` from `*.test-d.ts`. Tried with a temporary config, since removed: both type-test files ran under `types`, the three runtime files under `unit`, and `#domain/*` imports resolved.
- **Keep `tsconfig.test.json` as is.** It includes all of `src`; a planted type error failed the `types` project with it.
- **Do not copy the Stryker `exclude` or `test:ui`:** the package has neither Stryker nor the UI script.
- **No `test:types:coverage`:** the test policy has none.
- **The method lives in the epic**, not in this repository. The audit script, its results and limits are in the grill-me stage summary, a comment on `WebstormProjects-curt.1`.

## Assumptions

- The epic record and task updates are made in the implement stage, with `bd`.
- The audit count to expect is the baseline on the same tree plus the two type tests (151 at `e41ebfab`), since other changes may add test files.
- The audit fits repositories with separate app and library configs; it has run only in this one.

## Risks / Trade-offs

- [Vitest typechecking is experimental] → same setup as five other packages.
- [Nothing warns when a new test family is left out of ESLint] → accepted in the definition; the epic says so.
