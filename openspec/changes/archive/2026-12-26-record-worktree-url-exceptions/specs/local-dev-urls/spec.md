# Spec Delta

## MODIFIED Requirements

### Requirement: Each worktree has its own URLs

In a linked worktree, each app's URL SHALL carry the whole branch name, converted to a hostname label, in front of its name (a prefix over 63 characters is cut and ends in a short hash), with no per-worktree configuration. The main checkout SHALL use the plain URLs, as SHALL a detached HEAD, `main`, `master` and a name that converts to nothing. `PORTLESS_PREFIX`, when set, SHALL replace the branch in any checkout. Ports SHALL be assigned automatically.

#### Scenario: Same product in three checkouts

- **WHEN** the same product runs at the same time in the main checkout and in two linked worktrees whose branches convert to different labels, none of them to `api` or to the plain URLs, with `PORTLESS_PREFIX` unset
- **THEN** the three instances are reachable at three different URLs
- **AND** no port or hostname clashes

#### Scenario: Worktree created with plain git

- **WHEN** a worktree on branch `feature/new-form` was created with `git worktree add`, without Worktrunk
- **THEN** its investlab web is served at `https://feature-new-form.investlab.localhost`

#### Scenario: No usable branch name

- **WHEN** `PORTLESS_PREFIX` is unset and a linked worktree is on a detached HEAD, on `main` or `master`, or on a branch that converts to nothing
- **THEN** its apps take the plain URLs, the same as the main checkout's

#### Scenario: Branches with the same label

- **WHEN** two worktrees are on branches that convert to the same label, such as `fix/a-b` and `fix/a/b`
- **THEN** they share the same URLs
- **AND** an app fails to start while the other worktree serves its URL

#### Scenario: Branch that converts to `api`

- **WHEN** a linked worktree is on a branch that converts to `api`
- **THEN** its investlab web takes `api.investlab.localhost`, the hostname of the main checkout's API
- **AND** its qup web takes `api.qup.localhost` likewise

#### Scenario: Prefix override

- **WHEN** a developer starts an app with `PORTLESS_PREFIX` set, in any checkout
- **THEN** its URL carries that value, converted and cut like a branch name, instead of the branch
- **AND** a value that converts to nothing gives the plain URL
