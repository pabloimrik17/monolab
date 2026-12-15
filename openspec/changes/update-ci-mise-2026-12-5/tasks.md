# Tasks

## 1. CI mise pin and action

- [x] 1.1 In `.github/workflows/ci.yml` (`secrets`, `workflows`), `cve-scan.yml` and `pullfrog.yml`, set `uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0` and `version: 2026.12.5`, installing all tools and caching only downloads. Verify: `git grep -n -E "mise-action@|version: 20" .github/workflows` shows four identical pairs and no `90f833d3` or `2026.11.2`.
- [x] 1.2 Add a step "Check mise.lock against mise.toml" running `mise lock --check` right after the install in the `ci.yml` `workflows` job, with a one-line comment that it runs offline and covers every platform. Verify: `mise lock --check` passes locally, and actionlint and zizmor pass on the edited workflows through the pre-commit hook.

## 2. Lockfile format 5

- [x] 2.1 Run `mise lock --upgrade`. Verify: `git diff mise.lock` changes only `lockfile_version = 3` → `5`, and `mise lock --check` passes. Commit together with group 1, or after it, never before.
- [x] 2.2 Set `min_version = "2026.11.15"` in `mise.toml` and "Install mise 2026.11.15 or newer." in `README.md:94`. Verify: `mise x -- gitleaks version` still runs and `git grep -n "2026.10.0" -- mise.toml README.md` is empty.

## 3. Verification

- [x] 3.1 Push and confirm on the pull request that `secrets`, `workflows` (with the new check step), `cve` (it scans: the PR touches `mise.toml`/`mise.lock`) and `main` pass, and that the install log shows mise 2026.12.5.
- [x] 3.2 Check that Renovate's `mise.lock` updates work on format 5: find which mise Renovate runs for the mise manager (its job log on the Mend developer portal, or the Containerbase mise it installs) and confirm it is 2026.11.15 or newer. If it is older, add `"constraints": {"mise": ">=2026.11.15"}` to `renovate.json` and validate it with the repo's Renovate config validation. Record the result in the pull request.
- [x] 3.3 Confirm the lock check fails as specified: on a scratch commit (not pushed), bump one pin in `mise.toml` without `mise lock` and run `mise lock --check`; expect exit 1 naming the tool. Discard the commit.

## Workflow follow-up

- Close Renovate's `jdx/mise` and `jdx/mise-action` updates if they reopen behind this change.
- Archive the change after merge.
