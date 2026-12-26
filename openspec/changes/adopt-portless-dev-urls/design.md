# Design

## Context

See [proposal.md](proposal.md) for the motivation. The facts that shape the approach come from reading portless 0.19.0 and the installed dev servers. **When the proposal was written, portless itself had not been run; the implementation has since run it (see "Deviations found during implementation").**

- **Nx runs `dev` from the app's directory.** portless reads `name` only from the directory it starts in. From the workspace root it inherits only the `worktree` options.
- **qup-web does not run the workspace's Vite 8.** vinxi 0.5.11 brings Vite 6.4.6, and opens the hot-reload socket on a random port of its own, outside the proxy.
- **qup-web's browser calls the API directly.** `src/services/sse-url.ts` uses `VITE_API_URL`, or else port 3001 on the page's host.
- **`portless env` ignores `PORTLESS=0`.** It always prints the proxy URL.
- **Environment precedence:** Nx loads `apps/qup-*/.env` into the task, so `QUP_API_URL` is already set when `dev` starts. Varlock lets the process environment win over `.env.schema`, for both `PORT` and `INVESTLAB_API_URL` (checked by running it).
- **Forms behind HTTPS:** React Router builds the request URL from `X-Forwarded-Proto`, which portless sends, so its origin check should pass. qup-web picks its cookie's `Secure` flag from the request protocol.

## Goals / Non-Goals

**Goals:**

- No port in any script or config.
- `PORTLESS=0` gives today's ports and URLs.

**Non-Goals:**

- LAN mode, tunnels, and phone access through the HTTPS URLs.
- A wrapper script around portless.
- Deciding for other repositories: findings are reported, not applied.

## Decisions

### 1. One `portless.json` per app (changes the definition)

```json
{ "name": "api.investlab" }
```

The definition asked for one root `portless.json` with an `apps` map. portless reads that map only when it is started from the workspace root. Under Nx it would be ignored: the names would fall back to the package names (`qup-web.localhost`).

The root `portless.json` holds no names, only `{ "worktree": { "prefix": "branch" } }`: the prefix is the whole branch name, so `feature/same` and `fix/same` do not share a URL.

- **Root portless run:** the map would work, but it bypasses Nx and its `^build`. The human rejected this in the grill.
- **`"portless"` key in `package.json`:** works the same. A separate file matches the epic's choice and keeps tool config out of `package.json`.
- **`portless run --name …` in the script:** works, but hides the name in a command line.

### 2. The dev scripts

Each app keeps one `dev` script: its original command prefixed with `portless run`, as portless's own docs show. Each app's `portless.json` holds only `name`, so no `script` key and no second script are needed: `portless run <cmd>` runs the command itself and does not call `dev` again.

| App             | `dev`                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------- |
| `investlab`     | `[ "$PORTLESS" = 0 ] \|\| eval "$(portless env INVESTLAB_API_URL=api.investlab)"; portless run react-router dev` |
| `investlab-api` | `portless run tsx watch src/index.ts`                                                                          |
| `qup-web`       | `[ "$PORTLESS" = 0 ] \|\| eval "$(portless env QUP_API_URL=api.qup VITE_API_URL=api.qup)"; portless run vinxi dev --host` |
| `qup-api`       | `portless run tsx watch src/index.ts`                                                                          |
| `green-beard`   | `portless run vite dev`                                                                                        |

- `portless env` adds the worktree prefix, so each web finds the API of its own worktree. It overrides the value Nx loaded from `.env`.
- The guard is needed because `portless env` ignores `PORTLESS=0`. Without it the web would call a proxy URL that nobody serves. With it, `QUP_API_URL` comes from `.env` and `INVESTLAB_API_URL` from `.env.schema`, as today.
- With `PORTLESS=0`, `portless run` runs the command directly, without the proxy.
- portless adds the port flags to `react-router dev` and `vite dev`. It does not know vinxi or tsx, but qup-web and both APIs read `PORT`.
- portless gives its child `NODE_EXTRA_CA_CERTS`, so server-side calls trust the certificate.
- Nx config does not change: `dev` keeps `^build`, and qup-api keeps `dev:migrate`.

### 3. qup-web's event stream uses `VITE_API_URL`

`sse-url.ts` already supports it, so it does not change. Without it the browser would open `https://qup.localhost:3001`, where nothing speaks HTTPS. qup-api already allows any origin. With `PORTLESS=0` the variable is unset and the fallback keeps working for phones.

### 4. qup-web's hot reload connects straight to its port

From an HTTPS page the Vite client would open `wss://qup.localhost:<random port>`, and that port speaks plain `ws`. In `app.config.ts`, when `PORTLESS_URL` is set:

