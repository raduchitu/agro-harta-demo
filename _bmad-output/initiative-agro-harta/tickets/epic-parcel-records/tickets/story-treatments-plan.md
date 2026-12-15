---
title: 'Users keep a list of treatments'
type: feature
ticket: '3'
created: '2026-12-15'
status: done
baseline_revision: '8a2b7f1ec36a86e453813f402ae7173821513f37'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-treatments.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/c-agricultural-data.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-23, E02-REQ-25, E02-REQ-26, E02-REQ-29, E02-REQ-35, INV-1

**Problem:** The tab "Tratamente" is empty, and `saveTreatment` and `deleteTreatment` are stubs, so nobody can see or record the treatments of a parcel.

**Approach:** The tab lists the treatments, newest first, with one form to add or edit and a confirmed deletion. The store makes each change only after the access checks.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): read through the hooks of `@/store`; both actions check access before any change.
- The ticket's requirements, boundaries and Notes are binding.
- UI text is Romanian, through `t()`.

**Never:**
- No change to a frozen source file or to an existing test.
- No latest treatment date. No observations (2.4) and no policy (2.6).
- `@pending` stays on scenario C: story 2.4 completes it and writes its steps.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These are its main groups.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-08 | Add | 016, which has none: one dated today, then one dated yesterday | "None" text first; then today's above yesterday's with all fields, also after a reload | None |
| E02-REQ-08 | Same day | Two dated today; then edit the first one | The second one stays above | None |
| E02-REQ-08 | Future | Dated tomorrow | Saved, listed first | None |
| E02-REQ-09 | Delete | Confirm; cancel; the only one | Only that one goes; both stay; the "none" text | None |
| E02-REQ-10 | Missing | Empty form; only spaces as name and dosage | Nothing saved | One message at each missing field |
| E02-REQ-11, 26 | Refusal | Foreign parcel or treatment; no permission; treatment of another own parcel; unknown id | Data unchanged | `AccessDeniedError` |
| E02-REQ-23 | Edit | Change the dosage of one of two | Only that dosage changes | None |
| E02-REQ-25 | Read-only | User without `parcels.editRecords` | Treatments without controls | None |
| E02-REQ-29 | Unsaved input | Changed form, select another parcel; also with an unsaved crop after the treatment is saved | The question; cancel keeps the input | None |
| E02-REQ-29 | Open form | Edit one of two | Other add, edit and delete controls are disabled until save or cancel | None |
| E02-REQ-35 | Date | `1999-12-31`, `0026-12-15`; `2000-01-01` | Nothing saved; saved | Error at the date |

</frozen-after-approval>

## Code Map

- `src/store/slices/records.ts` -- the two stubs, inside a `v8 ignore` pair. `saveCrop` beside them shows the access check and the refusal of an id. `Draft<Treatment>` and both signatures are in the frozen `store/types.ts`.
- `src/features/parcel-details/TreatmentsTab.tsx` -- stub, already wired in `app/parcelTabs.ts` for both screens.
- `src/features/parcel-details/CropsTab.tsx`, `cropForm.ts` -- the pattern to follow: which record is edited, the disabled controls, the form mounted only while open, pure checks in a file of their own.
- `src/features/parcel-details/locale.ro.ts` -- texts. "Adaugă", "Modifică", "Șterge", "Salvează", "Renunță" are in `common`.
- Reuse, frozen: `components/ui/` (`PanelSection`, `TextField`, `SelectField`, `DateField`, `Button`, `ConfirmDialog`; `UserMenu.tsx` shows the dialog in use), `formatDate`, `newId`, `TREATMENT_CATEGORIES`, `useUnsavedForm('treatment', …)`, `usePermission`, `useScopedData`.
- Demo data: 016 and 020 have no treatment; 017 and 019 have two each. 016 and 017 belong to `user-company`, 019 and 020 to `user-farmer`.
- `tests/e2e/crops.spec.ts`, `tests/unit/records.test.ts`, `tests/unit/cropForm.test.ts` -- patterns for the tests. Do not change them.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/treatmentRecords.test.ts` (new), `src/store/slices/records.ts` -- tests first: add, edit in place, delete, every refusal. Narrow the `v8 ignore` pair to `addObservation`.
- [x] `tests/unit/treatmentForm.test.ts` (new), `src/features/parcel-details/treatmentForm.ts` (new) -- tests first: the order of the list and the checks of the form.
- [x] `src/features/parcel-details/TreatmentsTab.tsx`, `locale.ro.ts` -- list, "none" text, form, deletion, unsaved report.
- [x] `tests/e2e/treatments.spec.ts` (new) -- every "E2E" case of the ticket.
- [x] `README.md`, `HANDOFF.md` -- the tab and its tests; a section for story 2.3 with what 2.4 and 2.6 can reuse.

**Acceptance Criteria:**
- E02-REQ-08: The details screen "Detalii parcelă" shall show the same treatments and controls as the map panel.
- E02-REQ-08: At 1440 x 900, the list, form and dialog shall be readable in the right panel, also with a long name (by eye).
- All existing tests shall pass without a change.

## Implementation Notes

- Leave all changes uncommitted, and leave the statuses of the plan and the ticket as they are. Tick each task off here when it is done. Keep trial scripts and screenshots outside the repository.

- Radu approved the plan, and later the status `done`, on 2026-12-15. The commit is Radu's. A subagent implemented it; the diff was read and the gates were run again afterwards.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, quick

Verdicts: 1 low, 1 maybe-false. The reviewer read the code and ran no tests. It found no unmet requirement.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| Only the `max` of the date field stops a five-digit year; once saved, it would sort wrongly and could break the panel | maybe-false | Deferred | Not reachable in Chromium: typing, pasting and the arrow keys gave no such year, and `formatDate` does not throw there. Open for Firefox, which is not installed here. Medium if true, unverified. A test in Firefox settles it. |
| The comment above `createRecordsSlice` says that each action starts with `requireParcelAccess`, but `deleteTreatment` looks up the record first | low | Patched | True; the code is correct and only the comment changes. |

## Design Notes

- **Same day:** the order of the stored table is the order of adding, so no new field is needed. A new treatment goes to the end and an edit replaces the record at its place. The list reverses the records, then sorts them by date; the sort is stable.
- **Deletion:** the action gets only an id. Find the record, then call `requireParcelAccess` for its parcel. An unknown id gives the same `AccessDeniedError`, so ids cannot be probed.
- **Form:** name, dosage and notes are trimmed on save. A new form starts empty, also its date, because the ticket expects four messages. ISO dates compare as text, so `0026-12-15` is below `2000-01-01`.
- **Five-digit years:** Chromium accepts a typed year 20261, which is no `YYYY-MM-DD` date and would break the order. `max="9999-12-31"` on the field keeps the year to four digits (tried on 2026-12-15). It is not a latest date for treatments.
- **Incomplete date:** the browser reports it as empty, so it gives the "missing" message and alone does not count as unsaved input. Accepted.
- **Repeat, do not consolidate:** the form follows `CropForm` but shares no code with it. The fields and checks differ, and a common form would need options for each record type.
- **Labels:** "Denumire", "Categorie", "Data aplicării", "Doză", "Note". The category names are fixed in the ticket. The edit and delete buttons name the treatment and its date for screen readers.

## Verification

**Commands:**
- `npx vitest run tests/unit/treatmentRecords.test.ts tests/unit/treatmentForm.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass; 6 `@pending` scenarios stay skipped.

**Manual checks:**
- Screenshots at 1440 x 900: the list, the form with its four messages, the date error, and the deletion dialog. Then add, edit and delete a treatment and reload the page.
