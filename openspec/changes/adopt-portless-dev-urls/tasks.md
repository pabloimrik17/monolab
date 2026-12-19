# Tasks

One pull request (#502). No task affects package exports, so no attw validation applies. **(human)** marks a step that needs the human's password, browser or agreement.

## 1. Prove the uncertain parts

- [x] 1.1 Add `portless` 0.19.0 as an exact root dev dependency. Verify:
    - `pnpm install` passes with `strictDepBuilds`, and `pnpm exec portless --version` prints 0.19.0.
- [x] 1.2 Add `portless.json` and the `portless run` `dev` script to `qup-api` and `qup-web`, and the hot-reload setting to `apps/qup-web/app.config.ts` (design.md, decisions 1 to 4).
- [x] 1.3 **(human)** Install the service and trust the certificate from the main checkout, as design.md decision 5 describes. Agree on moving the main checkout before touching it. Verify:
    - `pnpm exec portless service status` reports the service running on port 443.
- [x] 1.4 Run `pnpm qup:dev` in this worktree and check the assumptions design.md could not prove by reading. Verify:
    - Nx starts both apps through portless without a terminal prompt.
    - The worktree's hostnames appear in `/etc/hosts` with no password prompt.
    - qup-web loads the menu from its API, with no `ENOTFOUND` and no certificate error.
    - qup-api listens on the port portless assigned, not on the 3001 from its `.env`.
- [x] 1.5 **(human)** Check qup-web in the browser. If hot reload fails, try the fallback in design.md decision 4, and stop for the human if that fails too. Verify:
    - Editing a component updates the page without a reload and without console errors.
    - The host queue and the public order board update when an order changes.
    - Host login works.
    - Safari: note whether hot reload works.

## 2. The other apps

- [x] 2.1 Add `portless.json` and the scripts to `investlab-api` and `investlab`. Verify with `pnpm investlab:dev`:
    - The web loads the portfolio from its API through the HTTPS URL.
    - Creating and deleting a portfolio item works.
    - **(human)** Hot reload works in the browser.
- [x] 2.2 Add `portless.json` and the scripts to `green-beard`. Verify with `pnpm nx run @m0n0lab/green-beard:dev`:
    - The app loads at its HTTPS URL, and **(human)** hot reload works.
- [x] 2.3 Update the comments on `QUP_API_URL` (`apps/qup-web/.env.example`) and `INVESTLAB_API_URL` (`apps/investlab/.env.schema`): the value applies only with `PORTLESS=0`. Verify `APP_ENV=ci pnpm exec varlock load` still passes in `apps/investlab`.
- [x] 2.4 Verify a clean start: delete every `dist` (`pnpm monorepo:clean:dist`) and the `tsbuildinfo` files (`pnpm monorepo:clean:tsbuildinfo`), run `pnpm investlab:dev`, and check that Nx builds the dependencies before the apps start.

## 3. Worktrees and running without the proxy

- [x] 3.1 Add `.config/wt.toml` with the `urls` alias. Verify `wt config alias show urls` prints it and `wt urls` lists the running apps.
- [x] 3.2 Run investlab at the same time in the main checkout and in two linked worktrees, one of them created with plain `git worktree add`. Verify:
    - The main checkout serves the plain URLs, and each worktree its branch's.
    - Each web's requests arrive only at its own API (check the API logs).
    - No password prompt appears for the new worktree.
    - Remove the test worktrees afterwards.
- [x] 3.3 Run `PORTLESS=0 pnpm qup:dev` and `PORTLESS=0 pnpm investlab:dev`. Verify:
    - The apps use the same ports as before this change, and each web loads data from its API.
    - **(human)** A phone on the same network can join a qup session and receives live orders.

## 4. Documentation and checks

- [x] 4.1 Add a section on dev URLs under Development Setup in `README.md`, with what groups 1 to 3 showed. Verify every command in it was run as written, and that it covers:
    - The URL table and the worktree prefix, including detached HEAD and `wt urls`.
    - Installing the service from the main checkout and trusting the certificate.
    - When to reinstall: portless upgrade, Node upgrade, deleted `node_modules`.
    - `PORTLESS=0`, its effect on the API URL, and phones.
    - `portless clean` as rollback.
- [x] 4.2 Run the repository checks. Verify `pnpm lint:knip`, `pnpm lint:fallow`, `pnpm lint:oxfmt`, `pnpm lint:markdownlint` and `pnpm nx run-many -t typecheck build test -p @m0n0lab/investlab @m0n0lab/investlab-api @m0n0lab/qup-web @m0n0lab/qup-api @m0n0lab/green-beard` pass.
- [x] 4.3 Comment the findings on WebstormProjects-bula2 and WebstormProjects-6khyw. Verify both comments cover:
    - Where the findings contradict the epic: pinned version, `-p 1355`, `allowedHosts`, `appPort` and naming.
    - The root `apps` map not applying under a task runner that starts each app.
    - Reinstalling the service after a Node upgrade.
    - `portless env` ignoring `PORTLESS=0`.
    - Dev servers that open hot reload on their own port, and browsers that call an API directly.

## Workflow follow-up

- After the merge, run `pnpm install` in the main checkout and check that the service still runs.
