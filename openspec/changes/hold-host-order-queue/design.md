# Design

## Context

See proposal.md - Why. The code is the one on develop since #528; this branch was cut before it. What shapes the approach:

- `OrderQueueViewModel` re-reads the whole list on every live event through `createCoalescingRefetch`: one read in flight, one trailing. `apply` replaces the orders, and every card is rebuilt.
- The host's own actions wait for the response, then `patchOrder` changes that one order. The live event of the same action can bring a read first.
- `<main>` has `[overflow-anchor:none]`: native anchoring put the next "Start preparing" under a second click.
- Setting a signal outside a batch updates the DOM synchronously, so measuring, updating and scrolling fit in one task, before any paint.

Measured on a static mock-up with the queue's layout and equal-height cards, in headless Chromium 159 at 390 and 1280 px, 4 orders preparing and 12 pending, every remote action on every open order at scroll positions 37 px apart:

| Case                                                   | Today                | With this design    |
| ------------------------------------------------------ | -------------------- | ------------------- |
| Change out of view: cases where an open card moved     | 1912 of 3902         | 0 of 3902           |
| Change in view: visible open cards that moved          | 3755 of 7808         | 1993 of 7808        |
| Second click, own start + out-of-view change, one read | 318 of 3105 hit      | 0 of 3105 hit       |
| Second click, own start + in-view change, one read     | 276 of 3492 hit      | 30 of 3492 hit      |

"Hit" means that a button lay under the second click. The second-click rows cover 0, 1 and 4 orders preparing and include the own start alone. The first row covers Finished closed and open; the second, closed.

## Goals / Non-Goals

**Goals:** hold the page with one rule and no state about what is in view; keep own changes on their current path.

**Non-Goals:** see proposal.md; also reusing card nodes across reads, and any change to `coalescing-refetch.ts`.

## Decisions

### One rule: hold the open card nearest the centre

`services/queue-scroll.ts` offers `hold(update)`. It notes id, section and top of the cards in view, runs `update`, finds the noted card nearest the centre of the viewport that is still in the same section, and scrolls by the distance it moved, with `behavior: "instant"`.

- Cards are found by order id, in a `data-order-id` attribute on `OrderCard`, because each read rebuilds the nodes.
- Cards in Preparing and Pending come first; a finished card is used only when no open card in view qualifies. Cards inside the closed `<details>` still report a size in Chromium: skip them (`checkVisibility()`).
- With no card in view, nothing is held.
- Measuring again after the update also covers the bottom of the page, where the browser itself lowers the scroll position when the page gets shorter.

When the change is out of view, all open cards in view move by the same amount, so any of them would do: that answers which card to hold. The choice matters only for a change in view, which the definition leaves open. There the rule runs too, instead of a test of what is in view: it is less code, and about half as many cards move. In the same measurements, holding the first visible card moved more cards (1586 against 1059 at 390 px) and left more second-click hits with 4 preparing (69 against 9).

- Do nothing when the change is in view: needs the place left and the place joined to be measured and classified, and leaves a card cut by the top edge moving everything.
- The card under the mouse pointer: a finger has none, and it is a second rule.
- Native scroll anchoring, always or only during a remote change: it can anchor on a title or on the moved card, the bug #528 removed, and Safari only has it from 27.

### Own changes first, without holding

The view model notes the order id and target status of each own request before sending it, and forgets that note when that request settles. One note per request, not per order: a slow "Start preparing" must not erase the note of a later "Mark done". When a read arrives:

1. each noted order that the read shows with its target status goes through `patchOrder`, not held;
2. the whole read is then applied inside `hold`.

Both happen in one task, so nothing is painted in between. When the response came first, step 1 has nothing to do. This decides per order, also when one read carries both kinds.

Holding own changes too kept the second click safe in the mock-up. They are still kept apart because otherwise the same "Mark done" would scroll the page or not depending on which arrives first, and the definition leaves own actions as they are.

### A read older than an own change is dropped

