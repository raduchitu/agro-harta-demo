---
title: 'Users move, add and remove boundary points'
type: feature
ticket: '1'
created: '2026-12-15'
status: done
baseline_revision: 'f737fbd9f1c34aeaf8a20baee11244569332a10f'
route: full
route_source: auto
risk: high
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/tickets/story-edit-boundary.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/b-edit-boundaries.feature
  - tests/e2e/features/f-farmer-access.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-19, INV-1, INV-2, INV-3

**Problem:** Nobody can correct a parcel boundary: the toolbar, the edit session and `saveBoundary` are stubs, and the second scenario F cannot run.

**Approach:** A toolbar on the map opens a Terra Draw session for the selected parcel, checks the draft after each change, and saves or cancels. The store writes `geometryModified` only, after the access checks. The other views already follow the geometry in use.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): read through the hooks of `@/store`; `saveBoundary` checks the permission and the parcel before any change.
- INV-2 (both geometries kept): `geometryOriginal` never changes.
- INV-3 (adapter only): Terra Draw is imported only in `map/fallback/`.
- The ticket's requirements, boundaries and Notes are binding. UI text is Romanian, through `t()`.

**Never:**
- No change to a frozen file. An existing test changes only where this story changes its expected result.
- No drag of the whole parcel and no reset (3.2); no comparison, geometry tab or shared draft store (3.3).

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These are its main groups.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-01 | Edit | Drag, add, remove a point; remove from a triangle; Delete and Escape | The draft follows; three points stay; the keys change nothing | None |
| E03-REQ-01 | Start | Parcel out of view; "Parcele" off | View of a row click; "Parcele" on, also afterwards | None |
| E03-REQ-01, 03 | Highlight | Start; then save or cancel | Saved boundary with its thin line; then the cyan outline again | None |
| E03-REQ-02, INV-2 | Save | Moved point, reload | Edited boundary; original identical byte for byte | None |
| E03-REQ-03 | Cancel | Moved point | Stored data unchanged, no question | None |
| E03-REQ-04 | Shape | Crossing; three points on a line; two of three points 0,5 mm apart | Saving disabled | One message with the reason |
| E03-REQ-04 | Repeated points | Square with a point twice, or 0,5 mm from its neighbour | Valid | None |
| E03-REQ-05, INV-1 | Refusal | Foreign parcel, unknown id, no permission | Data unchanged | `AccessDeniedError` |
| E03-REQ-06 | Complex parcel | Two parts; a hole | No edit mode | Explanation |
| E03-REQ-14 | Read-only | Own parcel, no permission | No edit control | None |
| E03-REQ-15 | Follow | 001 grows above 33 ha | Table, "General", status and dashboard follow | None |
| E03-REQ-16 | No change | Open an edit | Saving disabled until the first change | None |
| E03-REQ-19 | Warning | 001 or 002 made smaller; equal at two decimals; expired policy | Names crop and policy, or only the crop; no warning for the last two | None |
| E01-REQ-32, 34 | Lock and leave | Edit open: other controls; Back; redirect | Locked; one question; the draft stays after "cancel" | None |

</frozen-after-approval>

## Code Map

