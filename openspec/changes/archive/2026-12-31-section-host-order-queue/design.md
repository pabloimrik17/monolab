# Design

## Context

See proposal.md - Why. What shapes the approach:

- `routes/admin/session/[id].tsx` sorts `vm.orders()` by a `STATUS_RANK` table. `OrderQueueViewModel` keeps the orders in a signal, refetches the whole list on every live event, and patches one order after the host's own mutation succeeds.
- That patch (`patchOrder`) changes only `status`, not `updatedAt`.
- `updatedAt` is written on creation and on each status change, nowhere else, so for a preparing order it is when preparation started and for a finished one when it finished. `OrderDto` already carries it. The API returns orders by `createdAt` ascending.
- The public order board already exposes one accessor per section from its view model (`order-board.viewmodel.ts`).

## Goals / Non-Goals

**Goals:** fix the second click through layout alone; keep the change in the three files the proposal lists.

**Non-Goals:** see proposal.md; also no animation, no focus handling after a card moves (cards are rebuilt today too), no change to the refetch.

## Decisions

### Sections live in the view model

`OrderQueueViewModel` exposes `preparing()`, `pending()` and `finished()`, as the board's does, and the page only renders them. `STATUS_RANK` and `sortedOrders` go.

- `pending`: filter only; the API's order is arrival order.
- `preparing`: by `updatedAt` ascending. `finished`: `DONE` and `CANCELLED`, by `updatedAt` descending.

### The local patch stamps `updatedAt` without the browser's clock

After a successful mutation, `patchOrder` sets the new status and `updatedAt` = the latest `updatedAt` among all held orders + 1 ms. It is only a sort key until the next read, and nothing displays it. It puts a started order last in Preparing and a finished one first in Finished, whatever the browser's clock says.

The patch does nothing if the held order already has the target status, or if it is `DONE` or `CANCELLED`, whatever the target: the live event's refetch can land before the mutation's promise resolves, and the server's value must win.

- `new Date()` in the browser: a clock behind the server's puts the started order first, today's bug again.
- Returning the order from the API: an API change, out of scope.

### Scroll anchoring is off on this page

`<main>` gets `[overflow-anchor:none]`. **The sections alone do not meet the second-click criterion.** When the Pending title or its first card is the first thing visible, the browser's scroll anchoring keeps what follows still while the started card moves up out of view, and the next order's "Start preparing" lands under the pointer.

Measured in Chromium on a static mock-up with this layout, not in the app: 390 and 1280 px; 0, 1 and 4 orders preparing; 5 scroll positions; 9 points of the button.

| Scroll anchoring | Points tried | Second click hits a button                                               |
| ---------------- | ------------ | ------------------------------------------------------------------------ |
| on (the default) | 396          | 108: every point with equal-height cards and Pending at the viewport top |
| off              | 396          | 0                                                                        |

Cards of different heights hid the problem, so a check must use equal ones.

- A guard that ignores quick clicks: ruled out by the owner.
- Off only on the list: not measured, and it leaves the page header as a possible anchor. `<main>` covers everything.

### The Pending title block is taller than a button

With anchoring off, the started card moves up by the height of the Pending title block. That block (space above, thin line, title, space below) must stay clearly taller than the 36 px button, or the started order's own "Mark done" stays under the pointer. The mock-up's block moves the card 69 px: 24 px between sections, a 1 px line, 16 px padding, a 28 px title line. Empty sections show only their title and count, no placeholder text, so the distance is the same or larger from an empty Preparing.

The age takes the badge's place on the same line and must not change the card's height.

### Finished is a native `<details>`

Always rendered once the orders are read, also at zero, and outside any `<For>` or conditional that depends on the orders. The element is then never rebuilt, so the browser keeps it open across refetches with no state of ours, and it is keyboard accessible as is.

- A signal in the view model: more code for the same result.
- Kobalte `Collapsible`: a component for what one element does. Nothing in the app imports Kobalte today.

### Age

