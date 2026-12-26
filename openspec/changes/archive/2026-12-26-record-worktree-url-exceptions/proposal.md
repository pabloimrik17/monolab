# Proposal

## Why

The `local-dev-urls` spec promises every linked worktree its own URLs. portless 0.19.0 with `worktree.prefix: "branch"` has exceptions, accepted but unrecorded.

## What Changes

- Record them: branches with no usable name get the plain URLs, equal labels and a branch converting to `api` clash, `PORTLESS_PREFIX` overrides the branch.
- Spec only; behavior unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `local-dev-urls`: "Each worktree has its own URLs" states its exceptions.

## Impact

- `openspec/specs/local-dev-urls/spec.md`, on archive.
