---
id: 2
type: story
title: "Users filter and analyse insurance coverage"
parent: epic-analytics-and-polish
covers: ["E05-REQ-04", "E05-REQ-05", "E05-REQ-06"]
invariants: ["INV-1", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/e-insurance-coverage.feature"]
after: ["epic-parcel-records", "epic-boundary-editing", "epic-clients-and-import"]
refined: false
hitl: false
risk: medium
---

# Users filter and analyse insurance coverage

## Description

The insurance screen combines seven filters with six figures, a coverage map, a policy table and a distribution by company and crop.

**Story 5.2. Scenario steps made possible:** E6.

## Requirements

- **E05-REQ-04 — Filter everything:** WHEN the user changes a filter, the figures, map, table and charts shall all use the same parcels.
- **E05-REQ-05 — Show six figures:** The insurance screen shall show the six figures listed in spec section 5.3.
- **E05-REQ-06 — Handle no match:** IF no parcel matches the filters, THEN the insurance screen shall show an empty state with a "clear filters" action.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-04 | Filter by county "Ialomița" | Every part shows the same parcel count | Unit, E2E |
| E05-REQ-05 | No filter | Insured plus uninsured area equals the total | Unit |
| E05-REQ-06 | Contradictory filters | No "NaN" or empty chart | E2E |

Verify: Combine three filters and check the figures against the table.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 5.3 and 7, screen 6
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-7, AD-8
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E6
