---
title: 'Users review past imports'
type: feature
ticket: '5'
created: '2026-12-16'
status: done
baseline_revision: 'f95773eb281d84129bb996d15a71b29b4582bf2f'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/tickets/story-import-history.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-22, E04-REQ-23, INV-1

**Problem:** After an import, nothing in the application says which files were imported, for whom, by whom, when, or with which warnings.

**Approach:** The import screen gets a table of all imports in the user's scope, newest first, always visible below the form. It is built from the stored data only.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): the imports, clients, codes and parcels come from `useScopedData`. `useDemoUsers` gives only the name of the user.
- The requirements, Notes and Romanian texts of the ticket are binding. UI text goes through `t()`.
- An existing test changes its expected result only as the ticket's section "Changed test expectations" says. One more needs Radu's approval.

**Never:**
- No change of the import record, the store, the demo data, `STORE_VERSION` or a frozen file.
- No deleting, repeating, opening, searching, filtering, sorting or paging of imports. No recent imports on the dashboard (5.1), no code taken from the file (4.8).
- No `Message`, role `status` or description list in the history: existing tests count these on the whole screen.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list: 13 cases, all E2E. These rows only make two of them precise.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-22 | Full storage | Confirm an import that the browser refuses | The same rows as before, while the preview stays open | The existing message of the form |
| E04-REQ-23 | Several warnings | An import with two warnings | One row, with each warning as its own item and in full | None |

</frozen-after-approval>

## Code Map

- `src/features/shp-import/ImportPage.tsx` -- `ImportPage` renders `ImportForm` with a key per session inside `Page`. The history goes after it, without a key. Remove `TODO(4.5)` at line 35.
- `src/features/shp-import/locale.ro.ts` -- has `client`, `roIdentifier` and `destination.parcels` with the wanted texts; the other texts are new.
- `src/store/hooks.ts` -- `useScopedData()` gives `imports`, `parcels`, `roIdentifiers`, `companies`, `farmers`; `useDemoUsers()` gives all users. `confirmImport` appends to `imports`, and the demo imports are stored oldest first.
- `src/lib/format.ts` -- reuse `formatDateTime` and `NO_VALUE`.
- `src/features/shp-import/ParcelPreview.tsx` -- `PreviewTable` is the pattern for the look of the table.
- `tests/e2e/shp-import.spec.ts:415` -- the count that changes. `resetDemoData` is at line 116.
- `tests/e2e/confirm-import.spec.ts:140` -- `fillStorage`, which fills the real quota.
- `tests/e2e/support/` -- reuse `storedTables`, `chooseRoIdentifier`, `chooseFile`, `expectPreview`, `confirmButton`, `importResult`, `addCompany`, `storeTwoCodes`, `switchAccount`.

## Tasks & Acceptance

**Execution:**
- [x] `tests/e2e/support/import.ts` -- move `fillStorage` and `resetDemoData` here from the two spec files, unchanged -- the new tests need both.
- [x] `tests/e2e/import-history.spec.ts` (new) -- the 13 cases of the ticket, written first and seen to fail.
- [x] `src/features/shp-import/ImportHistory.tsx` (new), `locale.ro.ts`, `ImportPage.tsx` -- the table, its texts and its place; remove the TODO.
- [x] `tests/e2e/shp-import.spec.ts` -- after a data reset, the count of "Teleorman Cereale SRL (demo)" is 2: the list of clients and the history. After an account switch it stays 0.
- [x] `README.md` -- the history in the section about the import, and in the list of browser tests.
- [x] `HANDOFF.md` -- replace the section about the refinement of 4.5 with one about the build, with what 4.8 and 5.1 need.

**Acceptance Criteria:**
- E04-REQ-22: WHILE the screen shows a form, a preview or a result, the history shall stay visible below it.
- E04-REQ-23: WHERE a file name or a warning is long, the history shall wrap it and keep the width of the screen at 1440 pixels.
- Scenarios A to F shall pass with unchanged feature files and no skipped test.

## Implementation Notes

- Radu approved the plan on 2026-12-16, with the status changes up to `in-review`. Radu approved the status `done` later that day. The commit is Radu's.
- Leave all changes uncommitted, and do not change the status in this file. Keep trial scripts and screenshots outside the repository. Tick each task off here when it is done.
- The review added a 14th test to `import-history.spec.ts`, for a file name of 192 characters. The 13 cases of the ticket are unchanged.
- Final run on 2026-12-16: `npm run check` passes with 802 unit tests, `npm run test:e2e` with 370 tests and none skipped.

## Plan Change Log

## Review Triage Log

### Pass 1, 2026-12-16, quick

One independent reviewer, by inspection only. 0 high, 0 medium, 2 low, 0 false, 0 maybe-false.

QR = Quick review.

| # | Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- | --- |
| QR1 | A long file name without spaces widens the screen through the preview heading and the result message | low | Defer | True, measured in Chromium at 1440 x 900: with 192 characters the screen is 121 px too wide with the preview and 61 px with the result; with 150 characters it fits, and the history alone fits with 192. Both texts are from stories 4.3 and 4.4 and did not change here. |
| QR2 | No test fails when the history stops wrapping long names (E04-REQ-23) | low | Patch | True: no test used a long name or checked a width. One test is added to `import-history.spec.ts`. |

## Design Notes

- **Order:** the reversed stored order, not a sort by time. Imports are only ever appended, so both give the same result, but a sort would put a new import in the wrong place when the clock of the computer was set back or two imports have the same time.
- **One component, no helper file:** the rows are a short lookup in `ImportHistory`. There is no logic for a unit test, and the ticket asks for browser tests only.
- **Missing names:** an unknown client or user shows `NO_VALUE`, as in `ObservationsTab`. It cannot happen with today's data, but the types require a value.
- **Dates in tests:** the browser stores the demo data only at the first change, and its dates depend on the day. A test makes a change first, such as an account switch, and then reads the record with `storedTables`.

## Verification

**Commands:**
- `npx playwright test import-history shp-import confirm-import --project=smoke` -- expected: all pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, none skipped.

**Manual checks:**
- At 1440 x 900: import demo-teleorman-fara-prj.zip twice and read the first row with both warnings.
