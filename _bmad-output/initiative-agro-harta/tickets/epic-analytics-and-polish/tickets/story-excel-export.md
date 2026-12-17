---
id: 3
type: story
title: "Users export parcels to Excel"
parent: epic-analytics-and-polish
covers: ["E05-REQ-07", "E05-REQ-08", "E05-REQ-09", "E05-REQ-14", "E05-REQ-27"]
invariants: ["INV-1", "INV-4"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/lib/export.ts", "src/features/map-explorer/ParcelTable.tsx"]
after: [2]
refined: false
hitl: false
risk: low
---

# Users export parcels to Excel

## Description

The parcel table exports its current rows, with the imported attributes and the policy fields, to an .xlsx file labelled as demonstration data.

**Story 5.3.** Scenario steps made possible: none.

## Requirements

- **E05-REQ-07 — Export rows:** WHEN the user exports, the application shall write the rows that the table shows, in the same order.
- **E05-REQ-08 — Write usable cells:** The export shall write areas and amounts as numbers and dates as dates.
- **E05-REQ-09 — Include attributes:** The export shall include the table columns, the imported attributes and the policy fields of each parcel.
- **E05-REQ-14 — Leave no dead ends:** Every visible button and link shall lead to a working result in each role.
- **E05-REQ-27 — Label the export:** The first row of the export shall state that the file holds demonstration data.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-4` (demo label)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the frozen files that this ticket names.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-07 | Filter to 5 rows, sort, export | The same 5 rows in the same order | Unit, E2E |
| E05-REQ-08 | Open the file | Areas and amounts sum; dates sort as dates | Unit, by eye |
| E05-REQ-09 | Open the file | Table columns, imported attributes such as NR_PARC, policy fields | Unit |
| E05-REQ-27 | Open the file | The first row states demonstration data | Unit |

Verify: Export as the farmer and confirm that the file holds only that farmer's parcels, in the order of the table.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, section 3.3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-8, File ownership

## Notes

- Text that starts with `=`, `+`, `-` or `@` must be written as text, not as a formula.
- `ParcelTable.tsx` is frozen; the architecture document names this story as coordinated work on it. SheetJS 0.20.3 is installed. `exportRowsToXlsx` in `lib/export.ts` is the stub.
- Story 5.2 changes the filters of the table first, so the export follows the shared filters.
