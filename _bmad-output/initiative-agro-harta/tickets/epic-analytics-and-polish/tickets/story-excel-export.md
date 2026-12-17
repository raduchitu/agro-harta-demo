---
id: 3
type: story
title: "Users export parcels to Excel"
parent: epic-analytics-and-polish
covers: ["E05-REQ-07", "E05-REQ-08", "E05-REQ-09", "E05-REQ-14", "E05-REQ-27"]
invariants: ["INV-1", "INV-4"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/lib/export.ts", "src/features/map-explorer/ParcelTable.tsx", "src/features/map-explorer/ParcelFilterBar.tsx", "src/features/insurance/InsuranceTable.tsx", "src/features/insurance/InsurancePage.tsx", "src/domain/coverage.ts"]
after: [2]
refined: true
hitl: false
risk: low
---

# Users export parcels to Excel

## Description

The parcel table of the map screen and the insurance table each export the rows they show to an .xlsx file. Both files have the same columns: the parcel table's columns, the policy fields, the policy validity and the imported attributes, under a demo label.

**Story 5.3.** Scenario steps made possible: none.

## Requirements

The export:

- **E05-REQ-07 — Export the parcel table:** WHEN the user clicks the export button of the parcel table, the application shall download an .xlsx file of the rows that the table shows.
- **E05-REQ-07 — Parcel table order:** The export of the parcel table shall list its rows in the current sort order of the table.
- **E05-REQ-07 — Export the insurance table:** WHEN the user clicks the export button of the insurance table, the application shall download an .xlsx file of its rows, in its order.
- **E05-REQ-07 — Empty parcel table:** WHILE the parcel table shows no row, the application shall disable its export button.
- **E05-REQ-07 — No match on insurance:** IF no parcel matches the filters of the insurance screen, THEN the insurance screen shall show no export button.
- **E05-REQ-07 — File name:** The application shall name the file `parcele-demo-<yyyy-mm-dd>.xlsx`, with today's date.
- **E05-REQ-14 — Every role:** The application shall let the administrator, the company user and the farmer export from both tables.

The layout:

- **E05-REQ-27 — Demo label:** The first row of the file shall read "Date demonstrative — exportat la <dd.mm.yyyy>", with today's date.
- **E05-REQ-09 — Header row:** The second row of the file shall name each column in Romanian.
- **E05-REQ-09 — Same layout:** Both exports shall have the same columns in the same order.
- **E05-REQ-09 — Table columns:** The file shall start with the number, owner, APIA code, county, locality, hectares, current crop and coverage status.
- **E05-REQ-09 — Policy columns:** The file shall next hold the policy number, provider, product, insured hectares, insured crop, amount in RON, start date and end date.
- **E05-REQ-09 — Validity column:** The file shall next hold a "Valabilitate" column with the policy term as the "Asigurare" tab names it.
- **E05-REQ-09 — No policy:** IF a parcel has no policy, THEN the file shall leave its policy and validity cells empty.
- **E05-REQ-09 — Attribute columns:** The file shall end with one column per imported attribute name of its rows, in the order of first appearance.
- **E05-REQ-09 — Missing attribute:** IF a row has no value for an attribute column, THEN the file shall leave that cell empty.

The cells:

- **E05-REQ-08 — Hectares:** The file shall write the hectares and the insured hectares as numbers rounded to two decimals.
- **E05-REQ-08 — Amount:** The file shall write the insured amount as a number rounded to two decimals.
- **E05-REQ-08 — Policy dates:** The file shall write the start and end dates of a policy as date cells.
- **E05-REQ-08 — Imported dates:** The file shall write an imported text of the form `YYYY-MM-DD` that names a real calendar day as a date cell.
- **E05-REQ-08 — Imported numbers:** The file shall write an imported number as the number that the import stored.
- **E05-REQ-08 — Text stays text:** The file shall write text that starts with `=`, `+`, `-` or `@` as text, not as a formula.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access): a file holds only rows of its table, so only parcels in the user's scope. `INV-4` (demo label): the first row.
- Must not change: the rows, sort, search, filters and selected parcel of either table after an export; the figures, map and charts of the insurance screen; the dashboard.
- Frozen files: the parcel table and its filter bar are in the frozen `features/map-explorer/`; the architecture document names this story as coordinated work on them. The plan lists each frozen file before the build changes it.

## Verification

