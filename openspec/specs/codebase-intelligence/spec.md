# codebase-intelligence Specification

## Purpose
fallow, pinned and free-only, keeps dead code at zero across the workspace and gates pull requests with a changed-code audit, alongside an unchanged knip.

## Requirements

### Requirement: fallow SHALL be installed pinned and free-only

The repo SHALL declare `fallow` as an exact-pinned root devDependency. Only free static-layer commands are permitted anywhere in scripts, hooks, CI, and docs: `fallow license`, `fallow coverage`, and continuous `--runtime-coverage` usage SHALL NOT appear.

#### Scenario: Free-only enforcement

- **WHEN** repo scripts, `.husky/`, `lint-staged.config.ts`, and `.github/workflows/` are grepped for `fallow license`, `fallow coverage`, `--runtime-coverage`
- **THEN** there are zero matches

### Requirement: Root config SHALL encode triage results

`.fallowrc.json` (JSONC, with `$schema`) SHALL exist at the workspace root declaring at minimum: `**/*.test-d.ts` entries, agent-tooling `ignorePatterns` (`.opencode/**`, `.agents/**`, `.claude/**`, `.codex/**`, `.junie/**`, `claude-plugins/**`), `publicPackages` (`@m0n0lab/qup-domain`, `@m0n0lab/solid-clean`, `@m0n0lab/react-clean`), and `rules: { "require-suppression-reason": "warn" }`. The config SHALL NOT keep entries that fallow reports as redundant or unmatched.

#### Scenario: Config resolves

- **WHEN** `pnpm exec fallow config` runs at repo root
- **THEN** it reports `.fallowrc.json` as the loaded config with the keys above resolved

### Requirement: Root config SHALL list the dependencies fallow misses

The root `.fallowrc.json` SHALL also declare tool-loaded `ignoreDependencies` that fallow does not detect on its own (stryker plugins, `tslib`) and deliberate dependency keeps as global `ignoreDependencies` entries with scope intent documented in JSONC comments (`pg` — used only in `*-data`; `@kobalte/core` — qup-web keep; fallow has no per-workspace ignore scoping).

#### Scenario: Kept dependency documented

- **WHEN** a dependency that only one workspace uses is kept on purpose
- **THEN** it is a global `ignoreDependencies` entry and a JSONC comment documents its scope

### Requirement: Root config SHALL leave qup-web entries to the solid-start plugin

qup-web SolidStart entries SHALL come from fallow's `solid-start` plugin (fallow ≥ 3.42.0), not from hand-listed `entry` globs, and `src/server/**` SHALL stay out of the entries so dead `"use server"` endpoints remain detectable.

#### Scenario: Dead server endpoint

- **WHEN** a `"use server"` endpoint under `src/server/**` of qup-web has no consumer
- **THEN** no entry hides it, so fallow can detect it

### Requirement: Dead-code SHALL be zero and gated

After debt cleanup and suppressions, `pnpm run lint:fallow` (root script running fallow dead-code with `--fail-on-issues`) SHALL exit 0, and this SHALL be enforced in CI on push. Deferred debt SHALL use inline `// fallow-ignore-*` suppressions with a `-- <reason>` trailer, never a committed baseline file.

#### Scenario: Clean gate

- **WHEN** `pnpm run lint:fallow` runs at repo root
- **THEN** exit code is 0 with zero unsuppressed dead-code issues

#### Scenario: Suppression without reason is flagged

- **WHEN** a `// fallow-ignore-next-line` comment lacks a `-- <reason>` trailer
- **THEN** fallow reports `missing-suppression-reason` at warn severity

#### Scenario: Stale suppression is flagged

- **WHEN** a suppressed issue no longer occurs (e.g. an investlab enum member gains production usage)
- **THEN** fallow reports a `stale-suppressions` finding

### Requirement: PRs SHALL get a changed-code audit gate

`ci.yml` SHALL run the `fallow-rs/fallow` GitHub Action (SHA-pinned with `# vX.Y.Z` comment, per `ci-github-actions-pinning`) on pull requests with `command: audit` and default `gate: new-only`, posting a sticky PR comment. The gate SHALL fail only on findings introduced by the changeset.

#### Scenario: New finding fails PR

- **WHEN** a PR introduces a new unused export
- **THEN** the audit verdict is `fail` and the job exits non-zero

#### Scenario: Pre-existing finding does not block

- **WHEN** a PR touches a file containing a pre-existing suppressed/deferred finding without adding new issues
- **THEN** the audit verdict is `pass`

### Requirement: knip SHALL continue running unchanged

fallow adoption SHALL NOT remove or reconfigure knip (`knip.config.ts`, `lint:knip` scripts, lint-staged, CI steps, MCP server). Both tools coexist.

#### Scenario: knip untouched

- **WHEN** the change is implemented
- **THEN** `git diff` shows no modifications to `knip.config.ts` or `lint:knip` wiring, and `pnpm run lint:knip` still passes
