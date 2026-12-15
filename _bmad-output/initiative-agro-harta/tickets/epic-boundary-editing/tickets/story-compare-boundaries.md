---
id: 3
type: story
title: "Users compare the original and the edited boundary"
parent: epic-boundary-editing
covers: ["E03-REQ-10", "E03-REQ-11", "E03-REQ-12", "E03-REQ-13"]
invariants: ["INV-2", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/b-edit-boundaries.feature"]
after: [1]
refined: false
hitl: false
risk: medium
---

# Users compare the original and the edited boundary

## Description

A comparison shows both outlines, the added and removed land and the difference in hectares, during an edit and after saving.

**Story 3.3. Scenario steps made possible:** B4, B5.

## Requirements

- **E03-REQ-10 — Show both outlines:** WHILE comparison is on, the map shall draw the original and the edited boundary in different styles.
- **E03-REQ-11 — Show land changes:** WHILE comparison is on, the map shall draw added and removed land as separate overlays.
- **E03-REQ-12 — Show figures:** The geometry tab shall show the original area, the edited area and the difference in hectares.
- **E03-REQ-13 — Follow the draft:** WHILE the user edits, the comparison shall follow the draft.

## Invariants & Boundaries

- Binding invariants: `INV-2` (both geometries kept), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E03-REQ-10 | Edited parcel | Two outlines and a legend | E2E, by eye |
| E03-REQ-11 | Grow one side, shrink another | Two overlays in different colours | Unit, E2E |
| E03-REQ-12 | Edited parcel | Difference equals added minus removed, within 0.01 ha | Unit, E2E |
| E03-REQ-13 | Drag a point | Overlays and figures change before saving | E2E |
| E03-REQ-10, second edit | Edit and save a parcel; edit it again with comparison on | The imported, saved and draft boundaries can be told apart, on both base maps and the plain background | By eye |

Verify: Run scenario B by hand.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/epic-boundary-editing.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.4, Original vs. Modified Geometry
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-5, AD-8
- scenario — tests/e2e/features/b-edit-boundaries.feature, steps B4, B5
