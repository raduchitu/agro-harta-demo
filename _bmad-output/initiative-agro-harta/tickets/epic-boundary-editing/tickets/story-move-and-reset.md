---
id: 2
type: story
title: "Users move a whole parcel or restore the original"
parent: epic-boundary-editing
covers: ["E03-REQ-05", "E03-REQ-07", "E03-REQ-08", "E03-REQ-09", "E03-REQ-14", "E03-REQ-15", "E03-REQ-20"]
invariants: ["INV-1", "INV-2", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [1]
refined: true
hitl: false
risk: medium
---

# Users move a whole parcel or restore the original

## Description

The editor moves the whole polygon, and a reset restores the imported boundary.

**Story 3.2. Scenario steps made possible:** None. This story covers the rest of spec section 3.4.

## Requirements

- **E03-REQ-05 — Refuse foreign parcels:** IF the user lacks the `parcels.editBoundary` permission or cannot access the parcel, THEN the store shall refuse the save or the reset.
- **E03-REQ-07 — Move parcel:** WHILE edit mode is active, the map shall let the user drag the whole parcel.
- **E03-REQ-07 — Explain the move:** WHILE edit mode is active, the editor shall say how to move the whole parcel.
- **E03-REQ-07 — Keep the map still:** WHILE the user drags the parcel, the map shall stay still.
- **E03-REQ-08 — Reset boundary:** WHEN the user confirms a reset, the store shall set `geometryModified` to `null`.
- **E03-REQ-08 — Ask first:** WHEN the user chooses the reset, the editor shall ask for confirmation.
- **E03-REQ-20 — Name the lost draft:** WHEN the user chooses the reset during an edit, the question shall say that the draft is lost too.
- **E03-REQ-08 — Keep the edited boundary:** IF the user cancels the reset, THEN the saved boundary and an open draft shall stay as they are.
- **E03-REQ-09 — Disable useless reset:** WHILE a parcel has no saved edited boundary, the editor shall disable the reset.
- **E03-REQ-14 — Keep others read-only:** IF the user lacks the `parcels.editBoundary` permission, THEN the editor shall offer no edit or reset control.
- **E03-REQ-15 — Update every view:** WHEN a boundary is saved or reset, the map, the table, the general tab and the dashboard shall follow the new boundary.
- **E03-REQ-20 — Reset during an edit:** WHEN the user confirms a reset during an edit, the editor shall discard the draft and end the edit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-2` (both geometries kept), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: the point editing, the lock and the warning of story 3.1.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E03-REQ-07 | Drag the interior of parcel 001 by about 100 m, save | Every point moves by the same distance in the same direction; the area stays the same within 0,01 ha | E2E |
| E03-REQ-07, slow drag | Drag the interior of parcel 001 by 40 pixels, one pixel at a time | The map does not move; the parcel ends less than 10 pixels behind the pointer | E2E |
| E03-REQ-07, map | Click inside the parcel without a drag; then drag the map beside the parcel | The click changes nothing; the map moves and the draft does not change | E2E |
| E03-REQ-07, hint | Start an edit | The hint says how to move the whole parcel, beside the three hints for points | E2E |
| E03-REQ-08 | Edit and save parcel 001; reset it and confirm; reload | The imported boundary and 30,90 ha return; `geometryOriginal` is byte for byte the same | Unit, E2E |
| E03-REQ-08, cancel | Choose the reset and cancel, first without an edit and then during one | The saved boundary stays; the draft stays and the edit is still open | E2E |
| E03-REQ-09 | Parcel 001, never edited; then start its first edit and move a point | The reset is disabled both times | E2E |
| E03-REQ-05 | Farmer: reset the foreign parcel 001, and an unknown id. A user without the permission: reset an own parcel | `AccessDeniedError` each time; data unchanged | Unit |
| E03-REQ-14 | A farmer without `parcels.editBoundary`, set in the stored data by the test; own parcel with an edited boundary | No reset control | E2E |
| E03-REQ-15 | Parcel 001: move a point inwards and save, so that the warning about larger records appears; reset | The map, the table, the general tab and the dashboard show the imported boundary and its area; the warning is gone | E2E |
| E03-REQ-20 | Parcel with a saved edit: start an edit, move a point, reset and confirm | The question names the draft; the imported boundary is back; the handles are gone; the table and the account menu work again; the cyan outline is back | E2E |

Verify: Move a parcel, save, reset and confirm that the area equals the imported one.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/epic-boundary-editing.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-5, AD-8

## Notes

- The owner decision on the reset during an edit is in the epic Notes.
- During the first edit of a parcel there is nothing saved to reset. "Renunță" returns to the imported boundary.
- Measured 2026-12-15: a move on the map changes the area a little, because the map projection is not the Stereo 70 plane. For the largest demo parcel (81 ha), 100 m to the north changes 0,0025 ha and 1 km changes 0,025 ha. The test therefore has a tolerance and a short distance.
- Decision: 2026-12-15, owner — a move can also show the warning of E03-REQ-19 for a difference of 0,01 ha, and this is accepted. Parcels 021, 024 and 025 do this after 100 m to the north; parcel 001 does not.
- Found 2026-12-15 in a trial with Terra Draw 1.40, outside the repository: `draggable: true` moves the whole parcel, and all existing browser tests of the editor pass with it. The area of parcel 001 changed by about 0,001 ha.
- Found in the same trial: a slow drag first moves the map by about 4 pixels, as it did for points in story 3.1. Turning the panning off for a press on the parcel too, not only on a point, stops this.
- Found in the same trial: Terra Draw starts a drag after 5 pixels and does not make up for them, so the parcel ends behind the pointer. A drag in one single step moves nothing; a browser test needs several steps.
- Decision: 2026-12-16, owner — the parcel may end a few pixels behind the pointer. At the zoom of a row click, 5 pixels are about 34 m. The draft shows the true position before the save, and a closer zoom makes the difference smaller.
- Decision: 2026-12-16, owner — during an edit, a drag that starts inside the parcel no longer moves the map. A drag beside the parcel still does.
- Measured 2026-12-15 at 1440 x 900: without messages, 110 pixels are free between the editor and parcel 001. With the crossing message and the warning, the editor already covers about 43 pixels of the parcel (story 3.1); another line of hint adds to this.
