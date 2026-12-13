---
id: 5
type: story
title: "Users see insurance coverage on the map"
parent: epic-parcel-records
covers: ["E02-REQ-15", "E02-REQ-16", "E02-REQ-17"]
invariants: ["INV-1", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/e-insurance-coverage.feature"]
after: ["1.7"]
refined: false
hitl: false
risk: low
---

# Users see insurance coverage on the map

## Description

A coverage layer colours parcels green, red or orange, with a legend.

**Story 2.5. Scenario steps made possible:** E1, E2, E3.

## Requirements

- **E02-REQ-15 — Colour by status:** WHILE the coverage layer is on, the map shall colour parcels green, red or orange by coverage status.
- **E02-REQ-16 — Explain colours:** WHILE the coverage layer is on, the map shall show a legend for the three statuses.
- **E02-REQ-17 — Select through the layer:** WHEN the user clicks a parcel in the coverage layer, the application shall select that parcel.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-15 | Turn the layer on | Three colours that match the table column | Unit, E2E |
| E02-REQ-16 | Turn the layer on | Three entries | E2E |
| E02-REQ-17 | Click a red parcel | The parcel is selected | E2E |

Verify: Compare the colours of five parcels with the status column of the table.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 5.1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-7
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E1, E2, E3
