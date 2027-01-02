# Tasks

## 1. Before the code

- [ ] 1.1 Merge `origin/develop` into the branch; verify that the order queue has its three sections (#528) and `pnpm install --frozen-lockfile` passes. If #511 has landed, `pnpm nx run @m0n0lab/qup-web:lint:eslint` joins the checks in 3.1
- [ ] 1.2 In desktop Safari 26.2 or later, in a visible window, verify with a scratch page that every `scroll` of the document is followed by a `scrollend`: a scroll set by the page, the position lowered when the page gets shorter at the bottom, `<details>` closing, smooth scroll, trackpad and keys. WebDriver needs "Allow remote automation" in Safari's settings, which only the owner turns on. If one is missing, stop: design.md - Risks. If Safari cannot be driven at all, go on with the code and the Chromium checks, leave this task and the Safari checks unticked, and report them as blocking the merge

## 2. Hold the queue

- [ ] 2.1 Add `data-order-id` to `OrderCard`'s root and create `services/queue-scroll.ts` with `hold(update)`, as design.md - One rule says; verify `pnpm nx run @m0n0lab/qup-web:typecheck` passes
- [ ] 2.2 In `order-queue.viewmodel.ts`, note own requests while they are in flight, and apply each read in two steps: own changes through `patchOrder`, then the read inside `hold`; verify the original case at 390 px: 4 preparing and 12 pending, scrolled to the Pending title, the first preparing order marked done through the API, the second pending card does not move
- [ ] 2.3 Drop a read that started before an own change was shown and trigger another; verify, with the read delayed until after the response to "Start preparing", that the order never goes back to Pending on the screen
- [ ] 2.4 Add `settled()` to `queue-scroll.ts`, with its listeners removed on cleanup, and await it before applying every read but the first; verify that a change made during a smooth scroll appears only when it ends, that it appears at once with `scrollend` support forced off, and that leaving the page removes the listeners

## 3. Integration checks

In the real app, with cards of equal height, in Chromium at 390 and 1280 px and in desktop Safari. Changes from another screen are made through the API.

- [ ] 3.1 Verify `pnpm nx run @m0n0lab/qup-web:typecheck`, `:build` and `pnpm run lint:knip` pass. No exports change, so no attw check, and no test files are added (design.md - No tests)
- [ ] 3.2 Original case: note the centre of the second pending order's Cancel, mark the first preparing order done, press the noted point; verify that the card did not move and that order was cancelled. Repeat twice per browser and width
- [ ] 3.3 Out of view: finish, start and cancel orders above and below the visible part, in the middle and at the end of the page, with Finished closed and open, and two changes in a row with no scroll between them; verify that no open order's card in view moves and every change appears
- [ ] 3.4 During a scroll: make a change while the page is scrolling, by swipe in Chromium and by trackpad or smooth scroll in Safari; verify that it is applied after the scroll ends and that no open order's card in view moves if it is out of view then. Also hide the page during a scroll, make a change and return: it is there
- [ ] 3.5 Second click: repeat the checks of task 3.2 in `openspec/changes/archive/2026-12-31-section-host-order-queue/tasks.md`, then again with the response to the click delayed so that the re-read wins, alone and with an out-of-view change in the same re-read; verify through the API that only the first click changed an order
- [ ] 3.6 Own actions: with the response delayed and not, verify that the queue never scrolls the page to make up for "Mark done" or "Cancel" (at the end of the page the browser may lower the position, as today); and that an own action sent while a change waits for the end of a scroll stays on the screen
- [ ] 3.7 Put on the pull request the evidence of 3.2 to 3.6 and the steps for the iPhone check: the original case, and once more with the change made while the page glides after a swipe; expected in both, no press acts on another order

## Workflow follow-up

- Before merging, a person does the iPhone check with the steps on the pull request.
