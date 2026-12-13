---
title: 'Users filter the map with the client tree'
type: feature
ticket: '2'
created: '2026-12-13'
status: done
baseline_revision: '5b9086bb929e8d8eab5a686a6c28cc650be4d6d9'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/f-farmer-access.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, INV-1

**Problem:** The client tree is a placeholder. A user cannot see which clients own the parcels, or narrow the map to one client.

**Approach:** Show an expandable tree with parcel counts. Selecting a node sets the existing `clientFilter`; a new store hook returns the filtered parcels, and the map shows and fits them.

## Boundaries & Constraints

**Always:**
- INV-1: The store shall limit every parcel read and write by the current user's role and ownership. The filter only narrows data that is already scoped.
- The filter is applied inside the store hooks, so that the map, and later the table, read the same parcels.
- The tree and its counts ignore the filter.
- Decision (Radu, 2026-12-13): a company user's tree starts at the parent holding and shows only the user's own company under it.
- Decision (Radu, 2026-12-13): a "clear filter" button beside the tree title clears the filter.
- Decision (Radu, 2026-12-13): the tree's texts may go in `src/features/clients/locale.ro.ts`.
- An account switch and a reset clear the filter (exists). The filter is not stored.
- UI text is Romanian, through `t()`.

**Never:**
- No parcel table (1.5), layer controls or panel collapse (1.3), dashboard figures (1.6), creating or editing clients (4.1).
- No other file in `features/clients/`; that folder belongs to epic 4.
- No change to `store/types.ts`, `domain/` or the `MapAdapter` interface.
- Do not remove `@pending` from scenario F.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-05 | Hierarchy | Administrator | 17 nodes with the counts in the ticket's verification table; "Teleorman Cereale SRL (demo)" is at the top level | None |
| E01-REQ-05 | Collapse, expand | "Agro Group Câmpia (demo)" | Its 2 companies disappear, then return | None |
| E01-REQ-06 | Filter | Select "Agro Group Câmpia (demo)", "Agro Farm SRL (demo)", "RO900000002", "Maria Ionescu (demo)" | 16, 10, 4, 5 parcels; same 17 nodes and counts | None |
| E01-REQ-06 | Same area again | Pan away, then select a node with the same parcels, such as "RO900000004" after "Terra Dobrogea SRL (demo)" | The map fits the parcels again | None |
| E01-REQ-06 | No match | Farmer; filter names `company-01` | The store returns no parcels | The map does not move |
| E01-REQ-07 | Clear | "Agro Farm SRL (demo)" selected, press "clear filter" | 40 parcels | None |
| E01-REQ-08 | Farmer | Farmer account | "Ion Popescu (demo)" 4, RO900000006 4, nothing else | None |
| E01-REQ-08 | Company user | Company user account | Holding 10, company 10, RO900000001 6, RO900000002 4, nothing else | None |
| INV-1 | Account switch | Administrator filters, switches to farmer, then back | 4 parcels, then 40 | None |
| E01-REQ-07 | Reload | Filter active, reload | 40 parcels | None |

</frozen-after-approval>

## Code Map

