# Proposal

## Why

The two `*.test-d.ts` files of `packages/investlab-core` run in no Vitest project, against the test policy (`openspec/specs/test-policy/spec.md`); only `typecheck` checks them. The pilot of Vitest lint coverage (beads:WebstormProjects-curt.1) also has to leave its method and rollout rule where the dependent tasks can follow them.

## What Changes

- `packages/investlab-core`: `unit` and `types` Vitest projects; `test:types` scripts; `test:unit*` scripts limited to `unit`.
- Tracker only, no repository file: the epic `WebstormProjects-curt` records the one-off audit and the rollout rule; the rollout tasks, `curt.6`, `agentic-task-uy93.6` and `agentic-task-uy93.10` are updated to match.

Out of scope: a CI check or permanent audit script, ESLint rule or file pattern changes, lint scripts for packages that lack one, code in other repositories.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. `test-policy` already requires the `types` project and script names; this change makes the package comply (`skip_specs: true`).

## Impact

- `packages/investlab-core/vitest.config.ts` and `package.json`. No exports, dependencies or public API change.
- CI: `test:coverage` of the package also runs its type tests.
- Tracker: epic and dependent tasks.
