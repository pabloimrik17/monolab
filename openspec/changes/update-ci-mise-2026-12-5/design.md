# Design

## Context

See proposal.md for why. Current state on `develop` (1635e239):

- Four `jdx/mise-action@90f833d396d0cc3674b631d2d225e306476c303a # v5.2.10` steps with `version: 2026.11.2`: `ci.yml` jobs `secrets` (`install_args: gitleaks`) and `workflows` (`install_args: zizmor aqua:rhysd/actionlint shellcheck`), `cve-scan.yml` (all tools) and `pullfrog.yml` (`install_args: gitleaks`). None sets `cache`, so the action's cache is on.
- `mise.toml`: `min_version = "2026.10.0"`, five tools, `lockfile_platforms = ["linux-x64", "macos-arm64", "macos-x64"]`. `mise.lock`: `lockfile_version = 3`.
- Both Macs run mise 2026.12.5 (agentic-task-3x6d.23 closed 2026-12-09). The same move in dotfiles is pabloimrik17/dotfiles#314, archived in #315.
- Lockfile readers: mise 2026.10.x reads up to format 3, 2026.11.1–11.14 up to 4, 2026.11.15 and later up to 5. A rewrite keeps a lock's format; only `mise lock --upgrade` raises it.

## Goals / Non-Goals

**Goals:** one mise version in CI equal to the host freeze; a lock check on every CI run; format 5 with the matching `min_version`.

**Non-Goals:** the v5.5.0 `min_version` and v5.6.0 `cache_tasks` inputs; any change to `lint-staged.config.ts` or the tool versions in `mise.toml`; a test that holds the CI pins equal to the host freeze (dotfiles has one because it owns the freeze).

## Decisions

1. **CI pins mise 2026.12.5 and mise-action v5.6.0** (`138657d3802327733c2c415677eb495ff96a46ca`, read from the `v5.6.0` tag). Same version as the hosts, so CI and hooks resolve the lock the same way. v5.4.0 runs the verified mise by absolute path ahead of the shims directory; v5.3.0, v5.5.0 and v5.6.0 add only inputs we do not use. Alternative: v5.4.0, the smallest fixing release; rejected because Renovate would propose v5.6.0 next anyway.
2. **Cache only verified downloads.** Disable the action cache and key `~/.cache/mise/downloads-cas` by OS, architecture and the lock hash. Each job installs all tools in locked mode. Hooks install before they check the lock: `mise install` trusts `mise.toml` on a fresh clone and `mise lock --check` does not, so checking first stops the first commit. Installing first is safe because `tool_config.locked` makes it fail on a tool the lock lacks, installed or not; the check then covers the other platforms. Gitleaks runs from the path `mise which` returns, because in locked mode `mise x` only warns about a tool the lock lacks and runs a same-named binary on `PATH`.
3. **`mise lock --check` runs in the `ci.yml` `workflows` job and in `cve-scan.yml`, right after the install.** That job has no `if:` and runs on every pull request and push, so one step covers every change to `mise.toml` or `mise.lock`. Checked locally on mise 2026.12.5: it exits 1 with "the lockfile does not exist" when `mise.lock` is missing, and with "gitleaks@8.30.2 is not in the lockfile" after a pin bump, so `ci.yml` needs no separate "require mise.lock" step (dotfiles has one only because its check came later). The locked install alone notices only a missing linux-x64 entry. `cve-scan.yml` checks the lock itself because it also runs daily and by hand, without the `workflows` job; there a `test -f mise.lock` step also stops a missing lock before anything is installed. Alternative: a step in every mise job; rejected as duplicate work.
4. **Upgrade the lock in the same commit as the CI pins, or after.** Never before: CI on 2026.11.2 refuses format 5. Checked on a copy of `mise.toml` and `mise.lock` with mise 2026.12.5: `mise lock --upgrade` changes only the line `lockfile_version = 3` → `5`, and `mise lock --check` passes on the result (15 platform entries).
5. **`min_version = "2026.11.15"` is the format floor, not the freeze version.** It does not move with each brew cycle. README.md:94 follows it.
6. **Renovate.** The Dependency Dashboard (#7) lists `jdx/mise 2026.11.2` in every workflow, so Renovate does track the `version:` input and the "Renovate SHALL bump that pinned version" requirement stays. Renovate's mise manager runs `mise lock` in safe mode (needs mise 2026.7.12+) with a mise Containerbase installs, chosen by `constraints.mise` when set; monolab sets none. A rewrite keeps format 5, so Renovate's updates keep working if its mise is 2026.11.15 or newer. No Renovate pull request has touched `mise.lock` yet, so the implement stage verifies this (task 3.2). If Renovate's mise turns out older, `mise lock --check` fails that pull request loudly instead of merging a stale lock, and the fix is `"constraints": {"mise": ">=2026.11.15"}` in `renovate.json` (a constraint, not a package rule).

## Assumptions (AFK, no human asked)

- A1. The freeze is still 2026.12.5 (the hosts' mise reports 2026.12.5 on 2026-12-11).
- A2. CI caches only mise downloads (decision 2).
- A3. Check steps in `workflows` and `cve-scan.yml` are enough (decision 3).
- A4. "Check that Renovate's mise.lock updates keep working" is met by a documented check during implement plus the `--check` fallback, not by waiting for a real Renovate mise pull request.
- A5. `openspec/changes/add-workflow-lint-and-audit/design.md` still quotes v5.2.10, 2026.11.2 and 2026.10.0. It is another change's history and is left as is.
- A6. Task 3.2 is met by reading Renovate's source instead of a job log (the Mend portal needs a login): with no `constraints.mise`, `resolveConstraint` in `lib/util/exec/containerbase.ts` installs the newest stable `jdx/mise` GitHub release, and the mise manager reads no `min_version` from `mise.toml`. That release is past 2026.11.15, so no `constraints.mise` is added; `mise lock --check` stays the fallback.

## Implementation deviations

- D1. Task 3.3 ran the failing check on a scratch copy of `mise.toml` and `mise.lock` (gitleaks bumped to 8.30.2) instead of a scratch commit: same check, nothing to discard on the branch. Result: exit 1, "gitleaks@8.30.2 is not in the lockfile".

## Risks / Trade-offs

- [Renovate moves CI's mise ahead of the host freeze] → harmless for the lock: a rewrite keeps format 5 and the 14-day release age holds new releases back. The freeze is enforced on hosts, not in CI.
- [Renovate's mise is older than 2026.11.15] → the lock update fails or is skipped; `mise lock --check` fails the pull request; fix per decision 6.
- [A developer on mise < 2026.11.15] → `min_version` stops mise with the version to install; only two known hosts, both on 2026.12.5.
- [A cache restored by v5.2.10 under the new version] → v5.4.0+ runs the mise it verified by absolute path, whatever the restored cache holds.

## Migration Plan

One pull request: CI pins and action bump, check step, lock upgrade, `min_version`, README. Merge once CI is green. Rollback: revert the pull request; 2026.12.5 hosts read format 3 too.
