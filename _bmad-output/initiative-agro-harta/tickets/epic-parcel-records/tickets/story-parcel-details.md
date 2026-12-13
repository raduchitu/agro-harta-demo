---
id: 1
type: story
title: "Users read all details of a parcel in tabs"
parent: epic-parcel-records
covers: ["E02-REQ-01", "E02-REQ-02", "E02-REQ-03"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/c-agricultural-data.feature"]
after: ["1.7"]
refined: false
hitl: false
risk: low
---

# Users read all details of a parcel in tabs

## Description

The panel and the details screen show six tabs for the selected parcel, starting with general information and the imported attributes.

**Story 2.1. Scenario steps made possible:** C1.

## Requirements

- **E02-REQ-01 — Show tabs:** WHEN a parcel is selected, the parcel panel shall show the six tabs named in spec section 3.5.
- **E02-REQ-02 — Show imported attributes:** The general tab shall show every original attribute with its imported name and value.
- **E02-REQ-03 — Use both places:** The details screen shall show the same content as the map side panel.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-01 | Select parcel 001 | Six tabs; the general tab is open | E2E |
| E02-REQ-02 | Parcel 001 | NR_PARC, COD_RO and the other fields | E2E |
| E02-REQ-03 | Open "Detalii parcelă" | The selected parcel with the same tabs | E2E |

Verify: Select a parcel on the map, open the details screen and compare the two.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.5 and 7, screen 5
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-8, AD-11
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C1

## Notes

- Decision: 2026-12-13, owner — this story, the first of epic 2, handles the scenario C conflict below.
- Source conflict: scenario C signs in as the company user and selects parcel "001". That parcel belongs to "Maria Ionescu (demo)", so INV-1 hides it from this user, and steps C1 to C6 cannot pass.
- Proposed correction, to confirm when this story is refined: use parcel "016" in the three places of the scenario file that name "001". It belongs to "Agro Farm SRL (demo)" and grows wheat, so the change to "Rapiță" in step C2 is visible.
