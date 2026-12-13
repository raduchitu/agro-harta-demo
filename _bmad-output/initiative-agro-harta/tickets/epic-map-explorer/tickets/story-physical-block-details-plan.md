---
title: 'Users inspect a physical block'
type: feature
ticket: '4'
created: '2026-12-13'
status: done
baseline_revision: '68c8ff2de85b5cc49db8ac8d8c4641955eff22e8'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-physical-block-details.md
  - tests/e2e/features/d-physical-blocks.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-13, E01-REQ-14, E01-REQ-15, E01-REQ-16, INV-3

**Problem:** A click on the map does nothing, so a user cannot see which physical block is which.

**Approach:** The map reports the topmost drawn polygon at a click. A block click selects the block, highlights it and shows its id, locality and county in the right panel, renamed "Detalii".

## Boundaries & Constraints

**Always:**
- INV-3: features use `MapAdapter` only.
- One selection at a time: selecting a block clears the parcel, and the reverse.
- Each block click opens the right panel, also a second click on the same block.
- Turning the blocks layer off clears the block selection, not a parcel selection.
- The client filter, a drag, a zoom and a change of screen keep the selection. An account switch, a reset and a reload clear it.
- UI text is Romanian, through `t()`.

**Never:**
- No highlight, panel opening, table row or summary for a parcel (1.5). A parcel click only stores the selection.
- No change in what the browser stores, or in files of epics 2 to 5 (`features/parcel-details/` included).
- No `common.steps.ts` steps beyond the administrator sign-in (1.7).

## I/O & Edge-Case Matrix

Start: administrator, 1440 x 900, satellite, both layers on, panels open, nothing selected. "None" = no highlight and no block details.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-13 | Details | Parcels off; click IL-0001 | "IL-0001", "Amara", "Ialomița" | None |
| E01-REQ-13 | Both layers on | Click IL-0004, which has no parcels | "IL-0004", "Căzănești", "Ialomița" | None |
| E01-REQ-13 | Collapsed panel | Collapse; click a block; collapse; click it again | Opens both times with the block | None |
| E01-REQ-14 | One highlight | Parcels off; IL-0001, then IL-0003 | Only IL-0003 highlighted and described | None |
| E01-REQ-15 | Parcel on top | Select IL-0001, parcels on, click a parcel in it | None; store holds the parcel | None |
| E01-REQ-15 | Parcels off | Click the same point | IL-0001 | None |
| E01-REQ-15 | Not drawn | Farmer clicks another client's parcel in IL-0001 | IL-0001; nothing about the parcel | None |
| E01-REQ-16 | Empty map | Block selected; click outside all polygons | None; panel stays open with its empty text | None |
| E01-REQ-16 | Blocks off | Block selected; blocks off; click there; blocks on | None at each step | None |
| E01-REQ-16 | Moving | Block selected; drag; zoom out | Same block | None |
| E01-REQ-16 | Reset, switch, reload | Block selected, then each | None | None |
| E01-REQ-16 | Filter | Block selected; select "RO900000008" | Same block | None |
| E01-REQ-14 | Return | Block selected; "Clienți", then "Hartă" | Same block, highlighted | None |

</frozen-after-approval>

## Code Map

- `src/map/adapter.ts` -- contract with `onClick`, `setSelection`, `FeatureClick`, `PolygonLayer`. Frozen by story 1.7, so change it now.
- `src/map/fallback/createFallbackAdapter.ts` -- both methods throw `NotImplementedError('1.4')`. Each `PolygonLayer` has a source with its own id, plus a `-fill` and a `-line` style layer; feature ids are in `properties.id`. `nextLayerAbove` keeps `LAYER_ORDER`.
- `src/map/layers/physicalBlocks.ts` -- `BLOCK_STYLE`, dashed yellow. `cropStyle.ts`: parcels are magenta.
- `src/map/MapView.tsx` -- sends layers before the parent gets the adapter through `onReady`. No change.
- `src/store/slices/ui.ts` -- `selectBlock`, `selectParcel`, `setLayerVisible` are plain setters. `session.ts` already clears selections on a switch and a reset. Selections are not persisted.
- `src/features/map-explorer/ExplorerMap.tsx` -- holds the adapter in state; `MapExplorerLayout.tsx` holds `rightOpen`; `locale.ro.ts` has `rightPanel`.
- `src/app/screens/MapExplorerScreen.tsx` -- common parent of map, layout and right panel.
- `src/data/generateSeed.ts` -- fixed seed, so block positions are the same in tests and app. RO900000006 has parcels in IL-0001 (two of five strips) and IL-0003; its fit shows both. IL-0004 comes into view two zoom steps further out.
- `tests/e2e/map-layers.spec.ts` -- tile stubs and map image helpers to share. `smoke.spec.ts` also uses the old panel name. `playwright.config.ts` reads steps from `tests/e2e/steps/*.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/selection.test.ts`, `src/store/slices/ui.ts` -- test first: one selection at a time; blocks off clears only a block -- E01-REQ-15, 16.
- [x] `src/map/adapter.ts`, `src/map/layers/physicalBlocks.ts`, `src/map/fallback/createFallbackAdapter.ts` -- optional highlight per layer; `onClick` and `setSelection` for every layer -- E01-REQ-14, 15.
- [x] `src/features/map-explorer/BlockDetails.tsx` (new), `locale.ro.ts` -- the three values; rename the panel -- E01-REQ-13.
- [x] `src/features/map-explorer/ExplorerMap.tsx`, `MapExplorerLayout.tsx`, `src/app/screens/MapExplorerScreen.tsx` -- connect clicks, highlight, details and panel opening -- E01-REQ-13 to 16.
- [x] `tests/e2e/support/map.ts` (new), `map-layers.spec.ts`, `smoke.spec.ts` -- share the helpers, add "where is block X on the screen", use the new panel name.
- [x] `tests/e2e/physical-blocks.spec.ts` (new) -- cover the matrix.
- [x] `tests/e2e/steps/common.steps.ts`, `epic-1.steps.ts` (new), `d-physical-blocks.feature` -- implement the steps, remove `@pending`.
- [x] `README.md`, `HANDOFF.md` -- describe block selection; update the story section.

