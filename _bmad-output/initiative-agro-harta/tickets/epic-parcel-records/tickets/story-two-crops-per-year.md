---
id: 7
type: story
title: "A parcel can have a main and a second crop in one year"
parent: epic-parcel-records
covers: ["E02-REQ-32", "E02-REQ-33", "E02-REQ-34"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: ["1.9"]
refined: true
hitl: false
risk: medium
---

# A parcel can have a main and a second crop in one year

## Description

The shared crop record says whether a crop is the main or the second crop of its year. This changes frozen files, so it lands before the crop form and before epics 3 and 4 start.

**Story 2.7. Scenario steps made possible:** none; this story enables story 2.2.

## Requirements

- **E02-REQ-32 — Mark each crop:** Each crop record shall be either the main crop or the second crop of its season.
- **E02-REQ-33 — Prefer the second crop:** IF the latest recorded season has a second crop, THEN the application shall use it as the current crop.
- **E02-REQ-33 — Use the main crop:** IF the latest recorded season has only a main crop, THEN the application shall use it as the current crop.
- **E02-REQ-34 — Mark the demo crops:** The demo data shall mark each of its crops as a main crop.
- **E02-REQ-34 — Replace older data:** IF the browser holds data without this mark, THEN the application shall replace it with new demo data.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: every other value of the demo data, and what the map, the table and the dashboard show for it.
- Must not change: the import contract. An imported crop has no mark; story 4.4 stores it as a main crop.
- Not in this story: the crop form, the list of crops and their texts (story 2.2).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-32 | A crop record without the mark | The typecheck refuses it | Typecheck |
| E02-REQ-33, second crop | 2026 main "Grâu" and 2026 second "Porumb", in both orders | "Porumb" is the current crop | Unit |
| E02-REQ-33, later season | 2026 second "Porumb" and 2027 main "Grâu", in both orders | "Grâu" is the current crop | Unit |
| E02-REQ-33, only a second crop | 2026 second "Porumb" | "Porumb" is the current crop | Unit |
| E02-REQ-34, demo data | Generate the demo data before and after the change, with the same date | The only differences are the marks, and each one says main crop | Unit, comparison by hand |
| E02-REQ-34, older data | Stored data of version 2, the version before this story | New demo data; no error | Unit |
| Boundary, existing tests | All browser tests | They pass without a change | E2E |

Verify: Open the application in a browser that holds data of the earlier version. The map and the table show the demo data as before.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.5, Current Crop
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-9, AD-10, AD-13, File ownership
- related — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/tickets/story-current-crop.md

## Notes

- The owner decisions on two crops per year are in the epic Notes.
- This is the coordinated story that the freeze of 2026-12-14 asks for. Add its date and the changed contract to the freeze note in the architecture document, with the data model diagram ("one per season") and the crop rows of AD-13. The files stay frozen afterwards.
- Raise the store version (AD-10). The earlier data in each browser is lost once, changes made in the demo included.
- The mark must not use the random generator: one more pick changes all demo data after it.
- Known test change: the unit tests that build a crop record need the mark.
