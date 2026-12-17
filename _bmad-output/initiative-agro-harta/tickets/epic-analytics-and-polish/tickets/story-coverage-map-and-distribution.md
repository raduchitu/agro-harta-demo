---
id: 6
type: story
title: "Users see coverage on a map and drill into its distribution"
parent: epic-analytics-and-polish
covers: ["E05-REQ-04", "E05-REQ-24", "E05-REQ-25", "E05-REQ-26"]
invariants: ["INV-1", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/features/insurance/useInsuranceLayers.ts", "src/map/MapView.tsx"]
after: [2]
refined: false
hitl: false
risk: medium
---

# Users see coverage on a map and drill into its distribution

## Description

The insurance screen adds a coverage map and charts of insured and uninsured hectares per client and per crop; a click on a bar sets its filter, so the table of story 5.2 lists its parcels.

**Story 5.6.** Scenario steps made possible: none.

## Requirements

- **E05-REQ-04 — Filter everything:** WHEN the user changes a filter, the figures, map, table and charts of the insurance screen shall all use the same parcels.
- **E05-REQ-24 — Show the coverage map:** The insurance screen shall show the filtered parcels on a map in their coverage colours.
- **E05-REQ-25 — Chart the distribution:** The insurance screen shall chart the insured and uninsured hectares per client and per crop.
- **E05-REQ-26 — Drill into a bar:** WHEN the user clicks a bar of the distribution, the application shall set the client or crop filter of that bar.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the frozen files that this ticket names.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-24 | Choose a county | The map shows only its parcels, in coverage colours with the legend | E2E, by eye |
| E05-REQ-25 | No filter | The bars add up to the insured and uninsured figures | Unit |
| E05-REQ-26 | Click the bar of a company, then a row | The company filter is set; the row opens the policy | E2E |

Verify: Click the bar of one company, then a row of the table, and reach the policy of one of its parcels.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, section 7, screen 6
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-7

## Notes

- Open question: what does a click on a parcel of the coverage map do?
- Assumption (epic Notes): farmers appear as bars of their own beside the companies.
- The map goes through `MapView` and the adapter only (AD-3); `ExplorerMap` belongs to the map explorer and cannot be imported (AD-11). `coverageStyle` in `map/layers/insurance.ts` has the colours.
- Story 5.4 checks this map on Google Maps by hand, so it waits for this story.
