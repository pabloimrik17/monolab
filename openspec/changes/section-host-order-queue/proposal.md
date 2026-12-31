# Proposal

## Why

The host order queue is one flat list sorted by status, with nothing between the statuses. Starting an order can make it jump above orders already in preparation: the host loses track of it, and a second click at the same point can mark another guest's order done, with no undo ([QA finding](https://github.com/pabloimrik17/monolab/pull/511#discussion_r5068725644)).

Task: `agentic-task-t56h8` (beads:agentic-task-t56h8). Its definition holds the owner's decisions and the acceptance criteria.

## What Changes

- The order queue at `/admin/session/:id` becomes three sections in one column, at every width: **Preparing**, **Pending**, **Finished**, each titled with its number of orders.
- Preparing is ordered by when preparation started, oldest first, so an order just started joins the end. Pending stays in arrival order.
- Finished holds the finished orders (done and cancelled), most recently finished first, and starts collapsed.
- Cards of open orders show how long ago the order arrived, where the status badge was. Finished cards keep the badge.
- Starting the first Pending order leaves no button under the pointer, at any scroll position.
- Queue errors are shown without moving the list: fixed at the bottom of the screen, over the page.

Non-goals: undoing "Mark done" or "Cancel" (`agentic-task-6ce7w`); blocking or delaying quick clicks; columns; the public order board, guest screens and dashboard; the order status rules and the API; a UI test harness for qup-web (`agentic-task-vdxkx`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `qup-web`: adds requirements for the order queue's sections, their order, the collapsed Finished section, the order age and the second click after "Start preparing".

## Impact

- Code, all in `apps/qup-web/src`: `routes/admin/session/[id].tsx`, `view-models/order-queue.viewmodel.ts`, `components/order-card.tsx` (used only by this screen).
- No API, schema, DTO, dependency or public export changes.
- Specs: two open changes also touch `qup-web`, `add-public-order-board` and `adopt-cn-class-helper` ([#511](https://github.com/pabloimrik17/monolab/pull/511)). See design.md - Spec delta.