The view model counts the own changes it has shown. A read remembers the count from when it started. If the count differs when it is applied, the read is dropped and another is triggered; `trigger()` inside the running cycle queues the trailing read.

Today such a read briefly shows the old status (accepted in #528). Waiting for a scroll makes that window as long as the scroll, so it has to go.

- Never let a status go back: shorter to state, but `agentic-task-6ce7w` will make statuses go back.
- Apply own changes to the waiting read as well: misses the read still in flight.

### Waiting for the end of a scroll

`queue-scroll.ts` also offers `settled()`: resolved at once unless the document is scrolling. `scroll` on the document starts it, `scrollend` ends it. The view model awaits it between the read and its application, inside the `fetch` it gives `createCoalescingRefetch`, so events that arrive meanwhile become one trailing read.

- The first read does not wait: there is nothing to hold, and it gates the sections and the live stream.
- Own changes do not wait: `patchOrder` runs when the response arrives, as today.
- No `scrollend` in the browser (Safari before 26.2): `settled()` always resolves at once, and the change is applied with `hold`. Waiting for a quiet period would be the fixed time the owner ruled out. Older iOS versions can ignore a scroll set during a glide ([WebKit 187449](https://bugs.webkit.org/show_bug.cgi?id=187449)), so cards may still move then, as today.
- A hidden page does not wait, and becoming hidden ends the wait: the end of the scroll may never be reported there.
- Only the document's own scroll counts. The button rows and the error message scroll inside themselves, and their events do not bubble.
- Listeners are added in `didMount` and removed through `addCleanup`; a read still waiting then is discarded by `stop()`.

**A `scroll` with no `scrollend` after it would freeze the queue** until the next scroll, worse than the bug. In Chromium each case tried ended with one: wheel, touch swipe with glide, keys, focus, smooth scroll, a scroll set by the page, and the browser lowering the position when the page or the viewport changes size. Desktop Safari was not checked (see Risks), so it is the first thing to verify.

### No tests, no ADR, no glossary change

ADR 0008 keeps unit tests out of apps and qup-web has no harness yet; `agentic-task-vdxkx` covers this screen. The decision is one screen wide and easy to reverse. "Order queue" and "Finished order" are already in `CONTEXT.md`.

## Assumptions

Taken without the owner (autonomous proposal):

1. A change in view is held too, by the same rule. The definition promises nothing there and allows doing nothing.
2. **Deviation:** with Finished open and in view next to open cards, an order finished elsewhere is inserted between them, so both cannot stay still. The open cards do; the finished ones, which have no buttons, move.
3. Safari before 26.2 applies changes at once, with the hold.
4. **Deviation:** the second click is safe when one re-read brings the own start and a change made elsewhere out of view. With that change in view, it can still hit a button: 30 of 3492 points, against 276 today. With nothing preparing, 3 points per width hit the host's own "Mark done", where today none does. No choice of held card tried brought it to zero, and it is inside the definition's known limit.
5. A hidden page does not wait for the end of a scroll.
6. Dropping reads older than an own change is part of this task, because waiting would make an existing flicker last.
7. A new order from a guest goes through the same path: it also waits for the end of a scroll.

## Risks / Trade-offs

- [Desktop Safari could not be checked in this stage] → task 1.2 checks it before any code. If a `scroll` there has no `scrollend`, stop and bring it back to the owner: the alternatives change what the owner decided.
- [All numbers come from a mock-up] → task 3 repeats them in the app.
- [iOS cannot be checked by an agent] → a person repeats two cases on an iPhone before merging.
- [Safari can fire `scrollend` on every frame during Page Down or Space ([WebKit 326038](https://bugs.webkit.org/show_bug.cgi?id=326038))] → a change can then be applied during that animation of about 200 ms, still held.
- [A host who keeps scrolling sees changes late] → what the definition asks for; the trailing read catches up.
- [An own request fails on the network after the server applied it] → the next read treats it as made elsewhere and holds the page. Rare, and nothing is lost.
