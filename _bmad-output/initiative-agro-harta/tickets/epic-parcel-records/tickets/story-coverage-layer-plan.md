---
title: 'Users see insurance coverage on the map'
type: feature
ticket: '5'
created: '2026-12-15'
status: done
baseline_revision: '15acd1a6d453bebd2444af747303ff461ca1412a'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-coverage-layer.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/e-insurance-coverage.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-15, E02-REQ-16, E02-REQ-17, INV-1, INV-3

**Problem:** The map does not show which parcels are insured. The status is only in the table and in the parcel details, and `insuranceLayer` is a stub.

**Approach:** Build the coverage layer: each parcel of the client selection in green, red or orange by its status, with three legend entries. It is off at the start. The map explorer already has the toggle, the click and the highlight; they work once the layer is supplied.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): read parcels and statuses through the hooks of `@/store`.
- INV-3 (adapter only): the feature builds a `PolygonLayer`; no map SDK.
- The ticket's requirements, boundaries and Notes are binding.
- The status comes from `coverageStatus`, through the parcel summaries (AD-7).

**Never:**
- No change to a frozen source file, a crop colour, the parcel outline, the highlight or the layer order.
- No policy form and no content in the insurance tab (2.6). No filters or figures by insurance (5.2).
- `@pending` stays on scenario E: story 2.6 completes it and writes its steps.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These are its main groups.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-15 | Start | Open the map | Toggle "Asigurări" exists and is off; no coverage colour or entry | None |
| E02-REQ-15 | Colours | Administrator; layer on | 001 green, 002 red, 004 orange, as in the table | None |
| E02-REQ-15 | Client | Layer on; "Agro Farm SRL (demo)" | Only its 10 parcels have coverage colours | None |
| E02-REQ-15 | Edited boundary | Parcel with `geometryModified` | The layer draws the edited boundary | None |
| E02-REQ-16 | Legend | Layer on, then off | "Asigurată", "Neasigurată", "Necesită atenție" appear, then disappear | None |
| E02-REQ-16 | Missing status | "RO900000008" has no orange parcel | Still three status entries | None |
| E02-REQ-17 | Click | Parcel layer on or off; click 002 | 002 selected in table and panel, and highlighted | None |
| E02-REQ-17 | Layer off again | Parcels off; 002 selected; coverage off | 002 stays selected | None |
| INV-1 | Farmer | Layer on | Only 019 green, 020 and 024 red, 025 orange | None |

</frozen-after-approval>

## Code Map