- `src/features/clients/ClientTree.tsx` -- placeholder to fill. Already placed by `src/app/screens/MapExplorerScreen.tsx`.
- `src/features/clients/locale.ro.ts` -- `treeTitle` exists; `treeEmpty` becomes unused.
- `src/components/ui/PanelSection.tsx` -- title and children only; used by `ClientTree` and `LayerControls`.
- `src/store/scope.ts` -- `scopeData`; keeps the parent holding of a company user's company.
- `src/store/hooks.ts`, `src/store/index.ts` -- hooks and public exports. `useScopedData` also feeds `src/app/UserMenu.tsx`, so it must stay unfiltered.
- `src/store/slices/ui.ts`, `src/store/types.ts` -- `clientFilter`, `setClientFilter`, `ClientFilter` exist. No change.
- `src/store/slices/session.ts`, `src/store/createAppStore.ts` -- clear and do not persist the filter already. No change.
- `src/features/map-explorer/ExplorerMap.tsx` -- layers, bounds and the parcel count badge (`role="status"`).
- `src/map/MapView.tsx` -- fits when the bounds' values change, so that a boundary edit does not move the map.
- `src/features/map-explorer/ParcelTable.tsx` -- its TODO(1.5) names `useScopedData`.
- `tests/unit/access.test.ts` -- `scopedFor`, `roIdsOf` helpers. `tests/e2e/demo-accounts.spec.ts` -- account switch helper to copy.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/access.test.ts`, `src/store/scope.ts` -- test first, then add `filterParcels(scoped, filter)` for the four filter kinds, no filter, and a filter outside the scope -- the rule must hold without the UI.
- [x] `src/store/hooks.ts`, `src/store/index.ts` -- add and export `useFilteredParcels` -- one filtered source for the map and story 1.5.
- [x] `src/components/ui/PanelSection.tsx` -- add an optional `action` beside the title -- place for the "clear filter" button.
- [x] `src/features/clients/ClientTree.tsx`, `src/features/clients/locale.ro.ts` -- build the tree from `useScopedData`; replace `treeEmpty` with the new texts -- E01-REQ-05, 07, 08.
- [x] `src/features/map-explorer/ExplorerMap.tsx`, `src/map/MapView.tsx` -- draw, count and fit the filtered parcels; fit again on every new selection -- E01-REQ-06.
- [x] `src/features/map-explorer/ParcelTable.tsx` -- name `useFilteredParcels` in the TODO -- story 1.5 must read the same parcels.
- [x] `tests/e2e/client-tree.spec.ts` -- cover the matrix, except "no match" (unit).
- [x] `README.md`, `HANDOFF.md` -- describe the tree; update the story section -- docs change with the code.

**Acceptance Criteria:**
- E01-REQ-06: WHILE a filter is active, the tree shall mark the selected node visually and for assistive technology.
- E01-REQ-07: WHILE no filter is active, the tree shall not show the "clear filter" button.
- E01-REQ-05: The tree shall be usable with the keyboard alone.

## Implementation Notes

- All tasks are done. `MapView` takes the filter object as `fitTrigger`; without it the "same area again" browser test fails.
- A click on a node sends a copy of its filter, so that a second click on the same node also fits the map.
- Collapsed lists stay in the page with `hidden`, so that the nodes below keep their own expanded state.
- The "same area again" test zooms out instead of panning, because the scale bar is the only text that shows the map's position.
- At 1440 x 900 the longest names wrap to a second line; nothing is cut off.
- Review patches: mark on a collapsed row that hides the selected node, expanded state per account, reset in the filter browser test, `HANDOFF.md` corrections.
- Final gates after the patches: `npm run check` passes (59 unit tests); `npm run test:e2e` has 17 passes and 8 `@pending` skips.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-13, quick

Verdicts: high 0, medium 2, low 3, false 1, maybe-false 0. 6 findings, 4 patches, no loopback, nothing deferred.

| ID | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| Q-1 | No mark is visible when the selected node is under a collapsed one | medium | patch | `hidden` removes the selected row and no ancestor is marked, so the map stays filtered without showing by whom. The collapsed ancestor gets a visual mark. `aria-current` stays on the selected node only. |
| Q-2 | Collapsed nodes stay collapsed after an account switch | medium | patch | `holding-01` is in both scopes, so React keeps its state and the company user's tree opens as one row. The expanded state now belongs to the account. After a reset the account and its view stay, which is harmless. |
| Q-3 | "Clear filter" removes the focused button | low | reject | True, but the next Tab reaches the tree (browser test, Chromium) and no failure was shown elsewhere. Focus handling would be added for an unproven case. |
| Q-4 | `HANDOFF.md` has outdated lines | low | patch | The Story 1.1 and Replan sections were confirmed outdated. |
| Q-5 | No browser test shows that a reset clears the filter | low | patch | The rule has a unit test only. Story 1.1 gave "no screen selects anything yet" as the reason, which no longer holds. |
| Q-6 | `status: in-review` was written without approval | false | reject | Radu approved the build's status changes up to `built` in the conversation on 2026-12-13. The reviewer could not see it. |

## Design Notes

- **Builder decisions (open in the ticket):** every level starts expanded, because 17 rows fit and the counts are visible at once. The selected row has a green background and `aria-current`.
- **Separate hook:** filtering `useScopedData` itself would shrink the tree and the account menu's scope.
- **Markup:** nested lists with two native buttons per row, one to expand (`aria-expanded`) and one to select. An ARIA `tree` role would need its own arrow-key handling. RO identifiers have no expand button.
- **Counts:** an RO identifier counts its scoped parcels; every other node adds up its children.
- **Fit again:** 13 of the 17 nodes have exactly the same parcels as another node (a client with one RO identifier, for example), so the bounds' values do not change between them. `setClientFilter` receives a new object on each click; `MapView` can take it as an extra "fit again" trigger without knowing what it is.
- **Expanded state** is local to the component and is not stored.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: existing and new browser tests pass; 8 scenarios stay skipped.

**Manual checks:**
- Select "RO900000008": the map moves to its 2 parcels in Teleorman.
- Look at a 1440 x 900 screenshot of the tree: long names stay readable and the counts line up.
