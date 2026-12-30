# Spec Delta

## Purpose

Defines which branch names, commit messages and pull request titles the repository accepts, and where each one is checked, so release automation and the history on `develop` can rely on them.

## ADDED Requirements

### Requirement: Branch names follow one pattern

`validate-branch-name.config.cjs` SHALL hold the only branch-name pattern, used by the pre-commit hook and by CI. It SHALL accept the long-lived branches, the working prefixes (`feature/`, `bugfix/`, `fix/`, `hotfix/`, `release/`) and the branches automation creates (`renovate/`, `backmerge/`, `release-please--branches--`, and `revert-<number>-` of GitHub's Revert button).

#### Scenario: Automation branches

- **WHEN** `validate-branch-name --test` runs on `backmerge/main-e4cf938`, `renovate/pg-8.x`, `release-please--branches--main` and `revert-600-fix/y`
- **THEN** it accepts all four

#### Scenario: Unknown prefix

- **WHEN** it runs on `my-change`
- **THEN** it exits non-zero

### Requirement: CI checks the branch name of a pull request

On every pull request, CI SHALL check the head branch's name against that pattern in a job `main` depends on. The name is untrusted text, so it SHALL reach the script through an environment variable.

#### Scenario: Invalid branch name

- **WHEN** a pull request is opened from `my-change`
- **THEN** the `lint` job and `main` fail

#### Scenario: Release pull request

- **WHEN** a pull request goes from `develop` to `main`
- **THEN** the branch-name check passes

### Requirement: CI checks the commits of a pull request

On a pull request, CI SHALL run commitlint, with the configuration the `commit-msg` hook uses, over the commits its head has and its base branch does not. Pull requests from `develop` to `main`, and from `backmerge/*` to `develop`, SHALL be exempt when the head branch is in this repository: their commits are already on a protected branch.

#### Scenario: Non-conventional commit

- **WHEN** a pull request has a commit whose message is `fixed stuff`
- **THEN** the `lint` job and `main` fail, and the log names the commit's message and the broken rule

#### Scenario: Old commits of the base branch

- **WHEN** a branch merges in `develop`, which holds commits that break commitlint
- **THEN** those commits are not checked

#### Scenario: Back-merge pull request

- **WHEN** a `backmerge/*` pull request brings the commit `develop (#470)` from `main` to `develop`
- **THEN** the commit check is skipped and `main` can pass

### Requirement: CI checks the title of a pull request

CI SHALL run commitlint over the pull request's current title with ` (#<number>)` appended, as a squash merge writes it. A re-run SHALL read the title again. Pull requests from this repository's `develop` to `main` SHALL be exempt, because they land as a merge commit.

#### Scenario: Non-conventional title

- **WHEN** a pull request to `develop` is titled `Fix the hooks`
- **THEN** the `lint` job and `main` fail

#### Scenario: Title too long once squashed

- **WHEN** a title has 96 characters and the pull request number adds 7
- **THEN** the check fails, because the squashed header would pass 100 characters

#### Scenario: Title corrected

- **WHEN** the author corrects the title and re-runs the failed job, without a new commit
- **THEN** the check reads the corrected title and passes