- `src/features/boundary-editing/EditToolbar.tsx` -- stub, already placed on the map by `MapExplorerScreen`; receives the adapter. `locale.ro.ts` beside it is the namespace `boundaryEditing`.
- `src/map/fallback/editSession.ts` -- stub. `createFallbackAdapter.ts` (frozen) already wraps it: one session at a time, second `stop`, no clicks, `destroy`.
- `src/store/slices/geometry.ts` -- both stubs in one `v8 ignore` pair; keep the pair around `resetBoundary` only. `slices/insurance.ts` shows the pattern.
- Reuse, frozen: `parcelView` (`@/map`) with `adapter.fitBounds`, `adapter.setSelection`, `setLayerVisible`, `setBoundaryEditOpen`, `usePermission`, `useScopedData`, `useParcelSummaries` (`areaHa`), `effectiveGeometry`, `currentCrop`, `exceedsArea`, `policyTerm`, `today`, `formatHectares`, `areaHa` (`gis/area.ts`), `wgs84ToStereo70`, `Button`, `Message`. `common:save`, `common:cancel`, `common:crop.*`.
- Already built: the lock (`MapExplorerScreen`, `LayerControls`, `UserMenu`), the question and the reset of the flag (`UnsavedDialog`, `MapExplorerScreen`).
- `ExplorerMap.tsx` (frozen) sets the highlight only when the selected parcel changes, so the toolbar can clear and restore it.
- `tests/e2e/support/map.ts` (`rowView`, `drawnOnMap`, `parcelGeometry`), `policy.spec.ts` (dashboard before and after), `crops.spec.ts` (`openMapWith`), `policyRecords.test.ts` -- patterns. Do not change them.
- Demo data: 001 has 30,90 ha with a crop and a policy; 002 has 32,71 ha with a crop only; 019 and 020 belong to `user-farmer`. All are four-sided polygons, about 60 x 110 pixels after a row click.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/boundaryRecords.test.ts` (new), `src/store/slices/geometry.ts` -- tests first: save, original byte for byte, every refusal.
- [x] `tests/unit/boundaryShape.test.ts`, `src/features/boundary-editing/boundaryShape.ts` (both new) -- tests first: the shape check, and the single polygon that can be edited, or `null`.
- [x] `tests/unit/largerRecords.test.ts`, `src/features/boundary-editing/largerRecords.ts` (both new) -- tests first: the current crop and the unexpired policy that exceed the parcel.
- [x] `src/map/fallback/editSession.ts` -- the Terra Draw session.
- [x] `src/features/boundary-editing/EditToolbar.tsx`, `locale.ro.ts` -- start, hint, message, save, cancel, warning.
- [x] `tests/e2e/support/boundary.ts`, `tests/e2e/boundary-edit.spec.ts` (both new) -- every "E2E" case of the ticket, and the two drag cases below.
- [x] `tests/e2e/steps/epic-3.steps.ts` (new), `tests/e2e/features/f-farmer-access.feature` -- steps F3 and F4; remove that `@pending`. Scenario B stays `@pending` for 3.3.
- [x] `README.md`, `HANDOFF.md` -- the editor and its tests; a section for story 3.1 with what 3.2 and 3.3 can reuse.

**Acceptance Criteria:**
- E03-REQ-01: WHEN a drag ends outside the map, the editor shall end the drag there.
- E03-REQ-01: WHEN the user drags the map right after removing a point, the draft shall not change.
- E03-REQ-01: At 1440 x 900 with 15 legend entries, the legend shall cover no part of the editor (by eye).
- All other existing tests shall pass without a change.

## Implementation Notes

- Leave all changes uncommitted. Keep trial scripts and screenshots outside the repository.
- Radu approved the plan on 2026-12-15, with the status changes up to `in-review`. Later that day Radu did the manual check by hand and approved the status `done`. The commit is Radu's. Tick each task off here when it is done.
- A subagent implemented it and fixed the review findings. The diff was read, and `npm run check` and `npm run test:e2e` were run again after the fixes: 376 unit tests and 212 browser tests pass, also the second scenario F; 3 `@pending` scenarios are skipped. No frozen file and no existing test changed.
- The review's drag threshold of 5 pixels let MapLibre pan first, after 3 pixels, so a slow drag left the point beside the pointer. A press on a point now turns the panning off until the release. A test covers it.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, thorough (blind-hunter, edge-case-hunter, verification-gap, intent-alignment)

Verdicts: 9 medium, 18 low, 8 false. No intent gap and no bad plan. "Trial" is the new code in a browser, in a copy outside the repository.

| # | Lens | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | edge | A right-click that moves 1 px or more moves the point and does not remove it | medium | Patch A | Trial: with 1, 2 and 4 px the point stayed and the draft changed. With `minPixelDragDistanceSelecting: 5` all three removed it, and a normal drag still ended under the pointer. |
| 2 | blind | A repeated point of an imported boundary gives two handles in one place | medium | Patch B | Trial: a drag left a copy at the old corner, a left click added a third copy, a right-click removed one without a visible effect. The ticket counts 2 such parcels in the real file. |
| 3 | blind | The toolbar's wrapper blocks the map beside the button | low | Patch C | Trial: 20, 120 and 220 px right of the button, the element under the pointer is the empty wrapper. |
| 4 | gap | No test edits an already edited parcel | medium | Patch D | As filed: starting from `geometryOriginal` would lose the first correction, and every test would pass. |
| 5 | gap | No test checks the highlight with the coverage layer on | medium | Patch D | As filed. |
| 6 | gap | No test compares the legend of 15 entries with the editor | medium | Patch D | As filed. The criterion was checked by eye only. |
| 7 | gap | No test checks that Ctrl+R and Ctrl+S reach the browser | medium | Patch D | As filed. The ticket Notes require it. |
| 8 | gap | No test opens a boundary that crosses itself or has heights | medium | Patch D | As filed. The ticket Notes require the first. |
| 9 | gap | No test checks the warning for a user without the permission | medium | Patch D | As filed. |
| 10 | blind | Four documented behaviours have no test: one-part `MultiPolygon`, imported crossing, read-only user, warning that ends | medium | Patch D | The second and third are findings 8 and 9. A search of `tests/` finds none for the other two. |
| 11 | blind | A reload or a closed tab loses the draft without a question | low | Rejected | True, and the same for every form of the application. The owner's decision names another screen only. The fix is a new handler. |
| 12 | edge | The same: no `beforeunload` | low | Rejected | See 11. |
| 13 | blind | A refused start gives no feedback | false | Rejected | No path to it was shown: every ring in the application is closed with at least four positions, and the session rounds it first. It then fails loudly. |
| 14 | edge | The same: `startEdit` throws for an unclosed or short ring | false | Rejected | See 13. |
| 15 | blind | A failed save is silent; with full storage, "Renunță" keeps the new boundary | low | Rejected | AD-10: the owner accepted the browser's raw error for saves outside an import. The comment in the code is about a refusal by the store, and is correct. |
| 16 | edge | The same, for full storage | low | Rejected | See 15. |
| 17 | blind | The editor has no cleanup of its own | false | Rejected | The reviewer found no path to it either. `destroy` ends the session, and the screen clears the flag. |
| 18 | blind | No keyboard editing, and the focus is lost at start and end | low | Rejected | True. The requirements describe a mouse editor, and the fix is new behaviour. `HANDOFF.md` names the limit. |
| 19 | blind | The shape check is outside the coverage gate | low | Rejected | The same for `cropForm.ts` and `policyForm.ts`. `vite.config.ts` is frozen. |
| 20 | blind | The reload step works for parcel 019 only | low | Rejected | Scenario B is still `@pending`; story 3.3 writes its steps, and `HANDOFF.md` says so. |
| 21 | blind | `EditSession.replace` has no use and no test | low | Rejected | The frozen interface requires it. `HANDOFF.md` says that nothing uses it. |
| 22 | blind | The store does not check the shape | false | Rejected | E03-REQ-04 places the check in the editor, and the only caller checks. The other actions work the same way. |
| 23 | edge | A late `contextmenu` event (Windows) turns the next left click into a removal | false | Rejected | Trial: four points before and after. Terra Draw ignores that event by default. |
| 24 | edge | After a wheel zoom or arrow keys over a point, a drag without a mouse move moves the point | low | Rejected | Trial: true, with the point 13 px away instead of 10. Any mouse move ends it, and the fix is another handler. |
| 25 | edge | `pointercancel` leaves the drag open | low | Rejected | Comes from touch, which is not part of the demo now. The fix reaches into Terra Draw's state. |
| 26 | edge | Shift and a drag also draw a zoom box | low | Rejected | Nothing asks the user to hold Shift, and the draft stays correct. |
| 27 | edge | After a removal, a drag can start from the new middle point under the pointer | false | Rejected | A small point is then visible there, and dragging it adds a point as the hint says. The criterion is about the old target. |
| 28 | intent | "Too few points" and "no area" are tested as results, not as messages | low | Rejected | The ticket asks for a unit test. The message keys are typed, so a missing text does not compile. |
| 29 | intent | The limits of the warning are tested in the function only | low | Rejected | The ticket asks for a unit test. |
| 30 | intent | `expectSavedPoints` reads the stored data, not the drawn map | low | Rejected | The highlight and the draft are checked as pixels in other tests. |
| 31 | intent | No test for the imported crossing, the refused start, the one-part `MultiPolygon`, `replace` | false | Rejected | No new claim: see 8, 13, 10 and 21. |
| 32 | intent | No test for a read-only user with a complex parcel or a warning | low | Patch D | The warning is finding 9. The explanation goes into the same test. |
| 33 | intent | No test checks the coverage layer after a save | low | Rejected | It uses the same status and geometry as the table, which is checked; story 2.5 tests the layer. |
| 34 | intent | The limit of 40 px in `HANDOFF.md` was calculated, not seen | low | Rejected | Measured after the review: 43 px of the parcel, with the crossing message and the warning together. Moving the map shows the points again, so it stays a known limit. |
| 35 | intent | The reload step is fixed to parcel 019 | false | Rejected | No new claim: see 20. |

Patches A to D are applied. Nothing was deferred. The patches had no second review by the four lenses.

## Design Notes

- **Trial, 2026-12-15:** Terra Draw 1.40 with the fallback map, in a copy outside the repository. The options in the ticket Notes work. Dragging, adding and removing each report `finish`; the third point stays; a crossing boundary opens.
- **Two defects found there, with fixes that worked:** after a removal, a drag without a mouse move first moves another point, so deselect and select the feature again. A release outside the map leaves the point on the pointer, so capture the pointer on `pointerdown`. Also, `stop` leaves the "move" cursor: remove it.
- **Session:** a `TerraDrawRenderMode` named `parcel` for the polygon, plus the select mode with `selfIntersectable`, `pointerDistance: 10`, `keyEvents: null`, `allowManualDeselection: false` and `dragEventThrottle: 0`. Call `onChange` on `finish`, not for each mouse move. Round to 9 decimals and drop any height. If `addFeatures` refuses, stop Terra Draw and throw.
- **Change:** compare the draft with the first draft of the session, not with the stored boundary, which is not rounded.
- **Save** writes the draft that was checked, first to the store, then ends the session.
- **Shape check:** in metres (Stereo 70). Merge neighbours closer than 1 mm, then test: fewer than three points, crossing (`@turf/kinks`), no area (`exceedsArea(area, 0)`). Crossing comes before area, because a symmetric "8" has an area of zero.
- **State:** local to the toolbar. Story 3.3 moves the draft to a shared store when it needs one.
- **Place:** to the right of the labels, past the width of the legend, so that its height does not matter.
- **Colour:** an orange-red that `drawnOnMap` does not count as the highlight, the parcels or the blocks.
- **Who sees what:** the warning has no control, so every user who selects the parcel sees it. The explanation for a complex parcel needs the permission.
- **One part:** a `MultiPolygon` with one part and no hole can be edited, and is saved as a `Polygon`.

## Verification

**Commands:**
- `npx vitest run tests/unit/boundaryRecords.test.ts tests/unit/boundaryShape.test.ts tests/unit/largerRecords.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, also the second scenario F; 3 `@pending` scenarios stay skipped.

**Manual checks:**
- As the farmer, move one point of an owned parcel, save and reload.
- Screenshots at 1440 x 900, coverage layer on, all panels open: the hint, a crossing shape, the warning for a crop and a policy; the draft on satellite, street and no base map.