```ts
server: { hmr: { protocol: "ws", host: "localhost" } },
```

Browsers treat `localhost` as trustworthy, so Chrome and Firefox should allow `ws://localhost` from an HTTPS page. The port stays random, so worktrees do not clash. Setting it only under portless keeps hot reload working for phones with `PORTLESS=0`.

This is the least certain part of the design, so it is the first thing tasks.md proves. If it fails, the fallback is to choose the socket's port in `app.config.ts` and give it its own HTTPS name with `portless alias`. If that fails too, the human decides whether qup-web ships without hot reload through the URL.

- **`clientPort: 443`:** sends the socket through the proxy to the app's port, but vinxi listens for it on another one.

### 5. The service is installed from the main checkout

`portless service install` writes two absolute paths into the launch daemon: portless's and Node's. Under pnpm both live in `node_modules` of the checkout it runs from, because `devEngines.runtime` makes pnpm download its own Node. So the service must be reinstalled after:

- a portless upgrade,
- a Node upgrade (new compared with the definition),
- deleting `node_modules` (`pnpm monorepo:clean:hard`).

Before this merges, the main checkout has no portless. With the human's agreement, the implementation puts the main checkout on this branch's commit (`git switch --detach`), installs dependencies and the service there, and tests the plain URLs. It can return to `develop` right away, as long as nobody runs `pnpm install` there until the merge.

- **Install from the pilot's worktree:** needs no change to the main checkout, but costs a second `sudo` after the merge and cannot test the plain URLs.

### 6. `wt urls` runs `pnpm exec portless list`

It goes in `.config/wt.toml`, so it comes with the repository. Worktrunk asks for approval the first time a project alias runs.

### 7. No automated tests

The portless setup is scripts and dev-server config, and no CI job runs `dev`. A test would have to fake the proxy, the trust store and `/etc/hosts`. The event stream fix is runtime code that ships in production, but qup-web has no UI test harness yet (follow-up agentic-task-vdxkx). Verification is manual, against the spec's scenarios.

## Risks / Trade-offs

- **The service runs, as root, code from a folder the user can write to** → Accepted by the human in the grill.
- **A Renovate bump of Node or portless breaks the service after the next `pnpm install` in the main checkout** → The README lists when to reinstall. The symptom is `dev` failing because the proxy is not running.
- **Two branches whose names become the same as a hostname label (`fix/a-b`, `fix/a/b`) share a URL** → portless refuses the second one. A branch named just `api` takes the main checkout's API hostnames. README notes both.
- **A linked worktree on a detached HEAD gets no prefix and competes for the plain URL** → README note: create a branch, or set `PORTLESS_PREFIX`.
- **Phones cannot open the HTTPS URLs, and the session QR carries one** → Run with `PORTLESS=0` for phones.
- **Safari may block `ws://localhost` from an HTTPS page** → Only qup-web's hot reload would be affected. Check it, and document the result.
- **knip or fallow may flag a root dependency used only in app scripts** → `nx` is already used that way in `apps/investlab-api`. Run both checks.

## Deviations found during implementation

- **One script per app.** The human decided, after a first look, that the `dev`/`dev:app` split was unconvincing. Each app has one `dev` script, its original command prefixed with `portless run`, as portless's docs show. This departs from the epic's `dev:app` convention. Each app's `portless.json` keeps only `name`.
- **Whole branch as the worktree prefix.** A root `portless.json` sets `worktree.prefix: "branch"` instead of portless's default.
- **qup-web's event stream reopens itself.** An error answer, such as the proxy's while the API is stopped, closes the browser's `EventSource` for good. `services/live-stream.ts`, used by the three order view models, retries it. It is not limited to portless: it ships in production and applies with `PORTLESS=0`.
- **qup-web hot reload is blocked in Safari.** WebKit blocks `ws://localhost` from an HTTPS page. The design listed this as a risk. It is documented in the README. Firefox is untested.
- **`experiments` plugin.json reformatted.** Formatting only: `keywords` went from one item per line to one line. The human decided it, because `pnpm lint:oxfmt` (a check in tasks.md) fails without it. This change does not otherwise touch that plugin.
- **Two README notes not in the plan:** `portless prune` clears routes left by killed runs, and prefixes over 63 characters are cut with a hash.

## Migration Plan

1. Prove the uncertain parts (tasks.md, group 1) before changing every app.
2. Merge. Each developer follows the README once.
3. Rollback: follow the README "Rollback" section, then revert the commit. `pnpm exec portless clean` alone is not enough: on macOS the CA can stay trusted. `PORTLESS=0` is the immediate way out, with no revert.
