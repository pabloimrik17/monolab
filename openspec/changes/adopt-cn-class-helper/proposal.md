# Proposal

## Why

`apps/qup-web` joins runtime class strings by hand, so once a component takes a class from its caller, or two branches set the same property, CSS order picks the winner. The fleet needs one way to compose classes before that happens; qup-web pilots it for the other repositories.

Task: `agentic-task-9owms` (parent `WebstormProjects-og4mx`).

## What Changes

- `apps/qup-web` depends on the [`cn`](https://github.com/shadcn-ui/cn) package at an exact version; only `src/cn.ts` imports it.
- Every class attribute that is not a fixed string uses `cn`. Rendered classes do not change.
- ESLint `no-restricted-syntax`, at error, rejects dynamic `class`/`className` expressions that skip `cn`, in qup-web only.
- `apps/qup-web` gets the `lint:eslint` scripts the other apps have, so CI and the pre-commit hook lint it.

Non-goals: a `cn` wrapper package from monolab; `apps/investlab` (no Tailwind yet, `agentic-task-3kna`); `cn build`; Tailwind v4 in the mobile apps (`WebstormProjects-sakii`); publishing the lint rule (`agentic-task-q9bam`); lint scripts for the other three projects that lack them (`agentic-task-uy93.6`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `qup-web`: adds requirements for class composition, its lint rule and ESLint coverage of the app.

## Impact

- Code: `apps/qup-web/src/cn.ts` (new), `components/order-status-badge.tsx`, `components/public-order-card.tsx`, `routes/admin/menu.tsx`.
- Dependencies: `cn` 0.5.2 in `apps/qup-web`; `pnpm-lock.yaml`.
- Tooling: one entry in the root `eslint.config.ts`; two scripts in `apps/qup-web/package.json`; qup-web routes declared as entries in `.fallowrc.json` (design.md - Deviations). No CI or hook file changes.
- No published package or public export changes.
