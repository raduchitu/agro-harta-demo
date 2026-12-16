---
title: 'Users move a whole parcel or restore the original'
type: feature
ticket: '2'
created: '2026-12-16'
status: done
baseline_revision: '3bf629cbc24e7cfbca4061ca7ed54d5dfd1bcea2'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/tickets/story-move-and-reset.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-05, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-14, E03-REQ-15, E03-REQ-20, INV-1, INV-2, INV-3

**Problem:** A user can correct single points only, and cannot return to the imported boundary: `resetBoundary` is a stub and no control calls it.

**Approach:** Let the open edit session drag the whole polygon, with a hint. Add a reset with a question to the toolbar, during an edit and without one. The store sets `geometryModified` to `null` after the access check.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): `resetBoundary` checks the permission and the parcel before any change.
- INV-2 (both geometries kept): `geometryOriginal` never changes.
- INV-3 (adapter only): Terra Draw is imported only in `map/fallback/`.
- The ticket's requirements, boundaries and Notes are binding. UI text is Romanian, through `t()`.

**Never:**
- No change to a frozen file, or to the point editing, the lock and the warning of story 3.1.
- No change to an existing test, except the list of hints (see Tasks).
- No comparison, geometry tab or shared draft store (3.3).

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-07 | Move | Drag the inside of 001 about 100 m, save | All points move equally; area within 0,01 ha | None |
| E03-REQ-07 | Slow drag | 40 pixels, one at a time | Map still; parcel less than 10 pixels behind | None |
| E03-REQ-07 | Map | Click inside; drag beside the parcel | No change; only the map moves | None |
| E03-REQ-07 | Hint | Start an edit | A fourth hint explains the move | None |
| E03-REQ-08, INV-2 | Reset | Saved edit; confirm; reload | Imported boundary, 30,90 ha; original identical byte for byte | None |
| E03-REQ-08 | Cancel the question | Without an edit; during one | Saved boundary stays; draft stays and the edit is open | None |
| E03-REQ-09 | Nothing to reset | Never edited; first edit with a moved point | Reset disabled | None |
| E03-REQ-05, INV-1 | Refusal | Foreign parcel, unknown id, no permission | Data unchanged | `AccessDeniedError` |
| E03-REQ-14 | Read-only | Own edited parcel, no permission | No reset control | None |
| E03-REQ-15 | Follow | 001 made smaller and saved, then reset | Map, table, "General" and dashboard show the import; warning gone | None |
| E03-REQ-20 | Reset during an edit | Saved edit, new draft, confirm | Question names the draft; edit ends; controls unlocked; cyan outline back | None |

</frozen-after-approval>

## Code Map

