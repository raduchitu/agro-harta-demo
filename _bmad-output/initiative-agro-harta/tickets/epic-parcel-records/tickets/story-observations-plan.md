---
title: 'Users record observations'
type: feature
ticket: '4'
created: '2026-12-15'
status: done
baseline_revision: 'eae78f5387c6e5e0db38993a2ecca22bc4b954ea'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-observations.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/c-agricultural-data.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-25, E02-REQ-28, E02-REQ-29, INV-1

**Problem:** The tab "Observații" is empty and `addObservation` is a stub, so nobody can see or record notes about a parcel. Scenario C cannot run.

**Approach:** The tab lists the observations, newest first, with one form to add a note and optional labels. The store checks the access, then adds the author and the date. Scenario C gets its steps and runs.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): read through the hooks of `@/store`; the action checks access before any change.
- The ticket's requirements, boundaries and Notes are binding, also the nine labels and their spelling.
- UI text is Romanian, through `t()`. The labels are stored data, not UI text.

**Never:**
- No edit or deletion of an observation. No policy (2.6) and no coverage layer (2.5).
- No change to a frozen source file, to `common.steps.ts`, to `support/map.ts` or to an existing test.
- `@pending` stays on scenario E.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These are its main groups.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-12 | Add | Company user, 016: a note with two labels; a note without labels | Text, today, "Mihai Agro Farm (demo)" and the labels; also after a reload | None |
| E02-REQ-12 | Labels offered | Open the form | Exactly the nine labels, none selected | None |
| E02-REQ-12 | Other author | Farmer, 019 | The demo note with "Ana Broker (demo)" and "teren" | None |
| E02-REQ-12 | None | 017 | A text that says so | None |
| E02-REQ-13 | No text | Empty; only spaces | Nothing saved | Message at the text |
| E02-REQ-14 | Refusal | Foreign or unknown parcel; no permission | Data unchanged | `AccessDeniedError` |
| E02-REQ-25 | Read-only | Farmer without `parcels.editRecords`, 019 | The note, no "Adaugă", no form | None |
| E02-REQ-28 | Order | 016 has an older note; add two today | Second new, first new, older | None |
| E02-REQ-29 | Unsaved input | Only a text, or only a label; open "Panou general" | The question; cancel keeps the input | None |
| E02-REQ-29 | Saved, or "Renunță" | Then open "Panou general" | No question; after "Renunță" nothing is saved | None |
| E02-REQ-29 | Open form | Press "Adaugă" | "Adaugă" is disabled until save or cancel | None |
| Scenario C | Without `@pending` | C1 to C6 | Passes; the details show "Rapiță" for this year | None |

</frozen-after-approval>

## Code Map