- `src/map/layers/insurance.ts` -- stub `insuranceLayer(parcels, statusOf, visible)`, already exported by the frozen `map/index.ts`. Keep the signature.
- `src/features/insurance/useInsuranceLayers.ts` -- stub that returns no layers; `MapExplorerScreen` already uses it. The result must be memoised.
- `src/map/layers/parcels.ts` -- the pattern to follow: `effectiveGeometry`, parcel ids as feature ids, `SELECTION_HIGHLIGHT`.
- `src/map/layers/cropStyle.ts` -- the outline (`#f21bd8`, 1.5) is inside `parcelStyle`. Owned by this epic.
- Reuse: `useFilteredParcels` (client selection), `useParcelSummaries` (`status` of each scoped parcel), `useUi` with `visibleLayers.insurance`. Status names: `common:coverage.*`.
- Frozen, already done: the toggle in `LayerControls.tsx`; click, `setSelection` and legend in `ExplorerMap.tsx`; `setLayerVisible` keeps the selection for this layer.
- `tests/e2e/support/map.ts` -- frozen helpers: `fitTo`, `fittedView`, `rowView`, `clickMiddle`, `drawnOnMap`. Its limits for the yellow blocks can also match the orange: do not use `blocks` of `drawnOnMap` with the coverage layer on.
- `tests/e2e/crops.spec.ts` -- `openMapWith`, `colourOnMap`, `blendedColour`: patterns for stored data and for the colour of a parcel.
- `tests/e2e/map-layers.spec.ts` -- the toggle count, and the check that the legend covers no other label.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/insuranceLayer.test.ts` (new), `src/map/layers/insurance.ts`, `src/map/layers/cropStyle.ts` -- tests first: fill by status, shared outline, edited boundary, three entries also without parcels, hidden layer still supplied. Export the outline from `cropStyle.ts` and use it in both layers.
- [x] `src/features/insurance/useInsuranceLayers.ts` -- supply the layer from the first render, also while it is off.
- [x] `tests/e2e/map-layers.spec.ts` -- only the number of toggles, from two to three, with the test name (known change in the ticket).
- [x] `tests/e2e/support/colours.ts` (new), `tests/e2e/coverage-layer.spec.ts` (new) -- every "E2E" case of the ticket.
- [x] `README.md`, `HANDOFF.md` -- the layer, its legend, the tests; a section for story 2.5 with what 2.6 and 5.2 can reuse.

**Acceptance Criteria:**
- E02-REQ-15: WHILE both layers are on, the three statuses shall be told apart over each of the 10 crop colours and "no crop", on satellite, street and off (by eye).
- E02-REQ-16: WHILE all layers and panels are on at 1440 x 900, the 15 legend entries shall be completely visible and cover no other label.
- E02-REQ-15: WHILE the parcel layer is off, parcels of each status shall have the outline of the parcel layer (unit, by eye).
- All other existing tests shall pass without a change.

## Implementation Notes

- Leave all changes uncommitted, and leave the statuses of the plan and the ticket as they are. Tick each task off here when it is done. Keep trial scripts and screenshots outside the repository.
- Radu approved the plan on 2026-12-15, with the status changes up to `in-review`, and later the status `done`. The commit is Radu's.
- A subagent implemented it. The diff was read, and `npm run check` and `npm run test:e2e` were run again afterwards: 292 unit tests and 157 browser tests pass, 5 `@pending` scenarios are skipped.
- No frozen source file changed. The only existing test that changed is the toggle count in `tests/e2e/map-layers.spec.ts`.
- Checked by eye on screenshots at 1440 x 900: 33 parcels, each crop and "no crop" under each status, on the three base maps; a selected parcel; the legend with 15 entries. Red over corn and soybean leans purple and orange over rapeseed leans yellow, but neither looks like another status.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, quick

Verdicts: 1 low. The reviewer read the code and ran no tests.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| The plan says `in-review`, but `HANDOFF.md` says "not reviewed; the statuses are unchanged", and no approval of the change is recorded | low | Patched | The handoff text was out of date and is corrected. The status itself is right: Radu's approval of the plan covered it, and the Implementation Notes now record that. |

## Design Notes

- **Shades:** start with green `#16a34a`, red `#b00020`, orange `#ffa600` at an opacity of 0.7. By calculation over every crop colour on six backgrounds, the two closest colours of different statuses differ by 28 (CIEDE2000). A common red and orange (`#dc2626`, `#f97316`) fall to 4: red over rapeseed looks like orange over two-row barley. Adjust by eye if needed, and record the final values here. **Final, 2026-12-15:** the start values, unchanged after the check by eye on the three base maps.
- **Legend:** three fixed entries, not built from the parcels, because all three must show when a status is missing.
- **Status lookup:** the hook makes a map from parcel id to status out of the summaries, so the map and the table cannot disagree.
- **Test helpers:** `colourOnMap` exists twice, in `crops.spec.ts` and `epic-2.steps.ts`. The new spec and story 2.6 need it too, so it goes into the new `support/colours.ts`. The two old copies stay: the architecture allows a change to an existing test only where the expected result changes.

## Verification

**Commands:**
- `npx vitest run tests/unit/insuranceLayer.test.ts tests/unit/cropStyle.test.ts tests/unit/legend.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass; 5 `@pending` scenarios stay skipped.

**Manual checks:**
- Screenshots at 1440 x 900 with stored data that has each crop type and "no crop" under each status: both layers on the three base maps, coverage alone, a selected parcel, and the full legend.
- Compare the colours of five parcels with the status column of the table.
