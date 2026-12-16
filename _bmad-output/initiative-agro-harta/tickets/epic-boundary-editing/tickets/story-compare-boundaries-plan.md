---
title: 'Users compare the original and the edited boundary'
type: feature
ticket: '3'
created: '2026-12-16'
status: done
baseline_revision: '5013cc4a9f4b493ea8391ece626a55eb232a8a91'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/tickets/story-compare-boundaries.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/b-edit-boundaries.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-17, E03-REQ-18, E03-REQ-21, INV-2, INV-3

**Problem:** A user cannot see what an edit changed: the geometry tab is empty, the comparison layers are stubs and scenario B is `@pending`.

**Approach:** Calculate added and removed land from the imported boundary and the draft or saved one. Show it as three map layers with a legend and as figures in "Modificări contur". Comparison is on during an edit; afterwards a switch on the map controls it.

## Boundaries & Constraints

**Always:**
- INV-2 (both geometries kept): the comparison only reads; it writes no stored data.
- INV-3 (adapter only): the layers go through `PolygonLayer`.
- The ticket's requirements, boundaries and Notes are binding. UI text is Romanian, through `t()`.
- The three layers exist from the first render, hidden with `visible: false`, and are never interactive.

**Never:**
- No change to a frozen file, or to what the editor saves, cancels and resets.
- No comparison of several parcels; no fix for the two known limits in the ticket Notes.
- No change to an existing test, except those listed under Tasks.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-10 | Outlines | Edited parcel, comparison on | Imported outline in its own style; legend: imported boundary, added, removed land | None |
| E03-REQ-11 | Land | One point outwards, one inwards | Added and removed land in two colours | None |
| E03-REQ-11 | No change | Draft equal to the import, rounded | No added and no removed land | None |
| E03-REQ-12 | Figures | Parcel grew; shrank; moved 100 m | `+`; `-`; `0,00` without a sign | None |
| E03-REQ-13 | Draft | Release a point; then cancel | Overlays and figures follow the draft, then the saved data | None |
| E03-REQ-13 | Invalid draft | Crossing shape | `–` for edited area and difference; no overlays; imported outline and legend stay | Back with a valid shape |
| E03-REQ-13 | Leaving | Draft lost by leaving the map | Details screen shows the saved figures | None |
| E03-REQ-17 | No edit | Never edited; after a reset | Imported area and a text that says so | None |
| E03-REQ-18, 21 | Switch | Edit, save, switch on, off | On during the edit without a switch; then off; on; off | None |
| E03-REQ-21 | Kept position | Switch on, select another edited parcel | Comparison on for that parcel | None |
| E03-REQ-21 | Useless switch | No edited boundary, no edit | Disabled, no comparison | None |
| E03-REQ-21 | Reader | No edit permission, own edited parcel | Switch works; no edit or reset control | None |

</frozen-after-approval>

## Code Map

