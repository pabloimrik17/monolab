# Design

## Context

See proposal.md for why. Current state:

- qup-api builds with tsdown to `dist/index.mjs`. Its tsdown config never bundles `@m0n0lab/*`, `hono`, `inversify`, `neverthrow`, `drizzle-orm` or `pg`, so the Image needs a real `node_modules`.
- Its workspace dependencies (`qup-domain`, `qup-data`, `qup-shared`) resolve through `./dist/index.js`. `dist` is gitignored, and only `qup-shared` has a `files` field.
- `drizzle-kit` is a devDependency of `qup-data`. Migrations run through `qup-data`'s `db:migrate` script, reading `DATABASE_URL`.
- The root `package.json` pins Node through `devEngines.runtime` with `onFail: download`, and pnpm through `packageManager`. A Node or pnpm in the Image that differs from those pins makes pnpm download a runtime or itself, which fails an offline install.
- Renovate extends `config:best-practices`, which includes `group:nodeJs`: the `node` Docker image, `.nvmrc` and `engines.node` already share one pull request. Renovate's dockerfile manager reads `COPY --from=<image>` references, so the pnpm image is picked up too. Nothing groups it with `packageManager` yet.
- The existing `apps/qup-api/docker-compose.yml` already runs postgres (digest-pinned, with a healthcheck) and an `api` service that expects the missing Dockerfile.
- Parent definition (beads `agentic-task-6c2p.67`): debian slim Node base, pnpm from its official image, `pnpm deploy`, Compose Watch, the migrate service, a `docker:build` script and no `@nx/docker`.

## Goals / Non-Goals

**Goals:**

- A layout the other four apps copy with only names and commands changed: Dockerfile stages, compose shape, `docker:build` script, and the `.dockerignore` and Nx defaults they share.

**Non-Goals:**

- Faster Image builds through a filtered install or a remote BuildKit cache. Measure first, in a later task.
- Running hadolint or trivy. Their pilots consume this Dockerfile and Image.

## Decisions

### Dockerfile stages: `base`, `build`, `dev`, `prod` (last)

- **`base`:** `node:26.13.1-trixie-slim@sha256:…`, plus `COPY --from=ghcr.io/pnpm/pnpm:12.21.0@sha256:…` of the pnpm binary onto the `PATH`, and `WORKDIR /repo`.
- **`build`** (from `base`):
    1. `pnpm fetch` on `pnpm-lock.yaml`, `pnpm-workspace.yaml`, the root `package.json` and `patches/`, with a BuildKit cache mount on the pnpm store.
    2. Copy the context.
    3. `pnpm install --offline --frozen-lockfile`.
    4. `pnpm nx run @m0n0lab/qup-api:build`.
    5. `pnpm deploy --filter @m0n0lab/qup-api --prod --prefer-offline --store-dir /pnpm/store /deploy`, in its own `RUN` under the same pnpm store cache mount (not `--offline`, see the Deviation below).
- **`dev`** (from `build`): runs `pnpm --filter @m0n0lab/qup-api dev` (`tsx watch`) as `node`, and owns the directories Compose Watch syncs into. It does not use `nx run …:dev`, because that target would also run `dev:migrate`, which is the `migrate` service's job.
- **`prod`** (from `node:…-slim` again, not `base`, so it has no pnpm): `COPY --from=build --chown=node:node /deploy`, `NODE_ENV=production`, `USER node` and `CMD ["node", "dist/index.mjs"]`.

`prod` is the last stage, so a build without `--target` gives the production Image, and hadolint's last-user check sees `node`.

Alternatives: a shared root Dockerfile, or separate dev files. Both were rejected in the parent grill.

### Install the whole workspace inside the build stage

Nx needs the root dev dependencies, and its TypeScript plugin reads every project's `tsconfig`. A whole-workspace install from the fetched store is the pnpm Docker guide's recipe and the least to get wrong. A filtered install (`--filter @m0n0lab/qup-api...` plus the root) is a later optimisation.

### Nx inside Docker runs isolated

The build stage sets `NX_DAEMON=false` and `NX_NO_CLOUD=true`, and receives no build arguments or secrets. With no `CODECOV_TOKEN`, the codecov bundler plugin stays inactive.

`build` also runs `typecheck` and `^build` through `targetDefaults`. That costs time but proves the same build CI runs.

### `files` fields make `pnpm deploy` copy `dist`

`pnpm deploy` copies each package by its publish file list, and `dist` is gitignored. qup-api, qup-domain and qup-data gain `"files": ["dist"]`, matching qup-shared's existing field. qup-api's `package.json` is always included, and `dist/index.mjs` is what `start` runs.

Alternative: copying `dist` folders by hand after the deploy. That is brittle and drifts as dependencies change.

### Root `.dockerignore` is a denylist

It excludes:

- `.git`, `.nx`, `**/node_modules`.
- `**/dist`, `**/out-tsc`, `**/coverage`, `**/reports`, `**/html`, `**/test-results*.xml`, `**/*.tsbuildinfo`.
- Editor and agent folders.
- `**/.env` and `**/.env.*`, re-including `!**/.env.example` and `!**/.env.schema`. investlab's varlock schema is a committed template.

An allowlist would have to list every project's `package.json` and `tsconfig` so the Nx graph and the install still work, and every new package would break it.

### `docker:build`: script per app, Nx defaults shared in `nx.json`

