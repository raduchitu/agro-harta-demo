---
title: 'Users export parcels to Excel'
type: feature
ticket: '3'
created: '2026-12-17'
status: done
baseline_revision: '56f85be8fd456a1df45669d824ce426f2676c179'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-excel-export.md
  - _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md
  - src/lib/export.ts
  - src/features/map-explorer/ParcelTable.tsx
  - src/features/map-explorer/ParcelFilterBar.tsx
  - src/features/insurance/InsuranceTable.tsx
  - src/features/insurance/InsurancePage.tsx
  - src/domain/coverage.ts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-07, E05-REQ-08, E05-REQ-09, E05-REQ-14, E05-REQ-27, INV-1, INV-4

**Problem:** Users cannot take parcel data away: `exportRowsToXlsx` in `lib/export.ts` is a stub and neither table has an export button.

**Approach:** One function in `lib/export.ts` turns ordered parcel summaries into an .xlsx sheet (demo label, Romanian headers, 8 table + 8 policy columns, "Valabilitate", the imported attributes) and downloads it. The parcel table passes its sorted, filtered rows; the insurance screen passes its rows. Both get an "Exportă în Excel" button.

## Boundaries & Constraints

**Always:**
- INV-1 (scoped access): the file holds only the rows its table shows, which come from the scoped hooks; the export reads no other data than `useScopedData()` gives.
- INV-4 (demo label): row 1 reads "Date demonstrative — exportat la <dd.mm.yyyy>".
- The ticket's requirements, Notes and Verification table are binding. UI text through `t()`, in Romanian. Today from `today()` of `lib/dates.ts`.
- An export changes no state: rows, sort, search, filters, selected parcel, insurance figures, map and charts stay as they were.

**Never:**
- No change to a frozen file beyond `features/map-explorer/ParcelTable.tsx`, `ParcelFilterBar.tsx` and `lib/locale.ro.ts` (decision below). No `STORE_VERSION` change.
- No Google adapter (story 5.4). No saved or scheduled exports, no CSV, no sort on the insurance table.
- Existing tests unchanged.

**Decisions (Radu, 2026-12-17):**
- `src/lib/locale.ro.ts` (`common`, frozen) gains the two texts "Exportă în Excel" and "Date demonstrative — exportat la {{date}}". Nothing else in it changes.
- A parcel without a crop has an empty "Cultură" cell, as other missing values in the file.

## I/O & Edge-Case Matrix

The ticket's Verification table is the full list of cases. Edge cases beyond it:

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-09 | Policy not started | Policy starts after today | "Valabilitate" reads "Neîncepută"; policy cells filled | No error expected |
| E05-REQ-08 | Imported `true` / `false` / `null` / `''` | Attribute values | "Da", "Nu", empty, empty | No error expected |
| E05-REQ-08 | Imported text `+40`, `-5`, `@x` | Attribute values | Text cells, no formula | No error expected |
| E05-REQ-09 | No imported attribute in the rows | Demo parcels only, filtered to ones without attributes | 17 columns, no attribute column | No error expected |

</frozen-after-approval>

## Code Map

- `src/lib/export.ts` (E05) -- the stub `exportRowsToXlsx(rows, fileName)`; no caller, no test uses it. Replace it.
- `src/store/parcelSummary.ts` `ParcelSummary` -- row input; `src/domain/types.ts` `InsurancePolicy` (l.168), `AttributeValue`, `Parcel.originalAttributes` (l.90, key order = import order).
- `src/domain/coverage.ts` `policyTerm(policy, today)`, `EXPIRY_WARNING_DAYS` -- validity text as `InsuranceTab.tsx` l.120 builds it: `insurance:policy.terms.<term>` with `{ days }`.
- Header texts: `mapExplorer:columns.{number,owner,roCode,county,locality,areaHa,cropName,statusName}`; `insurance:overview.columns.{policyNumber,provider,product,insuredArea,insuredCrop,amount,startsOn,endsOn}`; `insurance:policy.term`. Cell texts: `common:crop.*`, `common:coverage.*`; `parcelDetails:yes/no` ("Da"/"Nu", `GeneralTab.tsx` l.58-61).
- `src/lib/format.ts` `formatDate` (`dd.mm.yyyy`, UTC). i18n is typed and global (`src/app/i18n.ts`); lib code can use `i18next.t('ns:key')`; unit tests `import '@/app/i18n'` (`confirmImport.test.ts`).
- `src/features/map-explorer/ParcelTable.tsx` -- the sorted rows are `table.getRowModel().rows` (`original` is a `ParcelRow`); `rows` is the filtered list; `ParcelFilterBar` is its toolbar. `ParcelFilterBar.tsx` l.78 -- the flex bar; a `children` slot at its end holds the button.
- `src/features/insurance/InsurancePage.tsx` -- `rows` (`InsuranceRow[]`, ordered) only in the non-empty branch, so the button there is absent on no match; `scoped` is `useScopedData()`.
- SheetJS 0.20.3 (`xlsx`): `utils.aoa_to_sheet` takes cell objects `{ t, v, z }`; `null` leaves a cell empty; a string cell is never a formula. `writeFile` downloads in the browser.
- Tests: `tests/unit/insuranceFigures.test.ts` (`generateSeed({ referenceDate })`, `summarizeParcel`); e2e helpers `support/insurance.ts` (`openInsurance`, `filter`, `insuranceRows`), `support/map.ts` (`openMap`, `tableFilter`, `table`, `switchAccount`, frozen); `tableProvider` for "Asigurător".

## Tasks & Acceptance