- `src/store/slices/records.ts` -- the stub `addObservation`, inside the last `v8 ignore` pair. The signature (`parcelId`, `text`, `labels`) is in the frozen `store/types.ts`. Use `requireParcelAccess`, `newId`, `today()` from `lib/dates` and `state.currentUserId`.
- `src/features/parcel-details/ObservationsTab.tsx` -- stub, already wired in `app/parcelTabs.ts` for both screens.
- `src/features/parcel-details/TreatmentsTab.tsx`, `treatmentForm.ts` -- the pattern: the form mounted only while open, pure checks and order in a file of their own, `autoFocus` on the first field.
- `src/features/parcel-details/locale.ro.ts` -- texts. "Adaugă", "Salvează", "Renunță" are in `common`.
- Reuse, frozen: `PanelSection`, `TextField` (`multiline`), `Button`, `formatDate`, `NO_VALUE`, `useDemoUsers`, `useUnsavedForm('observation', …)`, `usePermission`, `useScopedData`. There is no checkbox field; `features/map-explorer/LayerControls.tsx` shows the markup in use.
- Demo data: 016 and 019 have one note each, by `user-admin`, with "teren" and 1 to 40 days old; 017 has none. 016 has "Rapiță" for last year and "Grâu" for this year.
- `tests/e2e/treatments.spec.ts`, `tests/unit/treatmentRecords.test.ts`, `tests/unit/treatmentForm.test.ts` -- patterns for the tests, with `openMapWith` for changed demo data.
- `tests/e2e/crops.spec.ts` -- `colourOnMap`, `blendedColour` and `expectColour` read and compare the colour of a parcel.
- `tests/e2e/steps/common.steps.ts` -- has the sign-in and "I select the parcel".

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/observationRecords.test.ts` (new), `src/store/slices/records.ts` -- tests first: author, date, labels, kept in the browser, every refusal. Remove the stub, its `v8 ignore` pair and the unused import.
- [x] `tests/unit/observationForm.test.ts` (new), `src/features/parcel-details/observationForm.ts` (new) -- tests first: the nine labels, the order of the list, the check of the text, unsaved input.
- [x] `src/features/parcel-details/ObservationsTab.tsx`, `locale.ro.ts` -- list, "none" text, form, unsaved report.
- [x] `tests/e2e/observations.spec.ts` (new) -- every "E2E" case of the ticket except scenario C.
- [x] `tests/e2e/steps/epic-2.steps.ts` (new), `tests/e2e/features/c-agricultural-data.feature` -- steps C2 to C6; remove `@pending` and the comment about it. The scenario text does not change.
- [x] `README.md`, `HANDOFF.md` -- the tab, its tests and scenario C; a section for story 2.4 in place of its refinement section.

**Acceptance Criteria:**
- E02-REQ-12: The details screen "Detalii parcelă" shall show the same observations and form as the map panel.
- E02-REQ-12: At 1440 x 900, the list and the form shall be readable in the right panel, also with a long text without spaces (by eye).
- All existing tests shall pass without a change.

## Implementation Notes

- Leave all changes uncommitted, and leave the statuses of the plan and the ticket as they are. Tick each task off here when it is done. Keep trial scripts and screenshots outside the repository.

- Radu approved the plan, and later the status `done`, on 2026-12-15. The commit is Radu's. A subagent implemented it; the diff was read and the gates were run again afterwards.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, quick

Verdicts: 1 low. The reviewer read the code and ran no tests. It found no unmet requirement and no bug.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| In `HANDOFF.md`, the bullet "For story 2.4" in the section of story 2.3 still says that scenario C stays `@pending` and that `records.ts` has a `v8 ignore` pair | low | Patched | True; both ended with this change. The bullet only served story 2.4, so it is removed. The section of story 2.1 keeps its dated line about scenario C. |

## Design Notes

- **Order:** as for treatments, the order of the stored table is the order of adding. Add at the end; the list reverses the records, then sorts them by date.
- **Labels:** a constant list in `observationForm.ts` holds the nine texts. A note stores its labels in the order of that list, not in the order of the clicks. Labels are checkboxes in a `fieldset` with the legend "Etichete".
- **Form:** the text is trimmed on save. Unsaved input is any typed text or any selected label; a label selected and cleared again is no input.
- **Author:** find the user by `authorUserId` in `useDemoUsers()`; show `NO_VALUE` if there is none. No user can be deleted, so this only satisfies the types.
- **Repeat, do not consolidate:** the list order and the form follow the treatments but share no code. A common form would need options for each record type.
- **Scenario C:** C2 edits this year's crop "Grâu" to "Rapiță", C3 and C4 fill the other two forms, and C5 presses "Salvează" in each tab. The steps copy the colour check from `crops.spec.ts`: Playwright does not allow an import from a test file, and moving the helper would change an existing test.

## Verification

**Commands:**
- `npx vitest run tests/unit/observationRecords.test.ts tests/unit/observationForm.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, also scenario C; 5 `@pending` scenarios stay skipped.

**Manual checks:**
- Screenshots at 1440 x 900: the list with several labels and a long text, the form with its message, and the details screen. Then add a note with two labels and reload the page.
