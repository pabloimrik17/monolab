# Proposal

## Why

On the host order queue, an order finished, cancelled or started on another host screen moves the cards on this one. A tap already on its way can then cancel, start or finish another guest's order, with no undo ([finding](https://github.com/pabloimrik17/monolab/pull/528#discussion_r5098933185)).

Task: `agentic-task-hpms8` (beads:agentic-task-hpms8). Its definition holds the owner's decisions and the acceptance criteria.

## What Changes

- When another screen changes an order out of view, the page scrolls by as much as the list moved, so the cards in view stay where they were.
- A change that arrives while the page is scrolling, such as the glide after a swipe, is applied when the browser reports the end of the scroll. Safari before 26.2 does not report it: there the change is applied at once, as today.
- The queue never scrolls the page to make up for the host's own actions, also when a re-read brings them before the response to the click.
- A re-read that started before one of the host's own changes no longer undoes it on the screen for a moment.

Known limit, set by the owner: when the order that changes is in view, some visible cards still move and a tap can still act on another order. Fewer move than today (design.md - One rule).

Non-goals: undoing "Mark done" or "Cancel" (`agentic-task-6ce7w`); moves caused by the host's own actions; disabled buttons or placeholder cards; keyboard focus across re-reads (`agentic-task-c74ll`); the qup-web test harness (`agentic-task-vdxkx`); the public order board, the guest screens, the API and the order status rules.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `qup-web`: adds requirements for the order queue's position when another screen changes an order, for changes that arrive during a scroll, and for the host's own actions in both cases. No existing requirement changes.

## Impact

- Code, all in `apps/qup-web/src`: `view-models/order-queue.viewmodel.ts`, `components/order-card.tsx` (one attribute), and a new `services/queue-scroll.ts`. The page's markup and `services/coalescing-refetch.ts` stay as they are.
- No API, DTO, dependency, peer dependency or public export changes.
- Needs [#528](https://github.com/pabloimrik17/monolab/pull/528), merged into develop after this branch was cut: bring develop in first.
- Open changes that touch the same files: `adopt-cn-class-helper` ([#511](https://github.com/pabloimrik17/monolab/pull/511)) edits the view model, and `qup-module-packages` will move these files.