The view model holds a `now` signal, refreshed every 30 s by one interval started in `didMount` and also when the tab becomes visible again; both are removed through `addCleanup`. The age comes from `createdAt` and `now()`:

- under a minute, or negative: `just now`
- under an hour: `12 min ago`
- from an hour: `1 h 5 min ago`

`OrderCard` takes the age as an optional string: with it, the card shows the age; without it, `OrderStatusBadge`. Only the age text depends on `now`, so a tick does not rebuild cards.

The board avoids tickers because it runs for hours on a shared display and knows its next deadline. Here every card changes each minute, so one interval is the simple form.

### Sections wait for the first read

A `loaded` signal, set when a read of the orders is first applied, gates the sections. Otherwise the page would claim "Pending (0)" while loading or after a failed load. It never goes back to false, so Finished is not rebuilt.

### Spec delta

The delta only adds requirements. `add-public-order-board` already rewrites the whole "Admin flow routes" requirement, whose scenario "Admin manages order queue" says "grouped by status". A second `MODIFIED` of it here would let whichever change archives last erase the other. "Order queue sections" says what grouped by status means on this screen, so both texts stay true in any archive order. `adopt-cn-class-helper` only adds requirements too, about class composition.

This design needs no dynamic class. If #511 lands first, any that appears goes through its `cn`.

### The error message is out of flow

The page renders its own loading and error messages instead of `VmStatus`, which other screens keep. The error is `fixed` at the bottom of the viewport, opaque, so a tap on it is absorbed and never reaches a button behind it. It scrolls inside itself past about two lines, and `<main>` always has more bottom padding than its height, so the last card can be scrolled above it. "Loading..." stays in flow and is shown only until the sections are, as the orders can arrive before loading ends.

In flow, above the sections, the message moved the list 48 px against the 69 px the started card moves up, so a second click could hit the same order's "Mark done" (offsets 0-14 of the 36 px button; static mock-up with the built CSS at 390 and 1280 px). In the app the two-line rejection at 390 px moved it 72 px, and the tap landed on "Mark done" at every offset tried.

- Space reserved above the sections: an empty gap on every visit, and a longer message still outgrows it.
- `sticky`: the element keeps its place in the flow, so it still moves what follows.

### No tests

ADR 0008 keeps unit tests out of apps, and qup-web has no integration-platform harness yet; `agentic-task-vdxkx` brings it and covers this screen. Verification is in the browser.

## Assumptions

Taken without the owner (autonomous proposal):

1. Finished is shown with a zero count too. The definition requires that only for Preparing and Pending.
2. The sections, counts included, are hidden until the orders are first read.
3. Age wording and the 30 s refresh, as above.
4. The age uses the browser's clock, so a wrong clock shows a wrong age. It never moves an order.
5. "At any scroll position" and the empty-Preparing case are part of the second-click criterion. The definition does not mention scrolling.
6. If the API takes longer than the gap between the clicks, the second click sends "Start preparing" again for the same order. The API rejects it and no order changes, but the queue shows its existing error message, without moving the list. Accepted: blocking quick clicks is a non-goal.

7. The gap from a section title to its first card equals the gap between cards. The next pending card then keeps its place when Preparing goes from empty to one order (implementation).
8. The second-click criterion also holds when an error appears or disappears between the clicks: the message is out of flow (owner).

## Risks / Trade-offs

- [The measurements come from a mock-up] → repeated in the app: 0 of 540 second clicks hit a button; 90 of 540 did with scroll anchoring forced on. A second click before the card has moved (assumption 6) was not exercised: the local API was too fast.
- [With anchoring off, cards shift when something above the visible part changes, such as an order finished from another device] → accepted; the definition already lets orders move after "Mark done" and "Cancel".
- [A refetch started before the mutation can land after the patch and briefly show the old status] → exists today; the mutation's own live event triggers the read that corrects it.
- [`qup-module-packages` will move these files] → whichever lands second moves or rebases; no shared decision.
- [The error message covers whatever is at the bottom of the viewport] → a tap there does nothing; the list scrolls, and the bottom padding lets the last card clear it.
