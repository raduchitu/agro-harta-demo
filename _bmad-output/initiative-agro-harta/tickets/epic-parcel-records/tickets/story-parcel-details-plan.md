---
title: 'Users read all details of a parcel in tabs'
type: feature
ticket: '1'
created: '2026-12-15'
status: done
baseline_revision: '08bb2a11bea4d689f638f2fcad1589f1e22f70a4'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-parcel-details.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - tests/e2e/features/c-agricultural-data.feature
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-30, INV-1

**Problem:** The right panel and the details screen show only a six-value summary of the selected parcel. The imported attributes are not visible, and stories 2.2, 2.3, 2.4, 2.6 and 3.3 have no tabs to fill.

**Approach:** `ParcelPanel` shows the six tabs in both places. The summary moves into "General", above a new list of the imported attributes in the Romanian style. The other five tabs stay empty.

## Boundaries & Constraints

**Always:** INV-1 (scoped access): read only through the hooks of `@/store`. UI text through `t()`. Keep the heading "Parcelă" over exactly the six summary values; the attributes get a heading of their own.

**Never:** Content in the other five tabs (stories 2.2, 2.3, 2.4, 2.6, 3.3). Changes in frozen files, in the "no parcel selected" text or in the block details. Removing `@pending` from scenario C (story 2.4).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-01 | Tabs | Administrator selects parcel 001 | "General" (open), "Culturi", "Tratamente", "Observații", "Modificări contur", "Asigurare" | None |
| E02-REQ-01 | Summary | Parcel 001 | "001", "Maria Ionescu (demo)", "RO900000007", "30,90 ha", "Porumb", "Asigurată" | None |
| E02-REQ-02 | Attributes | Parcel 001 | NR_PARC "001", COD_RO "RO900000007", BLOC_FIZ "IF-0001", JUDET "Ilfov", LOCALIT "Moara Vlăsiei", SUPRAF_HA "30,9" | None |
| E02-REQ-02 | Formats | `2026`, `12345.678`, `true`, `false` | "2026", "12345,678", "Da", "Nu" | None |
| E02-REQ-02 | Empty | `null`, `''` | The name with a dash | None |
| E02-REQ-03 | Both places | Parcel 001; open "Detalii parcelă" | The same tabs and values | None |
| E02-REQ-30 | Another parcel | "Culturi" open on 001; select 003 | "General" is open and shows 003 | None |
| E02-REQ-30 | Same parcel | "Culturi" open on 001; click row 001 | "Culturi" stays open | None |
| INV-1 | Account switch | Parcel 001 on the details screen; switch to the farmer | "Nicio parcelă selectată"; no data of 001 | None |

</frozen-after-approval>

## Code Map

- `src/features/parcel-details/ParcelPanel.tsx` -- has the summary and a `TODO(2.1)`; already receives `tabs: ParcelTab[]`.
- `src/features/parcel-details/GeneralTab.tsx` -- stub with `TODO(2.1)`; receives `parcelId`.
- `src/features/parcel-details/locale.ro.ts` -- already has the tab names and the summary texts.
- Reuse, frozen: `components/ui/Tabs.tsx` (keeps every panel mounted, needs a `key` per parcel), `components/ui/PanelSection.tsx`, `NO_VALUE` in `lib/format.ts`, `useParcelSummaries` and `useScopedData` in `store/hooks.ts`.
- Already wired, frozen: `app/parcelTabs.ts`, `app/screens/MapExplorerScreen.tsx`, `app/screens/ParcelScreen.tsx`.
- `tests/e2e/support/map.ts` -- frozen. `parcelSummary`, `selectRow` patterns and `switchAccount` are usable. `parcelSummary` looks in the map's right panel only, so the details screen needs a local helper.
- `tests/e2e/parcel-table.spec.ts` -- shows how to put changed data in the stored state. It must pass unchanged.

## Tasks & Acceptance

**Execution:**
- [x] `tests/e2e/parcel-details.spec.ts` -- new file with every row of the matrix; run it first and see it fail.
- [x] `src/features/parcel-details/GeneralTab.tsx` -- move the summary here unchanged; add the section of imported attributes, in file order, with the value formats.
- [x] `src/features/parcel-details/ParcelPanel.tsx` -- show `Tabs` for a visible selected parcel, in a component with the parcel id as `key`, which starts at "General".
- [x] `src/features/parcel-details/locale.ro.ts` -- add the heading "Atribute importate", "Da" and "Nu".
- [x] `tests/e2e/features/c-agricultural-data.feature` -- change "001" to "016" in three places (owner decision in the ticket).
- [x] `README.md` -- describe the tabs, and add the new browser tests to the list.

**Acceptance Criteria:**
- E02-REQ-01: At 1440 x 900, each of the six tab names in the right panel shall be readable and open its tab (checked by eye).
- The existing browser tests shall pass without a change.

## Implementation Notes

- Radu approved the plan, and later the status `done`, on 2026-12-15. The commit is Radu's. A subagent implemented it; the diff was read and the gates were run again afterwards.
- No frozen file and no existing browser test changed. The scenario file of epic 2 changed as the ticket says.
- The eight new browser tests failed before the change (reported by the implementer) and pass after it.
- Checked by eye on screenshots at 1440 x 900 with parcel 001: in the right panel the six names wrap to two rows and none is cut off. The details screen shows the same tabs and values. A browser test opens each tab.
- Not tested: an imported value that is very long and has no spaces, which may be wider than the right panel; browsers other than Chromium.
- For story 4.3: JavaScript lists a column whose name is only digits, such as `2024`, before the others. The demo data has none.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-15, quick

Verdicts: 1 low, 1 false. The reviewer read the code and ran no tests.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| The plan has no record of the check by eye or of the gates | false | Rejected | No defect in the change. The check was done on screenshots before the review, and the notes are written at this stage. |
| `README.md` still says "Phase 1 in progress" | low | Patched | Epic 1 is closed in `08bb2a1`, and this story belongs to Phase 2. The line is corrected. |

## Design Notes

- The open tab is local state of the keyed component, so a new parcel resets it and discards the forms of the old one. No store change.
- Numbers use `Intl.NumberFormat('ro-RO')` without grouping and with 20 decimals at most: the default of 3 would round an imported value. The formatter stays in `GeneralTab.tsx`, its only user; `lib/format.ts` is frozen.
- A parcel without any imported attribute shows no attributes section. The ticket does not name this case, and the demo data has none.

## Verification

**Commands:**
- `npx bddgen && npx playwright test tests/e2e/parcel-details.spec.ts tests/e2e/parcel-table.spec.ts` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass; 6 `@pending` scenarios stay skipped.

**Manual checks:**
- Screenshots of the right panel and of the details screen with parcel 001 at 1440 x 900.
