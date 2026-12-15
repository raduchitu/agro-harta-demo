---
title: 'Administrators add and edit a policy'
type: feature
ticket: '6'
created: '2026-12-15'
status: done
baseline_revision: 'b815d826b7b245b113cacaf38b54581dfd6d33cb'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-edit-policy.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/e-insurance-coverage.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-18, E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-24, E02-REQ-26, E02-REQ-29, E02-REQ-31, INV-1

**Problem:** The tab "Asigurare" is empty, and `savePolicy` and `deletePolicy` are stubs. Nobody can see or change a policy, and scenario E cannot run.

**Approach:** The tab shows the coverage status and the policy of the parcel, with one form to add or edit it and a confirmed deletion. The store makes each change only after the access checks and keeps one policy per parcel. The map, table, "General" and dashboard already follow the stored policy.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): read through the hooks of `@/store`; both actions check `insurance.edit` and the access to the parcel before any change.
- The ticket's requirements, boundaries and Notes are binding.
- The status and the term come from the existing rules (AD-7); no calculation of its own.
- UI text is Romanian, through `t()`.

**Never:**
- No change to a frozen source file or to an existing test.
- No change to the "Asigurări" page, and no insurance filters or figures (5.2).
- No history of policies, and no warning when the insured crop differs from the current crop.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list, with the kind of check for each case. These are its main groups.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-18 | Add | 002: 32,71 ha, from today for one year | "Asigurată" in the tab, "General" and the table; green on the map; the same after a reload | None |
| E02-REQ-18 | One policy | 001: new provider; also a save without an id | One policy with the new values; others unchanged | None |
| E02-REQ-19 | Dashboard | 002 from today; from tomorrow | Insured +32,71 ha and uninsured -32,71 ha; no change | None |
| E02-REQ-20 | Show | 001, 016, 009, 004; 002 from tomorrow; 002 without a policy | Status, term and every field; the "none" text | None |
| E02-REQ-21 | Missing | Empty form; only spaces in the three texts | Nothing saved | Eight messages; three messages |
| E02-REQ-21 | Dates | End before start; start `1999-12-31` or `0026-12-15`; one day; start `2000-01-01` | First three: nothing saved; last two: saved | Error at the date |
| E02-REQ-21 | Numbers | Area 100 ha on 002; area or amount `0`, `0,001`, `abc`; 20.00 and 20.01 ha on 19.996 ha | Nothing saved, except 20.00 ha | Error at the field |
| E02-REQ-21 | Crop list | Open the list | 9 crops, without "Teren necultivat" | None |
| E02-REQ-22 | Read-only | Farmer: 019, then 020 | The policy; the "none" text; no controls | None |
| E02-REQ-24 | Delete | 001: cancel; confirm | It stays; only it goes, "Neasigurată" everywhere, insured -30,90 ha | None |
| E02-REQ-26, 31 | Refusal | Policy id of another parcel; unknown id; no permission; foreign parcel | Data unchanged | `AccessDeniedError` |
| E02-REQ-29 | Unsaved input | Changed form, select another parcel; the same after a save | The question, and cancel keeps the input; no question | None |
| E02-REQ-29 | Open form | 001 and 002 | Add, edit and delete outside the form are disabled until save or cancel | None |

</frozen-after-approval>

## Code Map

- `src/store/slices/insurance.ts` -- the two stubs, inside a `v8 ignore` pair; remove the pair. `saveCrop` and `deleteTreatment` in `slices/records.ts` show the checks and the refusal of an id. Both signatures are in the frozen `store/types.ts`.
- `src/features/insurance/InsuranceTab.tsx` -- stub, already wired in `app/parcelTabs.ts` for both screens. `locale.ro.ts` beside it is the namespace `insurance`; `InsurancePage` uses its three texts.
- `src/features/parcel-details/TreatmentsTab.tsx`, `treatmentForm.ts`, `cropForm.ts` -- the pattern to follow: which record is edited, disabled controls, the form mounted only while open, `ConfirmDialog`, pure checks in their own file. Do not import them: features do not import each other (AD-11).
- Reuse, frozen: `policyTerm` and `EXPIRY_WARNING_DAYS` (`domain/coverage.ts`), `exceedsArea` (`domain/parcel.ts`), `formatHectares`, `parseDecimal`, `formatDate`, `today`, `newId`, `CROP_TYPES`, `useUnsavedForm('policy', …)`, `usePermission`, `useScopedData`, `useParcelSummaries` (`areaHa`, `status`). Common texts: `common:crop.*`, `common:coverage.*`, the buttons.
- Demo data: 001 active (30,90 ha), 016 ends in 14 days, 009 expired, 004 partial, 002 and 020 none. 019 and 020 belong to `user-farmer`; 016 and 017 to `user-company`. Checked against the seed for 2026-12-15.
- `tests/e2e/treatments.spec.ts` (`openMapWith`, helpers), `tests/e2e/dashboard.spec.ts` (`expectFigures`, moving by the navigation), `tests/e2e/support/colours.ts` (`expectColour`, with `coverageStyle(status)` last), `tests/unit/treatmentRecords.test.ts` -- patterns. Do not change them.
- `tests/e2e/steps/epic-2.steps.ts` -- belongs to this epic; the steps of scenario E go here.

