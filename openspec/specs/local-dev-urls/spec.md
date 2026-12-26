# local-dev-urls Specification

## Purpose

Defines the URLs monolab's apps are served at in development, so that a developer never needs to know a port and the same product can run in several worktrees at once.

## Requirements

### Requirement: Each app has a stable HTTPS URL

Each app's `dev` target SHALL serve it at an HTTPS URL named after its product, with no port: `investlab.localhost`, `api.investlab.localhost`, `qup.localhost`, `api.qup.localhost` and `green-beard.localhost`.

#### Scenario: Starting a product

- **WHEN** a developer runs `pnpm investlab:dev` in the main checkout
- **THEN** `https://investlab.localhost` loads the web
- **AND** `https://api.investlab.localhost` answers from the API
- **AND** the browser shows no certificate warning and no blocked-host error

#### Scenario: Starting a single app

- **WHEN** a developer runs `pnpm nx run @m0n0lab/green-beard:dev` in the main checkout
- **THEN** `https://green-beard.localhost` loads the app

#### Scenario: Submitting a form

- **WHEN** a developer submits a form in investlab, or logs in as host in qup, through its HTTPS URL
- **THEN** the action succeeds as it does on `localhost:<port>`

### Requirement: Dependencies are built first

Each app's `dev` target SHALL keep running through Nx, which builds the app's workspace dependencies before the app starts.

#### Scenario: Clean checkout

- **WHEN** no workspace package has a `dist` folder and a developer runs `pnpm investlab:dev`
- **THEN** Nx builds the workspace dependencies before the apps start
- **AND** both apps start without a missing-module error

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

### Requirement: A web talks to the API of its own worktree

investlab and qup-web SHALL reach their API through the API's HTTPS URL in the same worktree, resolved at startup. This covers calls from the web's server and, in qup-web, the order event stream opened by the browser.

#### Scenario: Server-side data

- **WHEN** investlab or qup-web renders a page that loads data from its API
- **THEN** the call goes to the HTTPS URL of the API in the same worktree
- **AND** it fails neither on name resolution nor on the certificate

#### Scenario: Two worktrees at once

- **WHEN** the same product runs in two worktrees
- **THEN** each web's requests arrive only at its own worktree's API

#### Scenario: Live orders in qup

- **WHEN** an order changes while the host queue or the public order board is open at qup-web's HTTPS URL
- **THEN** the screen updates without a reload

### Requirement: Hot reload works through the URL

investlab, qup-web and green-beard SHALL apply source edits to a page opened at its HTTPS URL without a manual reload, in Chrome and, except for qup-web, in Safari. Safari blocks the plain `ws://localhost` socket of qup-web's hot reload, an accepted limitation. Firefox is untested.

#### Scenario: Editing a component

- **WHEN** a developer edits a component of a page open at the web's HTTPS URL, in Chrome, or in Safari for investlab or green-beard
- **THEN** the change appears in the browser without a manual reload
- **AND** the console shows no failed hot-reload connection

#### Scenario: qup-web in Safari

- **WHEN** a developer edits a component of a qup-web page open at its HTTPS URL in Safari
- **THEN** the change does not appear until a manual reload

### Requirement: Apps can run without the proxy

`PORTLESS=0` SHALL run the apps on their own ports, without the proxy or its setup, and each web SHALL then use its configured or default API URL instead of the HTTPS one.

#### Scenario: Proxy turned off

- **WHEN** a developer runs `PORTLESS=0 pnpm qup:dev`
- **THEN** the web and the API listen on the ports they used before portless
- **AND** the web loads data from the API on its plain port

#### Scenario: Phone on the same network

- **WHEN** qup runs with `PORTLESS=0` and a phone opens the web at the computer's network address
- **THEN** the phone can join a session and receive live orders

### Requirement: Privileged setup happens once

After the service is installed and its certificate trusted, starting an app SHALL NOT ask for a password, including the first time a new worktree starts. If the proxy is not running and cannot be started, `dev` SHALL fail with a message that says how to start it.

#### Scenario: First start in a new worktree

- **WHEN** a developer starts a product for the first time in a new linked worktree
- **THEN** its hostnames appear in `/etc/hosts` without a password prompt

#### Scenario: Service not installed

- **WHEN** `dev` runs without a terminal and the proxy is not running
- **THEN** it exits with an error that names the command to run, instead of waiting for input

### Requirement: Active URLs can be listed

The repository SHALL provide the Worktrunk alias `wt urls`, which prints the URLs being served now across all worktrees.

#### Scenario: Two worktrees running

- **WHEN** a product runs in two worktrees and a developer runs `wt urls`
- **THEN** the output lists the URLs of both

### Requirement: Setup and rollback are documented

`README.md` SHALL document installing the service from the main checkout, trusting the certificate, when to reinstall the service, running without the proxy, and removing everything.

#### Scenario: New machine

- **WHEN** a developer follows the README on a machine without portless
- **THEN** `pnpm investlab:dev` serves the HTTPS URLs with no step missing from the README

#### Scenario: Rollback

- **WHEN** a developer follows the rollback section
- **THEN** the service, the trusted certificate and the `/etc/hosts` entries are gone
