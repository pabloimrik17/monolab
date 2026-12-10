## ADDED Requirements

### Requirement: Pre-commit SHALL run Nx without git's repository-local environment

Each Nx command that `lint-staged.config.ts` runs SHALL start without the variables `git rev-parse --local-env-vars` lists (among them `GIT_INDEX_FILE` and `GIT_DIR`). Nx and its daemon can then never write the commit's index through a git subprocess of their own. Hook steps that are not Nx commands SHALL keep the environment git gives the hook.

#### Scenario: Commit in a linked worktree while Nx clones its AI config

- **GIVEN** a linked worktree, no Nx daemon running for it, and no current copy of Nx's AI-config clone cache
- **WHEN** a commit stages a file that the hook's `nx affected` step covers
- **THEN** the commit succeeds, or fails only on a real lint finding
- **AND** afterwards `git ls-files` lists the repository's own files, and `git status` runs without error

#### Scenario: Partial commit keeps its temporary index

- **WHEN** a commit is made with `git commit -a` or `git commit <paths>`, so git points `GIT_INDEX_FILE` at a temporary index
- **THEN** the committed tree holds the staged content of the hook's fixers, the same as before this change