- `src/map/fallback/editSession.ts` -- `createSelectMode` has the flags; `onPointerDown` turns the panning off for a pressed `Point` only.
- `src/features/boundary-editing/EditToolbar.tsx` -- `BoundaryEditor` returns a different tree with and without an edit; `endEdit` ends an edit without saving. `locale.ro.ts` is beside it.
- `src/store/slices/geometry.ts` -- `resetBoundary` stub in a `v8 ignore` pair; `saveBoundary` is the pattern.
- Reuse, frozen: `ConfirmDialog`, `Button`, `requireParcelAccess`. `InsuranceTab.tsx` shows a question before a deletion.
- `tests/unit/boundaryRecords.test.ts` -- fixtures and the refusal table to extend.
- `tests/e2e/boundary-edit.spec.ts` -- `openMapWith`, `withoutEditPermission`, `expectDraftAround`, `expectHighlight`, `expectSavedPoints`, `uninsuredHa`, `warning` are local to the file, so new tests go there. `support/boundary.ts` has `drag`, `cornersOnMap`, `storedParcel`.
- Demo data: 001 has 30,90 ha with a crop and a policy; 019 belongs to `user-farmer`.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/boundaryRecords.test.ts`, `src/store/slices/geometry.ts` -- tests first: reset, original byte for byte, reload, every refusal. Remove the `v8 ignore` pair and the unused import.
- [x] `src/map/fallback/editSession.ts` -- `draggable: true` on the feature; turn the panning off for a press on the polygon too; update the comments.
- [x] `src/features/boundary-editing/EditToolbar.tsx`, `locale.ro.ts` -- the fourth hint, the reset button in both states, one question with two texts.
- [x] `tests/e2e/support/boundary.ts`, `tests/e2e/boundary-edit.spec.ts` -- `resetButton`, and every "E2E" case of the ticket. Existing test changed: "a user moves, adds and removes a point, and the draft follows" expects four hints.
- [x] `README.md`, `HANDOFF.md` -- the move, the reset and their tests; a section for story 3.2 with what 3.3 can reuse.

**Acceptance Criteria:**
- E03-REQ-08: WHEN the question closes after a confirmed reset, the editor shall not ask again.
- E03-REQ-07: At 1440 x 900 without messages, the editor with four hints shall cover no part of parcel 001.
- All other existing tests shall pass without a change.

## Implementation Notes

- Leave all changes uncommitted. Keep trial scripts and screenshots outside the repository.
- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`. Later that day Radu approved the result and the status `done`. The commit is Radu's. Tick each task off here when it is done.
- A subagent implemented it and fixed the review findings. The diff was read, and `npm run check` and `npm run test:e2e` were run again after the fixes: 381 unit tests and 226 browser tests pass; 3 `@pending` scenarios are skipped. No frozen file changed, and only the planned expectation of an existing test.
- Beyond the plan: a white background behind the reset button on the map, because a disabled button is half transparent. `saveBoundary` and `resetBoundary` share one private function.
- The fix of the review also ended the lag of a moved parcel behind the pointer, which the ticket accepts.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, quick

Verdicts: 2 medium. No intent gap. Both were reproduced on the production build, in a copy outside the repository, and have one cause: Terra Draw chooses what a drag grabs at the first mouse move of 5 pixels or more, not at the press.

| # | Lens | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | quick | A fast drag from beside the parcel into it moves the parcel, not the map | medium | Patch | Trial: a press 8 px beside 001 with a first move of 10, 15, 20 or 30 px moved the parcel each time. Related: a press without a mouse move since the last drag could move the parcel again. |
| 2 | quick | A fast drag from the inside over a corner or a middle point changes the shape | medium | Patch | Trial: a press 18 px from the handle with a first move of 10, 15 or 20 px changed the area by about 10 ha; with 30 px the parcel moved. |

The Design Note on the press was wrong, but the fix is small and in one file, so it was patched and the code was not built again. With the fix, every trial case is correct, and four new browser tests fail without it. Nothing was deferred. The patch had no second review by the lens.

## Design Notes

- **Press on the polygon:** `getFeaturesAtPointerEvent` returns a polygon only when it contains the pointer. So any returned feature turns the panning off, and a drag beside the parcel still moves the map. Terra Draw 1.40 does the same test later, at the first mouse move of 5 pixels or more; `PressSelectMode` gives it the place of the press instead (corrected in review).
- **Question at a fixed place:** render `ConfirmDialog` outside the branch that depends on the open edit. Otherwise a confirmed reset during an edit removes the dialog before its `onClose` runs, and the question opens again.
- **Order:** first the store, then `endEdit`, as for a save: if the store refuses, the draft is not lost.
- **Disabled:** `parcel.geometryModified === null`, also during an edit.
- **Place:** without an edit, the reset is under "Modifică conturul", not beside it: an existing test expects the map 50 pixels to the right of that button. During an edit, it is at the left of the row with "Renunță" and "Salvează".
- **Texts:** hint "Mută toată parcela: trage-o din interior."; button "Resetează conturul"; title "Resetezi conturul?"; text "Conturul modificat se pierde și revine conturul importat."; during an edit "Conturul modificat și modificările nesalvate se pierd și revine conturul importat."; confirm "Resetează".
- **Repeated code:** the two reset buttons share one element in a constant; no new component.

## Verification

**Commands:**
- `npx vitest run tests/unit/boundaryRecords.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass; 3 `@pending` scenarios stay skipped.

**Manual checks:**
- Move a parcel, save, reset and confirm that the area equals the imported one.
- Screenshots at 1440 x 900: the editor with four hints beside parcel 001, the toolbar without an edit, and both questions.
