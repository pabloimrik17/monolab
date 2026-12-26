# Proposal

## Why

monolab's dev servers are reached at `localhost:<port>`. The ports have to be remembered, and the fixed API ports (3001, 3002) stop the same product from running in two worktrees at once. portless gives each app a stable HTTPS URL per worktree. monolab is also the pilot for the fleet (epic WebstormProjects-vgd30), so what it finds feeds the convention (WebstormProjects-bula2) and onboarding (WebstormProjects-6khyw) tasks.

## What Changes

- Add `portless` 0.19.0 as an exact root dev dependency. Renovate updates it.
- Each app's `dev` script is the command it ran before, prefixed with `portless run`. Nx still runs `dev`, so dependencies are still built first.
- Each app gets its own `portless.json` with its product name:

    | App                  | URL                                |
    | -------------------- | ---------------------------------- |
    | `apps/investlab`     | `https://investlab.localhost`      |
    | `apps/investlab-api` | `https://api.investlab.localhost`  |
    | `apps/qup-web`       | `https://qup.localhost`            |
    | `apps/qup-api`       | `https://api.qup.localhost`        |
    | `apps/green-beard`   | `https://green-beard.localhost`    |

- A linked worktree serves the same URLs with its whole branch name in front. A root `portless.json` sets that (`worktree.prefix: "branch"`).
- investlab and qup-web get the URL of their own worktree's API at startup. qup-web also passes it to the browser, which opens the order event stream directly against the API.
- qup-web's hot-reload socket is configured to work from an HTTPS page.
- `PORTLESS=0` runs everything as today: plain ports, no proxy.
- Add `.config/wt.toml` with the alias `wt urls`, which lists the active URLs.
- README: setup, upgrade, running without the proxy, and rollback.
- The pilot's findings go as comments on WebstormProjects-bula2 and WebstormProjects-6khyw.

### Changes to the task's definition

Reading portless 0.19.0 and the apps' dev servers showed that the definition needs these corrections. Reasons are in [design.md](design.md).

- One `portless.json` per app for the names, instead of one at the root. The root one holds only the worktree option.
- The worktree prefix is the whole branch name, not portless's default.
- The browser also needs the API's URL in qup-web, not only its server.
- qup-web needs a hot-reload setting.
- The service must be reinstalled after a Node upgrade too, not only after a portless upgrade.

## Capabilities

### New Capabilities

- `local-dev-urls`: the URLs the apps are served at in development, how they differ between worktrees, how a web finds its API, running without the proxy, and the one-time machine setup.

### Modified Capabilities

None.

## Impact

- **Changed files:** root `package.json`, `pnpm-lock.yaml` and `README.md`; the `package.json` of the five apps; `apps/qup-web/app.config.ts`; comments in `apps/qup-web/.env.example` and `apps/investlab/.env.schema`.
- **New files:** `portless.json` at the root and in each of the five apps, and `.config/wt.toml`.
- **Developer machines:** a root service on port 443, a local certificate authority in the system trust store, and a portless block in `/etc/hosts`. `portless clean` alone is not enough: on macOS the CA can stay trusted. Full steps: README "Rollback" section.
- **Phones on the LAN:** `*.localhost` only resolves on the developer's machine, so opening qup from a phone (or scanning its session QR) needs `PORTLESS=0`.
- **Not affected:** CI (no job or e2e test runs `dev`), production builds, `start` scripts, published packages, exports and peer dependencies.
- **Data:** worktrees keep sharing the local Postgres and Redis.
