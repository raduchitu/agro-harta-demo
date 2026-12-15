---
type: epic
title: "Users edit a boundary and compare it with the original"
parent: initiative-agro-harta
covers: [CAP-3]
invariants: ["INV-1", "INV-2", "INV-3"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: ["epic-map-explorer"]
refined: false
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
- **E03-REQ-04 — Reject invalid shapes:** IF the draft crosses itself or has fewer than three points, THEN the editor shall disable saving and say why.
- **E03-REQ-05 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the boundary.
- **E03-REQ-06 — Protect multi-part parcels:** IF the parcel has several parts, THEN the editor shall explain that it cannot be edited.
- **E03-REQ-07 — Move parcel:** WHILE edit mode is active, the map shall let the user drag the whole parcel.
- **E03-REQ-08 — Reset boundary:** WHEN the user confirms a reset, the store shall set `geometryModified` to `null`.
- **E03-REQ-09 — Hide useless reset:** WHILE a parcel has no edited boundary, the editor shall disable the reset.
- **E03-REQ-10 — Show both outlines:** WHILE comparison is on, the map shall draw the original and the edited boundary in different styles.
- **E03-REQ-11 — Show land changes:** WHILE comparison is on, the map shall draw added and removed land as separate overlays.
- **E03-REQ-12 — Show figures:** The geometry tab shall show the original area, the edited area and the difference in hectares.
- **E03-REQ-13 — Follow the draft:** WHILE the user edits, the comparison shall follow the draft.

## Story Coverage Matrix

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **3.1** | Users move, add and remove boundary points | E03-REQ-01 to 06 | INV-1, INV-2, INV-3 | B1, B2, B3, B6, F3, F4 |
| **3.2** | Users move a whole parcel or restore the original | E03-REQ-07 to 09 | INV-2 | B3 |
| **3.3** | Users compare the original and the edited boundary | E03-REQ-10 to 13 | INV-2, INV-3 | B4, B5 |

## Done when

- Scenario B and the second scenario F run without `@pending` and pass.
- `geometryOriginal` is identical before and after every edit, save and reset.

## Boundaries

- Non-goal: drawing new parcels, splitting or merging.
- Non-goal: editing multi-part parcels; they stay read-only (AD-5).

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, File ownership

## Notes

- Decision: 2026-12-15, owner — during an edit the saved boundary stays visible under the draft, without the selection highlight. It shows what "cancel" returns to (stories 3.1 and 3.3).
- Decision: 2026-12-15, owner — story 2.7 changes frozen files and must be done before this epic starts. `tickets.toml` does not show this, because a declared dependency would make this epic wait for all of epic 2.
