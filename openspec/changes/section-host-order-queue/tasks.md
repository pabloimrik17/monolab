# Tasks

## 1. View model

- [x] 1.1 Merge `origin/develop` into the branch; verify `pnpm install --frozen-lockfile` passes. If #511 has landed, dynamic classes go through its `cn` and `pnpm nx run @m0n0lab/qup-web:lint:eslint` joins the checks in 3.1
- [x] 1.2 In `order-queue.viewmodel.ts`, expose `preparing()`, `pending()`, `finished()` and `loaded()`; verify `pnpm nx run @m0n0lab/qup-web:typecheck` passes
- [x] 1.3 Make `patchOrder` stamp `updatedAt` (latest held + 1 ms) and skip an order that already has the target status or is already finished (`DONE`/`CANCELLED`); verify in the browser, with the live stream blocked, that a started order is last in Preparing and a finished one first in Finished
- [x] 1.4 Add the `now` signal (30 s interval, refresh when the tab becomes visible, cleanup on unmount) and the age text; verify that leaving the page by client-side navigation clears the interval

## 2. Screen

- [x] 2.1 In `order-card.tsx`, show the age when given and the status badge otherwise; verify both cards have the same height
- [x] 2.2 In `routes/admin/session/[id].tsx`, render the Preparing and Pending sections and the Finished `<details>`, each with its count, gated by `loaded()`; remove `STATUS_RANK` and `sortedOrders`; verify at 390 and 1280 px that the sections are separated and the buttons, notes and customizations are as before
- [x] 2.3 Put `[overflow-anchor:none]` on `<main>` and size the Pending title block as design.md says; verify that a started card moves up by clearly more than the button's height

## 3. Integration checks

- [x] 3.1 Verify `pnpm nx run @m0n0lab/qup-web:typecheck`, `:build` and `pnpm run lint:knip` pass. No exports change, so no attw check, and no test files are added (design.md - No tests)
- [x] 3.2 Second click, in the real app at 390 and 1280 px, **with cards of equal height**: click "Start preparing" on the first Pending order, then the same point after 150, 300 and 500 ms. Cover 0, 1 and several orders preparing; one and several pending; page at the top, and scrolled so that the Pending title, then its first card, is at the top of the viewport. Verify through the API that only the first click changed an order
- [x] 3.3 Order: verify a started order stays last in Preparing after a refetch and after a reload, also with the browser's clock 10 minutes behind and ahead; and that a new guest order joins the end of Pending without a reload
- [x] 3.4 Finished: verify it starts collapsed, lists done and cancelled orders by most recently finished, and stays open while orders are placed, started, completed and cancelled
- [x] 3.5 Age: verify it advances on a screen left open with no changes, and that a failed first load shows the error and no sections
- [x] 3.6 Put the evidence on the pull request: screenshots at both widths, Finished collapsed and open, and the results of 3.2
