# Tasks

## 1. Shared build pieces

- [x] 1.1 Add the root `.dockerignore` (design: denylist) and verify with `docker build` of a throwaway `FROM scratch` / `COPY . /ctx` stage, or `docker buildx build --progress=plain`, that no `.env`, `node_modules`, `dist` or `.git` reaches the context while `.env.example` does
- [x] 1.2 Add `"files": ["dist"]` to `apps/qup-api`, `packages/qup-domain` and `packages/qup-data` `package.json`; verify `pnpm nx run-many -t build lint:publint -p @m0n0lab/qup-domain @m0n0lab/qup-data @m0n0lab/qup-api` passes and `pnpm --filter @m0n0lab/qup-api deploy --prod <tmp>` yields `dist` in qup-api and in each `node_modules/@m0n0lab/*` (no export change, so no attw run)
- [x] 1.3 Add `targetDefaults["docker:build"]` to `nx.json` (cache, inputs per design, no outputs, no dependsOn); verify `NX_DAEMON=false pnpm nx show project @m0n0lab/qup-api --json` shows them once the script exists

## 2. qup-api Image

- [x] 2.1 Write `apps/qup-api/Dockerfile` with stages `base`, `build`, `dev`, `prod` (last), Node and pnpm images pinned by tag and digest (look up current digests with `docker buildx imagetools inspect`); verify `docker build -f apps/qup-api/Dockerfile .` succeeds at the repository root
- [x] 2.2 Add the `docker:build` script to `apps/qup-api/package.json`; verify `pnpm nx run @m0n0lab/qup-api:docker:build` builds and tags `m0n0lab/qup-api:dev` and `m0n0lab/qup-api:prod`, and a second run is read from the Nx cache
- [x] 2.3 Verify the `prod` Image against the app-images spec: `docker run --rm m0n0lab/qup-api:prod id -un` prints `node`; `which pnpm` finds nothing; no `drizzle-kit` and no `.env` in the filesystem (`docker run --rm --entrypoint sh m0n0lab/qup-api:prod -c 'ls node_modules/.pnpm | grep drizzle-kit; find / -name .env 2>/dev/null'` prints nothing)
- [x] 2.4 If the pre-commit knip run flags `docker` as an unlisted binary, add it to `ignoreBinaries` in `knip.config.ts`; verify `pnpm run lint:knip` passes

## 3. qup Stack

- [x] 3.1 Extend `apps/qup-api/docker-compose.yml` with the `migrate` service, the api's `dev` target, `depends_on` order and `develop.watch` rules (design); verify `docker compose config` in `apps/qup-api` renders without errors
- [x] 3.2 Add `apps/qup-api/compose.prod.yaml` (prod target, prod tag, `develop: !reset null`); verify `docker compose -f docker-compose.yml -f compose.prod.yaml config` shows `target: prod` and no `develop` key
- [x] 3.3 Note in `apps/qup-api/.env.example` how to start the Stack (`docker compose up --watch`, and the prod overlay); verify `pnpm run lint:markdownlint` and oxfmt stay green
- [x] 3.4 Verify the dev loop: `docker compose up --watch` starts postgres, `migrate` exits 0, `curl localhost:3001` answers; an edit under `apps/qup-api/src` reloads without a rebuild; an edit under `packages/qup-domain/src` rebuilds the api; a second `up` re-runs `migrate` as a no-op
- [x] 3.5 Verify production mode: `docker compose -f docker-compose.yml -f compose.prod.yaml up` serves qup-api as user `node`; a deliberately failing migration (wrong `DATABASE_URL` for `migrate` only) keeps the api from starting

## 4. CI and Renovate

- [x] 4.1 Add the `docker:build` step to the build job in `.github/workflows/ci.yml` (affected on pull requests, run-many on pushes, no secrets, no login, no push); verify actionlint and zizmor pass in pre-commit and the pull request's build job builds the qup-api Image
- [ ] 4.2 Add the `pnpm` group rule to `renovate.json`; verify the renovate-config-validator workflow passes, and after merge check the Dependency Dashboard lists `node` (Docker) under the Node.js group and `ghcr.io/pnpm/pnpm` under `pnpm`

## 5. Integration

- [x] 5.1 Run the pre-push gate on the final HEAD (`pnpm nx affected -t build typecheck test docker:build` with the Nx cache) and confirm CI's `main` check is green
- [ ] 5.2 The owner runs 3.4 and 3.5 on their machine and confirms the dev loop (HITL)

## Workflow follow-up

- Unblock beads `agentic-task-6c2p.80` (hadolint) and `agentic-task-6c2p.93` (trivy) when the task closes; tell the trivy pilot a cached `docker:build` leaves no local Image.
- Archive the change after review.