## Tasks & Acceptance

**Execution:**
- [x] `tests/unit/policyRecords.test.ts` (new), `src/store/slices/insurance.ts` -- tests first: add, replace with and without an id, delete, every refusal.
- [x] `tests/unit/policyForm.test.ts` (new), `src/features/insurance/policyForm.ts` (new) -- tests first: the checks of the form, with the rounding and date limits.
- [x] `src/features/insurance/InsuranceTab.tsx`, `locale.ro.ts` -- status, policy or "none" text, form, deletion, unsaved report.
- [x] `tests/e2e/policy.spec.ts` (new) -- every "E2E" case of the ticket, except scenario E.
- [x] `tests/e2e/steps/epic-2.steps.ts`, `tests/e2e/features/e-insurance-coverage.feature` -- the steps of scenario E; remove `@pending` and its comment line.
- [x] `README.md`, `HANDOFF.md` -- the tab, its tests and scenario E; a section for story 2.6 with what 5.2 can reuse.

**Acceptance Criteria:**
- E02-REQ-20: The details screen "Detalii parcelă" shall show the same policy and controls as the map panel.
- E02-REQ-20: At 1440 x 900, the policy, form and dialog shall be readable in the right panel, also with a long name without spaces (by eye).
- All existing tests shall pass without a change.

## Implementation Notes

- Leave all changes uncommitted, and leave the statuses of the plan and the ticket as they are. Tick each task off here when it is done. Keep trial scripts and screenshots outside the repository.

- Radu approved the plan on 2026-12-15, with the status changes up to `in-review`. Later that day Radu ran scenario E by hand without a problem and approved the status `done`. The commit is Radu's.

- A subagent implemented it. The diff was read, and `npm run check` and `npm run test:e2e` were run again afterwards: 339 unit tests and 175 browser tests pass, also scenario E; 4 `@pending` scenarios are skipped. No frozen source file and no existing test case changed.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, quick

Verdicts: 1 low, 1 maybe-false. The reviewer read the code and ran no tests. It found no unmet requirement in the code.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| Nobody has run scenario E by hand, as the ticket asks | low | Rejected, no code change | True, and `HANDOFF.md` says so. The automatic scenario and a script passed the same steps. The check by a person was open at the review; Radu did it afterwards, on 2026-12-15. |
| Only the `max` of the two date fields stops a five-digit year; the form has `noValidate`, so such an end date would be saved, and such a start date would get the wrong message | maybe-false | Deferred | Not reachable in Chromium: a browser test types such a year into both fields. Open for Firefox, as for the treatment date. Medium if true, unverified. A test in Firefox settles it. |

## Design Notes

- **One policy:** the parcel, not the id, decides what is replaced, as in `saveCrop`. A save without an id on an insured parcel keeps the id of its policy.
- **Refusals:** an unknown id and a foreign id give the same `AccessDeniedError`, so ids cannot be probed. `deletePolicy` finds the record first, then checks its parcel.
- **Term texts:** "Activă", "Activă, expiră în cel mult 30 de zile" (the number from `EXPIRY_WARNING_DAYS`), "Expirată", "Neîncepută". They stand beside the status, because 004 is active and still "Necesită atenție".
- **Dates:** ISO dates compare as text. The reversed-dates error is at the end date, and only when the start date is valid, so `0026-12-15` gives one message. `max="9999-12-31"` on both fields keeps the year to four digits, as for treatments.
- **Amount:** shown with two decimals and "RON", and the form starts with the same text. `formatHectares` already gives this format, but its name is about areas: use a small formatter in `policyForm.ts`, because `lib/format.ts` is frozen.
- **Repeat, do not consolidate:** this is the fourth form with this shape. The fields and checks differ, and AD-11 keeps the features apart.
- **Scenario E, last step:** it compares the dashboard with the demo figure of 809,34 ha, which `dashboard.spec.ts` also expects. So no step must pass a value to a later one.

## Verification

**Commands:**
- `npx vitest run tests/unit/policyRecords.test.ts tests/unit/policyForm.test.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, also scenario E; 4 `@pending` scenarios stay skipped.

**Manual checks:**
- Scenario E by hand, as the ticket asks.
- Screenshots at 1440 x 900: a policy, the "none" text, the form with its eight messages, and the deletion dialog.
