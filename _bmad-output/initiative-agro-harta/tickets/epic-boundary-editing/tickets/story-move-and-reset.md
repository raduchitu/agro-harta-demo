---
id: 2
type: story
title: "Users move a whole parcel or restore the original"
parent: epic-boundary-editing
covers: ["E03-REQ-07", "E03-REQ-08", "E03-REQ-09"]
invariants: ["INV-2"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/b-edit-boundaries.feature"]
after: [1]
refined: false
hitl: false
risk: medium
---

# Users move a whole parcel or restore the original

## Description

The editor moves the whole polygon, and a reset restores the imported boundary.

**Story 3.2. Scenario steps made possible:** B3.

## Requirements

- **E03-REQ-07 — Move parcel:** WHILE edit mode is active, the map shall let the user drag the whole parcel.
- **E03-REQ-08 — Reset boundary:** WHEN the user confirms a reset, the store shall set `geometryModified` to `null`.
- **E03-REQ-09 — Hide useless reset:** WHILE a parcel has no edited boundary, the editor shall disable the reset.

## Invariants & Boundaries

- Binding invariants: `INV-2` (both geometries kept)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E03-REQ-07 | Drag the interior | Every point moves by the same distance | E2E |
| E03-REQ-08 | Reset an edited parcel | The imported boundary and area return | Unit, E2E |
| E03-REQ-09 | Unedited parcel | The reset is disabled | E2E |

Verify: Move a parcel, save, reset and confirm that the area equals the imported one.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/epic-boundary-editing.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-5, AD-8
- scenario — tests/e2e/features/b-edit-boundaries.feature, steps B3
