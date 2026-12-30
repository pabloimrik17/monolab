# Design

## Context

See proposal.md - Why. Current state of `apps/qup-web` (Solid, attribute `class`, Tailwind v4, no prefix, no `@theme` tokens):

- Four class attributes are built inline: `order-status-badge.tsx`, the guest name in `public-order-card.tsx`, and the item name and availability button in `routes/admin/menu.tsx`.
- `cardClass()` in `public-order-card.tsx` joins with `filter(Boolean).join(" ")`.
- Two more attributes there read a lookup table: `scale().item`, `scale().more`.
- No `lint:eslint` script, so nothing lints the app. Root `eslint.config.ts` has no `no-restricted-syntax` entry.
- CI and pre-commit already run `nx affected` on `lint:eslint` / `lint:eslint:fix`.

Checked on this branch, without editing code:

- The selector below, passed with `--rule`, reports exactly the four inline sites; the only other finding is one `@typescript-eslint/no-unnecessary-type-assertion` warning in `menu.tsx`.
- `cn` 0.5.2 against today's output, every combination of the five sites plus the four lookup values (24 cases): 0 differ.

## Goals / Non-Goals

**Goals:** the shape the other repositories copy: one file, one rule entry, same rendered classes.

**Non-Goals:** see proposal.md; also no token-coverage check (qup-web has no custom tokens) and no tests (ADR 0008 keeps unit tests out of apps).

## Decisions

### `cn` package, exact version, in the app

`cn` 0.5.2 in `apps/qup-web` `dependencies`; not in the catalog, it has one consumer.

- cnfast: abandoned, its author points to `cn`.
- `tailwind-merge` + `clsx`: two dependencies for the same job; kept only for the Tailwind v3 apps elsewhere.
- Own wrapper package: would only re-export.

Owner accepted: young library (0.5), heavier than `tailwind-merge` + `clsx`, slightly behind tailwind-merge 3.7.3.

### `src/cn.ts` is a re-export

`export { cn } from "cn";`. No `createCn`: no prefix, no tokens. An app that adds tokens must declare them there, or `cn` can drop a colour next to a custom font size. Not `src/lib/` (ADR 0009).

### Seven call sites

The four reported, `cardClass` (stays an accessor, returns `cn(...)`, which drops `false` and `""`), and the two lookup attributes.

### One scoped entry in the root config

```text
files: apps/qup-web/**/*.tsx
no-restricted-syntax: error
JSXAttribute[name.name=/^class(Name)?$/] > JSXExpressionContainer > :matches(TemplateLiteral[expressions.length>0], ConditionalExpression, LogicalExpression, BinaryExpression)
```

The message names `cn`. ESLint's own rule needs no plugin; no maintained rule enforces a class helper. Publishing it is `agentic-task-q9bam`.

### Scripts copied from `apps/investlab`

`lint:eslint` and `lint:eslint:fix`, same flags.

## Assumptions

Taken without the owner (autonomous proposal):

1. `scale().item` and `scale().more` use `cn` too. The acceptance criteria list five sites, but the usage rule covers any variable. Output is identical.
2. The requirements go into the existing `qup-web` capability, not a new one.
3. The rule's `files` is `*.tsx` only: JSX lives nowhere else.
4. Version 0.5.2, the latest, older than the workspace's 24 h release age.

Taken during implement:

5. "Screens look unchanged" means identical class tokens per element before and after, on seeded data, for board, guest status, admin queue and admin menu, plus a look at the screenshots. No route renders a cancelled or highlighted card at `screen` scale; the throwaway comparison of 28 combinations covers those.
6. The note on `agentic-task-uy93.6` is a tracker write the workspace instructions authorize agents to make, so it needed no human.
7. `investlab` typecheck and build are checked in the repository's CI mode (`CI=true`, placeholder env): development mode asks 1Password for a token.

## Deviations (implement)

- `.fallowrc.json` declares `apps/qup-web/src/routes/**/*.tsx` as entries. The Claude Code commit gate runs whichever `fallow` is on PATH; below 3.42.0 it has no `solid-start` plugin, so it sees qup-web as unreachable and failed on the new `src/cn.ts`. The pinned 3.42.0 passes without the entry and notes it as redundant: drop it once no gate runs an older `fallow`. Assumption: declaring the real entry points is better than a suppression in `cn.ts`, which the other repositories copy.

## Risks / Trade-offs

- [The lint misses classes from calls, lookups or `classList`] → review covers them.
- [A second `no-restricted-syntax` list for the same files replaces this one] → merge entries.
- [[#500](https://github.com/pabloimrik17/monolab/pull/500) edits `eslint.config.ts` and adds rules] → whichever lands second resolves the conflict and fixes new findings in qup-web.
- [`qup-module-packages` later puts qup-web on the ADR 0009 layout, where `src/cn.ts` matches no category] → that change gives it one; the path is settled here.
- [Branch is behind `develop`, which touched `apps/qup-web/package.json` and the lockfile] → merge `develop` before adding the dependency.
- [Nobody has seen the screens] → browser check during apply.

## Migration Plan

One pull request. Rollback: revert it.
