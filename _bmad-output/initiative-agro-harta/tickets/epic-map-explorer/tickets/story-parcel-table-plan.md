---
title: 'Users select a parcel on the map or in the table'
type: feature
ticket: '5'
created: '2026-12-13'
status: done
baseline_revision: '69230dd8e8777f637f5fff05df4e295ba1201446'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-parcel-table.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/b-edit-boundaries.feature
  - tests/e2e/features/c-agricultural-data.feature
  - tests/e2e/features/e-insurance-coverage.feature
  - tests/e2e/features/f-farmer-access.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-17, E01-REQ-18, E01-REQ-19, E01-REQ-20, E01-REQ-21, INV-1, INV-3

**Problem:** A click on a parcel stores it but shows nothing, and the table panel is empty. Users cannot find a parcel or see its crop and coverage.

**Approach:** Fill the table (sort, search, three filters), share one selection between table and map, and show a summary of the selected parcel in the right panel.

## Boundaries & Constraints

**Always:**
- INV-1: rows, filter options and summary come from the scoped hooks. INV-3: features use `MapAdapter` only.
- One selection at a time. Empty map, an account switch and a demo reset clear it.
- The table's search and filters narrow the table only. The selection stays when they hide its row.
- Search, filters and sort order last until the user leaves the map screen. An account switch or a reset clears search and filters.
- Columns: number, owner, RO identifier, county, locality, area, crop, status. First order: by number.
- Search covers number, owner, RO identifier and locality, without case or diacritics; no typo tolerance.
- Status names: "Asigurată", "Neasigurată", "Necesită atenție". Area from `areaHa(effectiveGeometry)`.
- A click on the map opens a collapsed right panel, never a collapsed table.
- Decision, owner, 2026-12-13 (during the build): a row click shows the parcel in the middle of the map at a fixed scale, where the scale bar reads "500 m". A parcel too large for that view is shown completely, at a smaller scale. A very small parcel is enlarged until it takes about 50% of the map height or width. This replaces "fills most of the map height or width" in the ticket.

**Never:**
- No detail tabs (2.1), crop colours (2.2), coverage layer (2.5) or Excel export (5.3).
- No change in what the browser stores (AD-10), or in files of other epics, except the summary in `features/parcel-details/`.

## I/O & Edge-Case Matrix

Start: administrator, 1440 x 900, satellite, both layers on, panels open, no filter, nothing selected. The ticket's Verification table has the full cases.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-17 | Map click | Zoom to RO900000007; click 001, then 003 | Only that row highlighted and in view; map still | None |
| E01-REQ-17 | Hidden row | Search "Nuci"; click 001 | Search and filters cleared; row 001 in view | None |
| E01-REQ-17 | Row not hidden | Search "Moara"; click 001 | Search stays | None |
| E01-REQ-17 | Collapsed table | Collapse; click 033; open | Stays collapsed, then row 033 in view | None |
| E01-REQ-18 | Row click | Row 030; drag away; row 030 again | 030 highlighted, completely in view, scale bar "500 m", both times | None |
| E01-REQ-18 | Very small parcel | Row of a parcel whose longer side is 200 m | It takes about 50% of the map height or width; scale bar below 500 m | None |
| E01-REQ-18 | Layer off | Parcels off; row 030 | Layer on, 030 highlighted | None |
| E01-REQ-18 | Turn layer off | Row 030; parcels off, then on | Nothing selected; 40 rows | None |
| E01-REQ-18 | Client filter | Row 030; "Agro Farm SRL", clear / "RO900000008" | Selection gone for good / kept | None |
| E01-REQ-19 | Sort | Search "Amara"; area up, then down | 020, 019, 018, 017, 016; reverse | None |
| E01-REQ-19 | Column order | Each column, both directions | Area by value, "9" before "10", Romanian alphabet | None |
| E01-REQ-19 | Filters | "Ialomița", "Grâu", "Necesită atenție" | 10 rows; 016, 019, 023, 025; 016, 025 | None |
| E01-REQ-19 | Client filter | "Agro Farm SRL (demo)" | 10 rows, as on the map | None |
| E01-REQ-19 | Accents | "STEFAN voda" | 013, 014, 015 | None |
| E01-REQ-19 | Selection kept | Row 030; search "Amara"; clear | Highlight, summary and map unchanged throughout | None |
| E01-REQ-19 | No match | "Ilfov" and "Amara" | Message with a button that restores 40 rows | None |
| E01-REQ-19 | Switch, reset | Filter "Constanța"; switch to farmer | Filters cleared, 4 rows | None |
| E01-REQ-20 | Summary | Select 001 | 001, Maria Ionescu (demo), RO900000007, 30,90 ha, Porumb, Asigurată | None |
| E01-REQ-20 | Collapsed panel | Select on map, collapse, select a row | Opens both times; parcel completely in view | None |
| E01-REQ-20 | Edited boundary | `geometryModified` set | Its area everywhere | None |
| E01-REQ-20 | No crop | No crop record | Dash; a crop filter hides the row | None |
| E01-REQ-21 | Foreign parcel | Farmer; search "001" | 4 rows before, none after | None |
| E01-REQ-18 | Block, empty map | Row 017; click IL-0001 / empty map | Row loses its highlight | None |
| E01-REQ-17 | Return | Row 030; "Clienți"; "Hartă" | Still selected, row in view | None |