`apps/qup-api/package.json`:

```text
"docker:build": "docker build -f Dockerfile --target dev -t m0n0lab/qup-api:dev ../.. && docker build -f Dockerfile --target prod -t m0n0lab/qup-api:prod ../.."
```

The second build reuses the first one's `build` stage.

`nx.json` `targetDefaults["docker:build"]` sets the shared Nx configuration:

- `cache: true`, with no `outputs`.
- `inputs`: `default`, `^production`, `{workspaceRoot}/.dockerignore`, `{workspaceRoot}/pnpm-workspace.yaml` and `{workspaceRoot}/patches/**/*`. The lockfile and root `package.json` come in through `sharedGlobals`.
- No `dependsOn`, because the build runs inside Docker.

The other apps then add only the script.

This deviates from the parent's "Nx inputs and cache in project.json". `project.json` would repeat the same block five times, while `targetDefaults` is where this repository already shares target config. Keeping Nx config out of `package.json` is unaffected.

If knip reports `docker` as an unlisted binary, it is added to the knip config's `ignoreBinaries`.

### CI: a step in the build job

After "Execute build checks", one step runs `docker:build`, mirroring the job's other targets: `nx affected -t docker:build` on pull requests and `nx run-many -t docker:build` on pushes. The Nx cache makes push runs rebuild only changed Images.

The GitHub-hosted runner ships Docker with BuildKit. The step gets no secrets, no registry login and no push.

Alternative: a separate `docker` job. That would run in parallel, but it means another checkout and install, and another entry in `main`'s needs. That is worth it only if the build job becomes the bottleneck.

### Compose: one file, a `migrate` service and a prod overlay

`docker-compose.yml`:

- **`postgres`:** unchanged.
- **`migrate`:**
    - Built from `target: build`.
    - Command: `pnpm --filter @m0n0lab/qup-data db:migrate`.
    - `DATABASE_URL` points at `postgres`.
    - Waits for `postgres: service_healthy`.
    - `restart: "no"`.
- **`api`:**
    - `target: dev` and `image: m0n0lab/qup-api:dev`.
    - Waits for `migrate: service_completed_successfully`.
    - Same environment as today, with `API_ADMIN_PIN` still required.
    - `develop.watch` rules:
        - `sync` of `./src` to `/repo/apps/qup-api/src`, where `tsx watch` reloads.
        - `rebuild` on `../../packages/qup-domain/src`, `../../packages/qup-data/src` and `../../packages/qup-shared/src`.
        - `rebuild` on `./package.json`, those packages' `package.json` files and `../../pnpm-lock.yaml`.

`compose.prod.yaml` sets the api service's `build.target: prod` and `image: m0n0lab/qup-api:prod`, and `develop: !reset null`, so `--watch` cannot sync into a production container.

Development starts with `docker compose up --watch`. Compose has no file setting that turns watch on, so the task's acceptance wording "`docker compose up`" becomes `up --watch`.

Rebuilding on a dependency's source change is slower than a sync, but correct: tsx reads those packages from their `dist`.

### Renovate: one package rule for pnpm

`renovate.json` gains:

```text
{ "matchPackageNames": ["pnpm", "ghcr.io/pnpm/pnpm"], "groupName": "pnpm" }
```

Node needs no rule (`group:nodeJs`). Digest-only refreshes of either image keep Renovate's own digest grouping.

### Deviation: cache requirement wording narrowed to the workspace

The proposal's requirement said every cacheable target declares outputs for everything it writes. The requirement contradicted its own new scenario: `docker:build` writes its Image to the Docker daemon, outside the workspace, and declares no outputs. Left as written, the contradiction would land in the live spec at archive. The owner approved fixing it. The requirement now says outputs cover what a target writes inside the workspace, and a target with only outside effects declares none.

### Deviation: deploy runs under the store cache mount, not offline

The design had `pnpm deploy --prod` as a plain build-stage step. The Dockerfile runs it in its own `RUN` under the pnpm store cache mount with `--prefer-offline --store-dir /pnpm/store`, not `--offline`. BuildKit can empty the store mount while the fetch layer stays cached, and then `deploy --offline` fails with `ERR_PNPM_NO_OFFLINE_TARBALL`. `install --offline` still passes in that state, because fetch left the packages in `node_modules`, but `deploy` reads the store.

## Risks / Trade-offs

- [Docker was not running on the machine used for the grill] → CI's `docker:build` proves the build. The owner tries the dev loop and the prod overlay locally before the task closes (HITL).
- [A cached `docker:build` leaves no Image in the daemon] → the trivy pilot has to build without the cache, or add its own target that depends on a fresh build. That is stated in the ci-task-caching delta.
- [Whole-workspace install makes the build stage slow and large] → locally the BuildKit store cache mount speeds it up, and in CI the Nx cache skips unchanged Images. The `prod` Image does not carry it.
- [The pnpm image's internal layout (binary path) may change between versions] → the `COPY --from` path is checked when Renovate bumps it, and a broken path fails `docker:build` in that pull request's CI.
- [`files` fields could hide a runtime file a package reads outside `dist`] → none of the three packages reads one today. qup-data's migrations run from the build stage, not from `prod`.
- [Compose Watch needs a recent Compose] → `up --watch` needs Compose 2.24.7 or later. `.env.example` notes the command.
