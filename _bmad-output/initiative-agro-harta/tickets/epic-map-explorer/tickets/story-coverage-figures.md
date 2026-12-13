---
id: 6
type: story
title: "The dashboard shows insured and uninsured area"
parent: epic-map-explorer
covers: ["E01-REQ-22", "E01-REQ-23", "E01-REQ-24"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/e-insurance-coverage.feature"]
after: [1]
refined: false
hitl: false
risk: low
---

# The dashboard shows insured and uninsured area

## Description

Two figures calculated from the store, so that scenario E can finish in Phase 2 before the full dashboard exists.

**Story 1.6. Scenario steps made possible:** E6.

## Requirements

- **E01-REQ-22 — Show area figures:** The dashboard shall show the insured and uninsured hectares of the parcels in the user's scope.
- **E01-REQ-23 — Count partial cover:** The dashboard shall count only the insured area of a parcel with partial cover as insured.
- **E01-REQ-24 — Follow changes:** WHEN a policy changes, the dashboard shall show the new figures without a page reload.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-22 | Administrator account | Both figures sum to the total area of 40 parcels | Unit, E2E |
| E01-REQ-23 | A parcel with 60% cover | 60% counts as insured, 40% as uninsured | Unit |
| E01-REQ-24 | Change a policy in the store | Both figures change | Unit |

Verify: Compare the two figures with a manual sum from `npm run data:dump`.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 7, screen 1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-7, AD-8
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E6

## Notes

- Assumption: a policy that has not started or has expired contributes no insured area.