</frozen-after-approval>

## Code Map

- `src/store/slices/ui.ts`, `session.ts`, `types.ts` -- selection setters; `CLEARED_SELECTIONS` runs on a switch and a reset. `createAppStore.ts` persists only `data` and `currentUserId`: no change.
- `src/store/scope.ts` -- `scopeData`, `filterParcels`; `guards.ts` -- `currentUser`. `hooks.ts` -- `useScopedData` (unfiltered), `useFilteredParcels`.
- `src/domain/parcel.ts`, `coverage.ts`, `src/gis/area.ts`, `src/lib/dates.ts` -- `effectiveGeometry`, `currentCrop`, `coverageStatus`, `areaHa`, `today`. Reuse.
- `src/map/layers/parcels.ts` -- has no `highlight`; `physicalBlocks.ts` has the cyan `BLOCK_HIGHLIGHT`. `setSelection` already works for every layer and ignores a missing one.
- `src/map/fallback/createFallbackAdapter.ts` -- `fitBounds` uses the map's last known size, which is stale while a panel opens.
- `src/features/map-explorer/ExplorerMap.tsx` -- click handler and fits; `MapExplorerLayout.tsx` holds `bottomOpen`, table panel `h-44`.
- `src/app/screens/MapExplorerScreen.tsx` -- connects map, table and panels. `ParcelPanel` is also used by `ParcelScreen`.
- TanStack Table 9.3: `useTable`, `tableFeatures`; read `node_modules/@tanstack/react-table/skills/` and `table-core/skills/`, not v8 examples.
- `tests/e2e/support/map.ts` -- `fitTo`, `drawnOnMap` (finds cyan), `blockDetails` (all `definition`s in the panel, so it also matches the summary). `getByRole('status')` must stay unique on the screen.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/selection.test.ts`, `src/store/types.ts`, `slices/ui.ts`, `slices/session.ts` -- tests first: parcels off and an excluding client filter clear the parcel; add `parcelFilters` with a setter, cleared on switch and reset -- E01-REQ-18, 19.
- [x] `tests/unit/parcelSummary.test.ts`, `src/store/parcelSummary.ts` (new), `hooks.ts`, `index.ts` -- one function gives owner, RO code, area, crop and status; scoped hook `useParcelSummaries` -- E01-REQ-20, 21.
- [x] `tests/unit/parcelRows.test.ts`, `src/features/map-explorer/parcelRows.ts` (new) -- pure filter and column comparison -- E01-REQ-19.
- [x] `src/lib/locale.ro.ts`, `src/lib/format.ts` (new) -- shared crop and status names; hectares as "30,90".
- [x] `src/map/layers/parcels.ts`, `physicalBlocks.ts`, `createFallbackAdapter.ts` -- shared highlight; resize before a fit -- E01-REQ-18.
- [x] `src/features/map-explorer/ParcelTable.tsx`, `ParcelFilterBar.tsx` (new), `locale.ro.ts` -- table, filters, message, reveal and scroll -- E01-REQ-17, 19.
- [x] `ExplorerMap.tsx`, `MapExplorerLayout.tsx`, `MapExplorerScreen.tsx` -- connect clicks, highlight, zoom and panel opening -- E01-REQ-17, 18, 20.
- [x] `src/features/parcel-details/ParcelPanel.tsx`, `locale.ro.ts` -- summary -- E01-REQ-20.
- [x] `tests/e2e/support/map.ts`, `parcel-table.spec.ts` (new), `physical-blocks.spec.ts` -- cover the matrix; a click on a parcel now shows its summary.
- [x] `tests/e2e/steps/common.steps.ts`, `epic-1.steps.ts`, `f-farmer-access.feature` -- first scenario F without `@pending`.
- [x] `README.md`, `HANDOFF.md` -- describe the table; update the story section.

**Acceptance Criteria:**
- E01-REQ-18: The highlight shall differ from neighbouring parcels on satellite, street and plain background.
- E01-REQ-17, 18: WHEN five parcels are selected alternately on the map and in the table, the two views shall agree each time.
- E01-REQ-21: The first scenario F shall pass without `@pending`.
- INV-3: `npm run lint` shall report no map SDK import outside `src/map/fallback/`.

## Implementation Notes

- Leave all changes uncommitted, and leave the statuses of the plan and the ticket as they are. Tick each task off here when it is done.

- All tasks are done. The owner changed the row-click zoom three times during the build; the last version is under "Always".
- Outside the task list: `tests/e2e/map-layers.spec.ts` allows more Tab presses, because the table adds over 50 controls.
- Gates after the review fixes: `npm run check` passes (112 unit tests); `npm run test:e2e` has 70 passes and 6 `@pending` skips.
- Not tested: a parcel too large for the "500 m" view. The demo data has none.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-13, quick

Verdicts: high 0, medium 1, low 4, false 0, maybe-false 0. 5 findings, 2 patches, 3 rejected, no loopback, nothing deferred.

| ID | Finding | Verdict | Route | Evidence |
|---|---|---|---|---|
| Q-1 | The ticket still says that the parcel fills most of the map | low | rejected | True, and the code follows the later owner decision in this plan. No code defect; the ticket text is the owner's to change, so the change is proposed to Radu. |
| Q-2 | "No match" and its button also appear for a client without parcels | low | rejected | True of the code, but every client has parcels now. Reachable with E04-REQ-05 (an RO identifier with 0 parcels). Named in `HANDOFF.md`. |
| Q-3 | A crop filter stays active when its option disappears from the list | low | rejected | True of the code, but nothing edits a crop now, and the button in the message recovers it. Reachable with story 2.2. Named in `HANDOFF.md`. |
| Q-4 | Scenario F checks only the parcel count, not what the map draws | medium | patch | Confirmed: the label is `parcels.length`. Scenario F is the proof of INV-1 and part of the Definition of Done. |
| Q-5 | One README line is over 100 characters | low | patch | Confirmed. |

## Design Notes

- **Filters in the store, not persisted:** a demo reset keeps the same user, so a component cannot detect it. The session slice already clears `clientFilter` in the same way. `MapExplorerScreen` clears them when it unmounts. The sort order stays in the table component.
- **Zoom:** a row click passes a new `Bounds` array to `ExplorerMap`, which fits it in an effect. A second click on the same row gives a new array, so the map fits again. Saving a boundary does not. `fitBounds` gets an optional largest zoom, and a row click passes 13: 6.4 to 6.9 metres per pixel in Romania, so the scale bar reads "500 m" whatever the size of the map. "Very small" means a longer side under 300 m, about 45 pixels at that scale (builder's limit; the shortest demo parcel is 650 m). Such a parcel has no largest zoom, and its box gets a third of its size on each side: with the padding of the fit, the parcel then takes about half the map. One pure function in `src/map/bounds.ts` returns the bounds and the largest zoom for a parcel. The fit of the client filter stays as it is.
- **Reveal:** `ParcelTable` exposes `reveal(parcelId)` by ref. It clears filters that hide the row and scrolls, also when the parcel is already selected. Scrolling also runs when the table opens or mounts, but not after a sort or a filter.
- **Rows:** `aria-current` marks the row, as in the client tree. The number is a button, so that the keyboard can select a row.
- **Coverage layer:** `ExplorerMap` treats a click on `insurance` as a parcel click and sends that layer the selection (for 2.5).
- **Highlight:** the cyan block highlight, shared, because only one thing is selected at a time.
- **Panel height:** 256 pixels instead of 176, about six rows.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all browser tests, scenario D and the first scenario F pass; 6 scenarios stay skipped.

**Manual checks:**
- Real tiles: select row 017 on satellite, street and off; compare with 016 and 018.
- Table and summary at 1440 x 900: no cut text, no sideways scrolling.