**Acceptance Criteria:**
- E01-REQ-14: The highlight shall differ from the other blocks on satellite, street and plain background, also around visible parcels.
- E01-REQ-13 to 16: Scenario D shall pass without `@pending`.
- INV-3: `npm run lint` shall report no map SDK import outside `src/map/fallback/`.

## Implementation Notes

- All tasks are done. Highlight settled on real tiles: solid cyan `#22d3ee`, 5 pixels.
- `selectBlock(null)` and `selectParcel(null)` clear only their own kind, so that story 1.5 can clear a parcel without losing a block. A click on empty map calls both.
- `tests/unit/access.test.ts` changed too: its two "clears the selections" tests selected a parcel and then a block. The second call now clears the parcel, so they would have passed without testing it. They set both values directly.
- No browser test can read the store. That a parcel click stores the parcel was checked once by hand, by exposing the store in the served module; the setters have unit tests.
- Four deliberate faults in a copy (bottom layer reported, highlight never cleared, panel opened by an effect on the selected id, blocks off keeps the selection) each made at least one browser test fail. The new tests passed four times in a row.
- Gates: `npm run check` passes (71 unit tests); `npm run test:e2e` has 43 passes and 7 `@pending` skips.
- After the review: the adapter ignores the second click of a double-click, with one more browser test. Both gates pass again: 71 unit tests, 44 browser passes, 7 skips.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-13, quick

Verdicts: high 0, medium 1, low 3, false 0, maybe-false 0. 4 findings, 2 patches, 2 rejected, no loopback, nothing deferred.

| ID | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| Q-1 | A double-click on a block while the right panel is collapsed selects the block, then clears it | medium | patch | Reproduced with 120, 200 and 300 ms between the clicks: the panel opens, the map shifts and the second click hits empty map. The adapter now ignores a click with `detail` above 1; a new test fails without this. |
| Q-2 | A double-click zoom on empty map, a parcel or another block changes the selection | low | rejected | Reproduced on empty map. The ticket protects "drags the map or presses a zoom button" and says that a click on empty map clears. A fix would delay every click or remove double-click zoom. |
| Q-3 | `HANDOFF.md` gives the status `in-progress` | low | patch | The plan was already `in-review`. Corrected. |
| Q-4 | No automated test checks that a parcel click stores the parcel | low | rejected | True. Nothing on the screen shows a selected parcel yet, so a test needs a hook in the application. The E01-REQ-17 case of story 1.5 (click parcel 001, row 001 is highlighted) covers it. |

## Design Notes

- **Highlight contract:** `PolygonLayer` gets an optional `highlight` with a stroke colour and width. The adapter draws it as a solid outline on the selected feature, inside the layer's place in `LAYER_ORDER`. The fill stays, so story 1.5 can highlight a parcel without hiding its crop colour. Colour settled by eye on real tiles.
- **Click:** query the fill layers of visible, interactive layers; the first hit is the topmost. Reading what is drawn gives the hidden, filtered and foreign parcel cases without extra rules.
- **Exclusivity lives in the store setters**, so the table of story 1.5 gets it too.
- **Panel opening:** `rightOpen` moves up to `MapExplorerScreen`, and the map reports each block click. An effect on the selected id would miss the second click on the same block.
- **Right panel:** the screen shows `BlockDetails` when a block is selected, else `ParcelPanel`. Until story 1.5, a selected parcel still shows "Nicio parcelă selectată".
- **Block position in tests:** calculated from the seed and the fit, so the application needs no test hook.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all browser tests and scenario D pass; 7 scenarios stay skipped.

**Manual checks:**
- Real tiles, a selected block with parcels, both layers on: satellite, street and off.
- Blocks only: click three blocks in different counties; then parcels on, and click a parcel in the last block.