**Execution:**
- [x] `src/lib/export.ts` -- `exportSheet(rows: ParcelSummary[], data: Pick<ScopedData, 'parcels' | 'policies'>, today: IsoDate): CellValue[][]` (pure: label, headers, one line per row) and `downloadParcels(rows, data)` (sheet → workbook → `writeFile`, `parcele-demo-<today>.xlsx`). -- E05-REQ-07, 08, 09, 27.
- [x] `src/lib/locale.ro.ts` (frozen) -- `export.action` "Exportă în Excel", `export.label` "Date demonstrative — exportat la {{date}}". -- E05-REQ-27, decision.
- [x] `src/features/map-explorer/ParcelFilterBar.tsx` (frozen) -- optional `children` rendered at the end of the bar. -- placement only.
- [x] `src/features/map-explorer/ParcelTable.tsx` (frozen) -- the button, disabled while `rows` is empty; exports `table.getRowModel().rows.map(r => r.original)`. -- E05-REQ-07.
- [x] `src/features/insurance/InsurancePage.tsx` -- the button above `InsuranceTable`, in the non-empty branch; exports `rows`. -- E05-REQ-07.
- [x] `tests/unit/export.test.ts` (new) -- every Unit row of the Verification table and the matrix, reading the workbook back with `XLSX.read`. -- proof of cells.
- [x] `tests/e2e/excel-export.spec.ts` (new) -- every E2E row, catching the `download` event and reading the file with `xlsx`. -- browser proof, every role.
- [x] `README.md`, arch spine "Changed on 2026-12-17 (story 5.3)" with the frozen files touched, `version` 1.9.0. -- project rule.

**Acceptance Criteria:**
- E05-REQ-07: WHEN the user exports from either table, the file's rows from row 3 shall be the table's parcels in the table's order.
- E05-REQ-14: WHEN the administrator, the company user or the farmer opens either screen, an export button shall be present and work.
- Must not change: WHEN the user exports, the table shall keep its rows, sort, filters and selected parcel.

## Implementation Notes

- Date cells use the number format `dd\.mm\.yyyy`, with escaped points: SheetJS reads an unescaped
  point as a decimal point, fails to format the cell, and reads it back without its text. Not yet
  opened in Excel itself (manual check).
- Hectares and amounts are rounded with `toFixed(2)`, which rounds the exact value as
  `Intl.NumberFormat` does in the table; `Math.round(x * 100)` can differ at a half.
- SheetJS adds about 330 kB (110 kB gzip) to the single bundle, as it is imported statically.
- The sheet keeps the SheetJS default name "Sheet1": the plan allows no other text in the frozen
  `lib/locale.ro.ts`.
- Approved by Radu on 2026-12-17 after his check of the export, and marked done with his approval the same day.

## Plan Change Log

## Review Triage Log

**Pass 1, 2026-12-17, lens `quick`:** 4 findings: 0 high, 0 medium, 3 low, 1 false, 0 maybe-false. 1 routed to patch, 3 rejected.

| Finding | Verdict | Route | Evidence |
| --- | --- | --- | --- |
| `HANDOFF.md` says the plan stays `in-progress` and no lens ran; the plan says `in-review`, `lenses_ran: [quick]` | low | patch | Confirmed: the handoff was written before the review step. Fixed: the 5.3 section of `HANDOFF.md` now gives the current status and this review. |
| The "by eye" rows and the `Verify:` line are unchecked in Excel; `dd\.mm\.yyyy` departs from the Design Notes' `dd.mm.yyyy` | false | reject | No code defect: the manual check is Radu's, and the plan and handoff both list it as open. In an Excel number format a backslash marks the next character as literal, so `dd\.mm\.yyyy` shows the same `15.03.2026`; the unit tests read back `w: '15.03.2026'` and a date format (`SSF.is_date`). |
| `isCalendarDay` / `date` in `lib/export.ts`: an imported day before 1900-03-01 gets a wrong or invalid date serial (Excel's fake 1900-02-29) | low | reject | Real for such texts, but an APIA attribute dated before March 1900 is unlikely in everyday use, and the fix adds a guard branch. |
| `excel-export.spec.ts` does not check the insurance figures, map and charts after an export | low | reject | The reviewer found no defect: `downloadParcels` writes no state, and the figures, map and charts derive from the same `rows` and filters, which the test does check after the export. A test gap only. |

## Design Notes

- **Cells** (`CellValue = { t: 's' | 'n'; v: string | number; z?: string } | null`):
  - hectares, insured hectares, amount: `{ t: 'n', v: round2(x), z: '0.00' }`;
  - dates: `{ t: 'n', v: excelSerial(iso), z: 'dd.mm.yyyy' }`, the day count from 1899-12-30 in UTC, so no time zone shifts the day;
  - no crop: empty cell;
  - imported `YYYY-MM-DD` naming a real day (round-trips through `Date.UTC`) → date cell; numbers as stored; booleans "Da"/"Nu"; `null` and `''` empty; other text `{ t: 's' }`, so `=1+1` stays text.
- **Attribute columns:** names in order of first appearance over the rows' `originalAttributes`.
- **One module, no second component:** each screen renders its own small button with the shared `Button`; only the sheet and download are shared, so the two files cannot drift.

## Verification

**Commands:**
- `npx vitest run tests/unit/export.test.ts` -- expected: pass.
- `npx playwright test tests/e2e/excel-export.spec.ts` (after `npm run build`, per the e2e config) -- expected: pass.
- `npm run check` -- expected: lint, typecheck, unit tests with coverage and build pass.
- `npm run test:e2e` -- expected: all pass, none skipped, scenarios A to F included.

**Manual checks (if no CLI):**
- As the farmer, export both tables and open them in Excel: 4 parcels in each table's order, label on row 1, hectares sum, dates sort.