- `src/gis/areaDiff.ts` -- stub in a `v8 ignore` pair; the `AreaDiff` type fits as it is. `areaHa` in `gis/area.ts` is the only area calculation.
- `src/map/layers/comparison.ts` -- stub, exported by the frozen `map/index.ts`, so the name stays; the parameters may change. `insurance.ts` and `insuranceLayer.test.ts` are the patterns.
- `src/map/fallback/editSession.ts` -- `COORDINATE_DECIMALS` (9).
- `src/features/boundary-editing/` -- `EditToolbar.tsx` holds the open edit in local state (`OpenEdit`); `useComparisonLayers.ts` and `GeometryTab.tsx` are stubs, already wired in `MapExplorerScreen` and `parcelTabs.ts`. `shapeProblem` says whether a draft can be saved.
- `GeneralTab.tsx` -- pattern for figures: `PanelSection` with a `dl`, `formatHectares`, `NO_VALUE`.
- `MapLegend` draws `strokeWidth`, `fillOpacity` and `dashed` of each entry.
- `tests/e2e/support/boundary.ts` -- `startEdit`, `drag`, `cornersOnMap`, `colourOnMap`, `storedParcel`. `drawnOnMap` in the frozen `support/map.ts` counts red < 110, green > 150, blue > 180 as the highlight.
- `tests/e2e/steps/epic-3.steps.ts` -- the reload step checks parcel 019 only.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/areaDiff.test.ts`, `src/gis/areaDiff.ts`, `src/map/fallback/editSession.ts` -- tests first: growth, shrinkage, both, no change after rounding for every demo parcel, added minus removed. Remove the `v8 ignore` pair; share the number of decimals.
- [x] `tests/unit/comparisonLayers.test.ts`, `src/map/layers/comparison.ts` -- three layers in every state: hidden, without overlays, complete; three legend entries.
- [x] `src/features/boundary-editing/comparisonStore.ts`, `useComparison.ts`, `useComparisonLayers.ts` -- the shared open edit and switch, the compared boundaries, the memoised layers.
- [x] `EditToolbar.tsx`, `GeometryTab.tsx`, `locale.ro.ts` -- the switch, the figures, the texts.
- [x] `tests/e2e/support/boundary.ts`, `tests/e2e/boundary-comparison.spec.ts` (new) -- every "E2E" case of the ticket.
- [x] `tests/e2e/boundary-edit.spec.ts` -- only three existing tests change: "the longest legend covers no part of the editor" expects 18 entries; "an edit turns the parcel layer on, and it stays on" looks for any parcel outline on the map; "the highlight is away during each edit and back after it" (two runs) looks for the imported outline where the draft left it.
- [x] `epic-3.steps.ts`, `b-edit-boundaries.feature` -- steps B2 to B5 and the last step; the reload step uses the selected parcel; remove `@pending`.
- [x] Colours -- compare by eye at 1440 x 900 on the three base maps, coverage off and on, and in a second edit.
- [x] `README.md`, `HANDOFF.md` -- the comparison and its tests; a section for story 3.3.

**Acceptance Criteria:**
- E03-REQ-10: At 1440 x 900 with 18 entries, the legend shall be narrower than 176 pixels and cover neither the editor nor the parcel count.
- All other existing tests shall pass without a change.

## Implementation Notes

- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`. The status `done` and the commit are Radu's.
- Radu ran scenario B by hand on 2026-12-16 and approved the status `done`.
- Leave all changes uncommitted, and do not change the status in this file. Keep trial scripts and screenshots outside the repository. Tick each task off here when it is done.
- A subagent implemented it and fixed the review findings. The diff was read, and `npm run check` and `npm run test:e2e` were run again after the fixes: 443 unit tests and 239 browser tests pass; 2 `@pending` scenarios are skipped. No frozen file changed.
- Beyond the plan: eight helpers moved from `boundary-edit.spec.ts` to `support/boundary.ts`, `blendedColour` is exported, and the figures have the heading "Contur importat și modificat".
- The imported boundary is a white line on a wider black one, because no single colour is readable on all three base maps. It covers the cyan highlight where both boundaries are the same.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, quick

Verdicts: 1 medium, 1 low. No intent gap, no plan change, nothing deferred. Both are fixed; the patch had no second review by the lens.

| # | Lens | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | quick | On the street map the dashed white imported outline is hard to see; the ticket asks that it can be told apart on both base maps | medium | Patch | Reproduced with real tiles: with a crossing draft there is no changed land, and the white dashes almost disappear on the street map. White has a CIEDE2000 distance of 11 to the street map; no single colour has more than 22 to every background. Of teal dashes, blue dashes and a solid white line with a dark edge, only the last was readable on all three base maps. |
| 2 | quick | The comment on the sign of `AreaDiff.differenceHa` was removed | low | Patch | True; the tab formats the sign directly. One line to put back. |

## Design Notes

- **One source for the draft:** the whole `OpenEdit` moves from `BoundaryEditor` to a small Zustand store in the feature folder, beside `switchedOn`. Toolbar, layers and tab read it there. It is not persisted.
- **Reset on leaving:** `useComparisonLayers` lives as long as the map screen, so its effect cleanup clears the store. This ends a lost draft and turns the switch off.
- **Rounding:** `areaDiff` rounds both boundaries to the session's decimals for the land only; the figures use the exact geometry. Checked on 2026-12-16: no false land for the 40 demo parcels, and in 19,691 random valid drafts no error and at most 0,005 ha between the figures and the land.
- **Overlays without an outline** (`strokeWidth: 0`), because an added point that was not moved gives a sliver. Fill weak enough to show the saved outline through it.
- **Sign:** `Intl.NumberFormat('ro-RO', { signDisplay: 'exceptZero' })` with two decimals, in the feature; `format.ts` is frozen.
- **Switch:** a checkbox like the layer toggles, on white, below the buttons, for every user. A disabled switch keeps its position and shows it.
- **Texts:** switch "Compară cu conturul importat"; legend "Contur importat", "Teren adăugat", "Teren eliminat"; figures "Suprafață importată", "Suprafață modificată", "Diferență"; "Parcela nu are un contur modificat."

## Verification

**Commands:**
- `npx vitest run tests/unit/areaDiff.test.ts tests/unit/comparisonLayers.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, scenario B included; 2 `@pending` scenarios stay skipped.

**Manual checks:**
- Run scenario B by hand.
- Screenshots for the two "By eye" rows of the ticket.
