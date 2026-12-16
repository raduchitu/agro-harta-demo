---
type: epic
title: "Users edit a boundary and compare it with the original"
parent: initiative-agro-harta
covers: [CAP-3]
invariants: ["INV-1", "INV-2", "INV-3"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: ["epic-map-explorer"]
status: done
refined: true
risk: high
---

# Users edit a boundary and compare it with the original

## Description

Phase 3. Adds the boundary editor, the reset and the comparison of the imported and edited boundary.

## Outcome

An authorised user corrects a parcel boundary and sees exactly what changed in hectares and on the map.

## Requirements

- **E03-REQ-01 — Edit points:** WHILE edit mode is active, the map shall let the user drag, add and remove boundary points.
- **E03-REQ-02 — Save boundary:** WHEN the user saves, the store shall write the draft to `geometryModified` only.
- **E03-REQ-03 — Cancel edit:** WHEN the user cancels, the map shall show the boundary from before the edit.
- **E03-REQ-04 — Reject invalid shapes:** IF the draft crosses itself, has fewer than three points or has no area, THEN the editor shall disable saving and say why.
- **E03-REQ-05 — Refuse foreign parcels:** IF the user lacks the `parcels.editBoundary` permission or cannot access the parcel, THEN the store shall refuse the save or the reset.
- **E03-REQ-06 — Protect complex parcels:** IF the parcel has several parts or a hole, THEN the editor shall explain that it cannot be edited.
- **E03-REQ-07 — Move parcel:** WHILE edit mode is active, the map shall let the user drag the whole parcel.
- **E03-REQ-08 — Reset boundary:** WHEN the user confirms a reset, the store shall set `geometryModified` to `null`.
- **E03-REQ-09 — Disable useless reset:** WHILE a parcel has no saved edited boundary, the editor shall disable the reset.
- **E03-REQ-10 — Show both outlines:** WHILE comparison is on, the map shall draw the original and the edited boundary in different styles.
- **E03-REQ-11 — Show land changes:** WHILE comparison is on, the map shall draw added and removed land as separate overlays.
- **E03-REQ-12 — Show figures:** The geometry tab shall show the original area, the edited area and the difference in hectares.
- **E03-REQ-13 — Follow the draft:** WHEN the user finishes a change to the draft, the comparison shall show the new draft.
- **E03-REQ-14 — Keep others read-only:** IF the user lacks the `parcels.editBoundary` permission, THEN the editor shall offer no edit or reset control.
- **E03-REQ-15 — Update every view:** WHEN a boundary is saved or reset, the map, the table, the general tab and the dashboard shall follow the new boundary.
- **E03-REQ-16 — Require a change:** WHILE the draft has no change, the editor shall disable saving.
- **E03-REQ-17 — Say when there is no edit:** IF a parcel has no edited boundary and no open edit, THEN the geometry tab shall say so beside the original area.
- **E03-REQ-18 — Compare during an edit:** WHILE an edit is open, the comparison shall be on.
- **E03-REQ-19 — Warn about larger records:** WHILE the saved parcel area is smaller than its recorded crop or insured area, the editor shall show a warning.
- **E03-REQ-20 — Reset during an edit:** WHEN the user confirms a reset during an edit, the editor shall discard the draft and end the edit.
- **E03-REQ-21 — Switch the comparison:** WHILE no edit is open, a switch on the map shall turn the comparison on and off.

## Story Coverage Matrix

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **3.1** | Users move, add and remove boundary points | E03-REQ-01 to 06, 14 to 16, 19 | INV-1, INV-2, INV-3 | B1, B2, B3, B6, F3, F4 |
| **3.2** | Users move a whole parcel or restore the original | E03-REQ-05, 07 to 09, 14, 15, 20 | INV-1, INV-2, INV-3 | None |
| **3.3** | Users compare the original and the edited boundary | E03-REQ-10 to 13, 17, 18, 21 | INV-2, INV-3 | B4, B5 |

## Done when

- Scenario B and the second scenario F run without `@pending` and pass.
- `geometryOriginal` is identical before and after every edit, save and reset.
- The store refuses a save or a reset from a user without the permission or the ownership.

## Boundaries

- Non-goal: drawing new parcels, splitting or merging.
- Non-goal: editing parcels with several parts or holes; they stay read-only (AD-5 and the deferred decisions of the architecture).
- Non-goal: a check for overlaps with other parcels or for the limits of a physical block.
- Non-goal: changing a crop or policy record after a boundary edit. The user gets a warning only.
- Touch point: the lock and the question during an edit; owner: epic-map-explorer, stories 1.7 and 1.9.

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md, section 3.4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-5, AD-8, File ownership

## Notes

- Decision: 2026-12-15, owner — during an edit the saved boundary stays visible under the draft, without the selection highlight. It shows what "cancel" returns to (stories 3.1 and 3.3).
- Decision: 2026-12-15, owner — story 2.7 changes frozen files and must be done before this epic starts. `tickets.toml` does not show this, because a declared dependency would make this epic wait for all of epic 2. Story 2.7 is done.
- Decision: 2026-12-15, owner — comparison is on by itself during an edit. After the edit, a switch turns it on and off (E03-REQ-21).
- Decision: 2026-12-15, owner — a reset is also possible during an edit. After the confirmation the draft is lost and the edit ends (E03-REQ-20).
- Decision: 2026-12-15, owner — a boundary that becomes smaller than the recorded crop or insured area is saved, with a warning (E03-REQ-19). The records keep their values.
- Decision: 2026-12-15, owner — the edit controls are on the map and the figures are in the tab "Modificări contur". Only the selected parcel is compared. Overlaps are not checked.
- Decision: 2026-12-15, owner — no epic PRD or UX design: the spec, the architecture and these Notes settle the epic (see also the initiative decision of 2026-12-13).
- Decision: 2026-12-15, owner — the split keeps its three stories, built in table order. Story 3.3 waits for story 3.2, because both change the same toolbar and texts.