On demo data for 2026-06-01, as the administrator unless stated. Rows count from row 3, after the label and the header.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-07, 09, 27 | Parcel table, no filter, export | 40 rows, 001 to 040. Row 1 is the demo label with the date; row 2 the headers. 23 columns: 8 of the table, 8 of the policy, "Valabilitate", then NR_PARC, COD_RO, BLOC_FIZ, JUDET, LOCALIT, SUPRAF_HA | Unit, E2E |
| E05-REQ-07 | Parcel table, county Ilfov, sort by hectares descending | 5 rows: 005, 004, 003, 002, 001 | Unit, E2E |
| E05-REQ-07 | Parcel table, company Terra Dobrogea SRL (demo) and county Ilfov | No row; the export button is disabled | E2E |
| E05-REQ-07, 09 | Insurance table, provider Asigurări Câmpia (demo) | 12 rows in the order of the table; the same 23 columns as the parcel table's file | Unit, E2E |
| E05-REQ-07 | Insurance screen, company Terra Dobrogea SRL (demo) and county Ilfov | Empty state only; no export button | E2E |
| E05-REQ-07 | Any export | The file is `parcele-demo-<today>.xlsx` | E2E |
| E05-REQ-09 | Row of parcel 001 | DEMO-00001, Asigurări Câmpia (demo), Secetă și îngheț, 30,90, Porumb, 184537, 18.12.2025, 18.12.2026, "Activă" | Unit |
| E05-REQ-09 | Validity column, no filter | 23 "Activă", 4 "Activă, expiră în cel mult 30 de zile", 4 "Expirată", 9 empty with empty policy cells | Unit |
| E05-REQ-09 | Rows of two imports with different attribute names | One column per name, in order of first appearance; empty cells where a row has no value | Unit |
| E05-REQ-08 | Parcel table, no filter | Hectares cells are numbers; their sum is 1294,70 | Unit, by eye |
| E05-REQ-08 | Open the file | Start and end dates are date cells and sort by date | Unit, by eye |
| E05-REQ-08 | Imported texts `2026-03-15`, `2026-02-31`, `15.03.2026` | A date cell, then text, then text | Unit |
| E05-REQ-08 | Imported number SUPRAF_HA 30.9 | The number 30.9 | Unit |
| E05-REQ-08 | Imported text `=1+1` | The text `=1+1`, not 2 | Unit |
| INV-1, E05-REQ-14 | Farmer Ion Popescu (demo), both tables | 4 rows: 019, 020, 024, 025 | E2E |
| INV-1, E05-REQ-14 | Company user, both tables | 10 rows, all of Agro Farm SRL (demo) | E2E |
| Must not change | Filter, sort and select a parcel, then export | The table keeps its rows, sort, filters and selection | E2E |

The sum of the rounded hectares, 1294,70, differs by 0,01 from the total of 1294,71 on the insurance screen and the dashboard. That follows the decision to round each cell.

Verify: Export from both tables as the farmer and open the files in Excel: the same 4 parcels in the order of each table, the demo label on row 1, and hectares and dates that sum and sort.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, sections 3.3 and 5.2, and section 7, screens 3 and 6
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-7, AD-8, AD-11, Consistency conventions, File ownership
- story — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-insurance-overview.md, the insurance table and the shared filters
- story — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/tickets/story-coverage-map-and-distribution.md, the empty state of the insurance screen

## Notes

- Decision: 2026-12-17, owner — the parcel table and the insurance table both export. The spec puts the export in the parcel table only; the epic Notes record the widening.
- Decision: 2026-12-17, owner — both exports have the same columns. Only the rows and their order come from the table.
- Decision: 2026-12-17, owner — the policy columns are the 8 of the insurance table, plus "Valabilitate" with the text of the "Asigurare" tab (spec 5.2, "policy expiration status").
- Decision: 2026-12-17, owner — one column per imported attribute name, in order of first appearance, with empty cells where a row has no value.
- Decision: 2026-12-17, owner — the store does not keep which imported columns were dates, so an imported text of the form `YYYY-MM-DD` that names a real day becomes a date cell. A text attribute that only looks like a date becomes one too.
- Decision: 2026-12-17, owner — hectares and amounts are rounded to two decimals in the cells, as the table shows them.
- Decision: 2026-12-17, owner — the export button of the parcel table is disabled while the table has no row.
- Decision: 2026-12-17, owner — the first row reads "Date demonstrative — exportat la <dd.mm.yyyy>"; the file is `parcele-demo-<yyyy-mm-dd>.xlsx`.
- Decision: 2026-12-17, owner — the button reads "Exportă în Excel" on both screens.
- Decision: 2026-12-17, owner — date cells show the day as `dd.mm.yyyy`, as the application does.
- Decision: 2026-12-17, owner — imported numbers keep the value of the import and are not rounded; imported true and false values read "Da" and "Nu", as on the "General" tab.
- Decision: 2026-12-17, owner — the column headers are the texts of the parcel table, then of the insurance table, then the attribute names as imported.
- Decision: 2026-12-17, owner — Radu approved the story.
- SheetJS 0.20.3 is installed. `exportRowsToXlsx` in `lib/export.ts` is the stub. E05 owns `lib/export.ts`, so both features can use it (AD-11).
- The sort of the parcel table lives inside the table, so its export starts there.
- The demo data has no imported date. The sample `demo-braila-apia.zip` adds other attribute names and a `sown_on` date, blank on parcel 105, so its import can serve a browser test of the sparse columns and the dates.
