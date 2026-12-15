---
id: 1
type: story
title: "Users see totals, charts and recent imports"
parent: epic-analytics-and-polish
covers: ["E05-REQ-01", "E05-REQ-02", "E05-REQ-03"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/e-insurance-coverage.feature"]
after: ["epic-parcel-records", "epic-boundary-editing", "epic-clients-and-import"]
refined: false
hitl: false
risk: low
---

# Users see totals, charts and recent imports

## Description

The dashboard adds client and parcel totals, two simple charts, recent imports and links to the map and clients.

**Story 5.1. Scenario steps made possible:** E6.

## Requirements

- **E05-REQ-01 — Show totals:** The dashboard shall show the holdings, companies, farmers, parcels and hectares in the user's scope.
- **E05-REQ-02 — Show charts:** The dashboard shall chart area by crop and area by coverage status.
- **E05-REQ-03 — Link onwards:** The dashboard shall link to the map, the clients screen and each recent import.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-01 | Administrator account | 2, 4, 3, 40 and the total area | E2E |
| E05-REQ-02 | Change a crop | The chart changes | E2E, by eye |
| E05-REQ-03 | Follow each link | Each opens a working screen | E2E |

Verify: Compare the totals of each demo account with its visible parcels.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 7, screen 1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-7, AD-8
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E6

## Notes

- Open question: which crops does "area by crop" count? A parcel can have a main and a second crop in one season (story 2.7), and counting both exceeds the land area.
