---
id: 4
type: story
title: "Users inspect a physical block"
parent: epic-map-explorer
covers: ["E01-REQ-13", "E01-REQ-14", "E01-REQ-15", "E01-REQ-16"]
invariants: ["INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/d-physical-blocks.feature"]
after: [3]
refined: false
hitl: false
risk: low
---

# Users inspect a physical block

## Description

A click on a block highlights it and shows its id, locality and county.

**Story 1.4. Scenario steps made possible:** D2, D3.

## Requirements

- **E01-REQ-13 — Show block details:** WHEN the user clicks a visible physical block, the application shall show its id, locality and county.
- **E01-REQ-14 — Highlight block:** The map shall highlight the selected block.
- **E01-REQ-15 — Respect the top layer:** WHEN a parcel covers the clicked point and parcels are visible, the map shall report the parcel.
- **E01-REQ-16 — Clear selection:** WHEN the user clicks an empty part of the map, the application shall clear the selection.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-13 | Click block IL-0001 | "IL-0001", "Amara", "Ialomița" | E2E |
| E01-REQ-14 | Click another block | The highlight moves | E2E, by eye |
| E01-REQ-15 | Click a parcel inside a block | The parcel is selected, not the block | E2E |
| E01-REQ-16 | Click outside all polygons | No highlight, no details | E2E |

Verify: With only blocks visible, click three blocks in different counties and read the details.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 4.2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3
- scenario — tests/e2e/features/d-physical-blocks.feature, steps D2, D3

## Notes

- This story implements `onClick` and `setSelection` in the fallback adapter for every layer. Story 1.5 reuses them.
