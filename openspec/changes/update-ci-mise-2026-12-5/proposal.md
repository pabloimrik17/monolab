# Proposal

## Why

monolab's CI installs mise 2026.11.2 through `jdx/mise-action` v5.2.10 with the action cache on, and `mise.lock` is in lockfile format 3. Both Macs now run mise 2026.12.5, frozen there by the brew cycle's group 10 (agentic-task-3x6d.23, pabloimrik17/dotfiles#314). mise-action v5.4.0 makes the action and later steps run the mise binary it verified instead of one a restored cache put in the shims directory, which matters most here because monolab keeps the cache on. mise 2026.11.10 adds an offline `mise lock --check`, and format 5 needs mise 2026.11.15. Task: beads:agentic-task-wkzv.

## What Changes

- Every `jdx/mise-action` step (`ci.yml` `secrets` and `workflows` jobs, `cve-scan.yml`, `pullfrog.yml`) moves to v5.6.0, pinned by SHA, with `version: 2026.12.5`.
- CI runs `mise lock --check` after the install in the `workflows` job. It fails a pull request whose `mise.toml` pins a version `mise.lock` lacks on any of the three platforms, or that has no `mise.lock`.
- `mise.lock` is rewritten in lockfile format 5 with `mise lock --upgrade`; locked versions and checksums stay as they are.
- `mise.toml` raises `min_version` from 2026.10.0 to 2026.11.15. **BREAKING** for a developer on mise older than 2026.11.15: mise stops and names the minimum version. Both Macs already run 2026.12.5.
- `README.md` asks for mise 2026.11.15 or newer.
- The implement stage checks that Renovate's `mise.lock` updates keep working on format 5.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `developer-toolchain`: the minimum mise version and the lockfile format it guards change; CI installs the same pinned mise in every job and checks `mise.lock` against `mise.toml` on every pull request.

## Impact

- `.github/workflows/ci.yml`, `.github/workflows/cve-scan.yml`, `.github/workflows/pullfrog.yml`. `ci.yml` is an Nx shared global, so the pull request runs every CI task.
- `mise.toml`, `mise.lock`, `README.md`.
- The CVE gate scans on this pull request, since it changes `mise.toml`, `mise.lock` and `cve-scan.yml`.
- Renovate's open updates for `jdx/mise` and `jdx/mise-action` (Dependency Dashboard #7) are superseded.
- Git hooks check the lock, install the pinned tools and run the Gitleaks binary selected by mise. CI caches only the downloads.
