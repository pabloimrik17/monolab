# Tasks

## 1. Helper and call sites

- [x] 1.1 Merge `origin/develop` into the branch; verify `pnpm install --frozen-lockfile` passes
- [x] 1.2 Add `cn` `0.5.2` (exact) to `apps/qup-web` `dependencies` and create `src/cn.ts` re-exporting it; verify only that file imports `cn`
- [x] 1.3 Use `cn` in `order-status-badge.tsx`, `public-order-card.tsx` (`cardClass`, guest name, `scale().item`, `scale().more`) and `routes/admin/menu.tsx` (two sites); verify with a throwaway script that every combination gives the same classes as before, then `pnpm nx run @m0n0lab/qup-web:typecheck`

## 2. Lint

- [ ] 2.1 Add the scoped `no-restricted-syntax` entry to `eslint.config.ts` and the `lint:eslint` / `lint:eslint:fix` scripts to `apps/qup-web/package.json`; remove the unnecessary type assertion in `menu.tsx`; verify `pnpm nx run @m0n0lab/qup-web:lint:eslint` reports no errors or warnings
- [ ] 2.2 Plant a template-literal `class`, verify `pnpm nx run @m0n0lab/qup-web:lint:eslint` fails on it, then remove it
- [ ] 2.3 Verify `pnpm nx run @m0n0lab/investlab:lint:eslint` still passes

## 3. Integration checks

- [ ] 3.1 Verify `pnpm nx run @m0n0lab/qup-web:test`, `:build` and `pnpm run lint:knip` pass
- [ ] 3.2 In a browser, check the board, a guest status screen, the admin queue and the admin menu look unchanged
- [ ] 3.3 Verify `WebstormProjects-og4mx` and its eight blocked tasks describe the `cn` design, not cnfast; note on `agentic-task-uy93.6` that qup-web now has its lint scripts
