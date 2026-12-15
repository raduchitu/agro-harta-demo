---
id: 1
type: story
title: "Users move, add and remove boundary points"
parent: epic-boundary-editing
covers: ["E03-REQ-01", "E03-REQ-02", "E03-REQ-03", "E03-REQ-04", "E03-REQ-05", "E03-REQ-06"]
invariants: ["INV-1", "INV-2", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/b-edit-boundaries.feature", "tests/e2e/features/f-farmer-access.feature"]
after: ["1.7"]
refined: false
hitl: false
risk: high
---

# Users move, add and remove boundary points

## Description

An edit mode on the map changes the points of a parcel, then saves or cancels.

**Story 3.1. Scenario steps made possible:** B1, B2, B3, B6, F3, F4.

## Requirements

- **E03-REQ-01 — Edit points:** WHILE edit mode is active, the map shall let the user drag, add and remove boundary points.
- **E03-REQ-01 — Keep the saved boundary:** WHILE edit mode is active, the map shall show the saved boundary of the parcel without the selection highlight.
- **E03-REQ-02 — Save boundary:** WHEN the user saves, the store shall write the draft to `geometryModified` only.
- **E03-REQ-03 — Cancel edit:** WHEN the user cancels, the map shall show the boundary from before the edit.
- **E03-REQ-03 — Highlight again:** WHEN the edit ends by save or cancel, the map shall highlight the selected parcel again.
- **E03-REQ-04 — Reject invalid shapes:** IF the draft crosses itself or has fewer than three points, THEN the editor shall disable saving and say why.
- **E03-REQ-05 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the boundary.
- **E03-REQ-06 — Protect multi-part parcels:** IF the parcel has several parts, THEN the editor shall explain that it cannot be edited.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-2` (both geometries kept), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E03-REQ-01 | Drag, add and remove one point | The draft follows each action | E2E, by eye |
| E03-REQ-02 | Save an edit, reload | Edited boundary shown; original unchanged | Unit, E2E |
| E03-REQ-03 | Drag a point, cancel | No change | E2E |
| E03-REQ-01 and 03, highlight | Start an edit; cancel. Start again; drag a point; save | During each edit the saved boundary has its normal thin line and no cyan outline; after each edit the cyan outline is back | E2E, by eye |
| E03-REQ-04 | Drag a point across the opposite side | Save is disabled, with a message | Unit, E2E |
| E03-REQ-05 | Farmer, foreign parcel id | `AccessDeniedError`; data unchanged | Unit |
| E03-REQ-06 | Multi-part parcel | Message, no edit mode | Unit |

Verify: As the farmer, move one point of an owned parcel, save and reload.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/epic-boundary-editing.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-5, AD-8
- scenario — tests/e2e/features/b-edit-boundaries.feature, steps B1, B2, B3, B6
- scenario — tests/e2e/features/f-farmer-access.feature, steps F3, F4

## Notes

- Extra check for the high risk: compare `geometryOriginal` byte for byte before and after a save in a unit test.
- Decision: 2026-12-14, owner — during an edit the parcel table, client tree, layer toggles and account menu are locked until the user saves or cancels, and opening another screen asks before the draft is lost. Story 1.7 builds the lock (E01-REQ-32 to 34); this story opens and closes it, and adds its browser tests.
- The decision on the saved boundary is in the epic Notes. Use `setSelection` of the map adapter for the `parcels` and `insurance` layers, so that no frozen file changes. Do not clear the selected parcel in the store: that also empties the right panel.
