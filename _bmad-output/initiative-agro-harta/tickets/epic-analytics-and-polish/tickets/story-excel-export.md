---
id: 3
type: story
title: "Users export parcels to Excel"
parent: epic-analytics-and-polish
covers: ["E05-REQ-07", "E05-REQ-08", "E05-REQ-09"]
invariants: ["INV-1", "INV-4"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: ["epic-parcel-records"]
refined: false
hitl: false
risk: low
---

# Users export parcels to Excel

## Description

The parcel table exports its current rows to an .xlsx file.

**Story 5.3. Scenario steps made possible:** none; this story enables others.

## Requirements

- **E05-REQ-07 — Export rows:** WHEN the user exports, the application shall write the rows that the table shows, in the same order.
- **E05-REQ-08 — Write usable cells:** The export shall write areas and amounts as numbers and dates as dates.
- **E05-REQ-09 — Include attributes:** The export shall include the imported attributes and label the file as demonstration data.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-4` (demo label)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-07 | Filter to 5 rows, export | 5 rows in the file | Unit, E2E |
| E05-REQ-08 | Open the file | Columns can be summed and sorted | Unit, by eye |
| E05-REQ-09 | Open the file | NR_PARC and the other columns; a demo label | Unit |

Verify: Export as the farmer and confirm that the file holds only that farmer's parcels.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-8

## Notes

- Text that starts with `=`, `+`, `-` or `@` must be written as text, not as a formula.
