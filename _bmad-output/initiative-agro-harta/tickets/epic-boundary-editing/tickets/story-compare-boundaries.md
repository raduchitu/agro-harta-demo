---
id: 3
type: story
title: "Users compare the original and the edited boundary"
parent: epic-boundary-editing
covers: ["E03-REQ-10", "E03-REQ-11", "E03-REQ-12", "E03-REQ-13", "E03-REQ-17", "E03-REQ-18", "E03-REQ-21"]
invariants: ["INV-2", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/b-edit-boundaries.feature"]
after: [2]
refined: true
hitl: false
risk: medium
---

# Users compare the original and the edited boundary

## Description

A comparison shows both outlines, the added and removed land and the difference in hectares, during an edit and after saving. This completes scenario B.

**Story 3.3. Scenario steps made possible:** B4, B5. This completes scenario B.

## Requirements

- **E03-REQ-10 — Show both outlines:** WHILE comparison is on, the map shall draw the original and the edited boundary in different styles.
- **E03-REQ-10 — Explain the styles:** WHILE comparison is on, the map legend shall explain the original boundary, the added land and the removed land.
- **E03-REQ-11 — Show land changes:** WHILE comparison is on, the map shall draw added and removed land as separate overlays.
- **E03-REQ-12 — Show figures:** The geometry tab shall show the original area, the edited area and the difference in hectares.
- **E03-REQ-12 — Show the direction:** The geometry tab shall show the difference with a plus sign for a larger parcel and a minus sign for a smaller one.
- **E03-REQ-12 — Show zero without a sign:** IF the difference rounds to 0,00 ha, THEN the geometry tab shall show it without a sign.
- **E03-REQ-13 — Follow the draft:** WHEN the user finishes a change to the draft, the comparison shall show the new draft.
- **E03-REQ-13 — Hide impossible figures:** IF the shape of the draft cannot be saved, THEN the geometry tab shall show no edited area and no difference.
- **E03-REQ-13 — Hide impossible overlays:** IF the shape of the draft cannot be saved, THEN the map shall show no added or removed land.
- **E03-REQ-17 — Say when there is no edit:** IF a parcel has no edited boundary and no open edit, THEN the geometry tab shall say so beside the original area.
- **E03-REQ-18 — Compare during an edit:** WHILE an edit is open, the comparison shall be on.
- **E03-REQ-21 — Switch the comparison:** WHILE no edit is open, a switch on the map shall turn the comparison on and off.
- **E03-REQ-21 — Start without comparison:** WHEN the map screen opens, the switch shall be off.
- **E03-REQ-21 — Disable a useless switch:** WHILE no edit is open and the selected parcel has no edited boundary, the switch shall be disabled.
- **E03-REQ-21 — Hide the switch:** WHILE an edit is open, the map shall not show the switch.
- **E03-REQ-21 — Let readers compare:** IF the user lacks the `parcels.editBoundary` permission, THEN the map shall still offer the switch.

## Invariants & Boundaries

- Binding invariants: `INV-2` (both geometries kept), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: what the editor saves, cancels and resets (stories 3.1 and 3.2).
- Not in this story: a comparison of several parcels at the same time.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E03-REQ-10 | Edited parcel, comparison on | Two outlines in different styles; the legend explains the original boundary, the added and the removed land | E2E, by eye |
| E03-REQ-10, second edit | Edit and save a parcel; edit it again | The imported, saved and draft boundaries can be told apart, on both base maps and the plain background, also where the saved outline lies inside added or removed land | By eye |
| E03-REQ-11, colours | Edited parcel, with the coverage layer off and then on | Added and removed land can be told apart from the crop and coverage colours | By eye |
| E03-REQ-11 | Move one point outwards and another inwards | Added and removed land in different colours | Unit, E2E |
| E03-REQ-11, one direction | A shape that only grew; a shape that did not change | No removed land; neither added nor removed land, also after the rounding of the session | Unit |
| E03-REQ-12 | Edited parcel | The difference equals edited minus original, and added minus removed, within 0,01 ha | Unit, E2E |
| E03-REQ-12, sign | A parcel that grew; one that shrank; parcel 001 moved by about 100 m | Plus sign; minus sign; `0,00` without a sign | E2E |
| E03-REQ-12, details screen | Open "Detalii parcelă" for an edited parcel | The same three figures, without a map | E2E |
| E03-REQ-13 | Drag a point and release it; then cancel | Overlays and figures change before saving; after the cancel they match the saved data | E2E |
| E03-REQ-13, invalid draft | Drag a point across the opposite side | No edited area, no difference and no overlays; they return with a valid shape | E2E |
| E03-REQ-13, leaving | Move a point, leave the map and confirm; open "Detalii parcelă" | The figures of the saved data, not of the lost draft | E2E |
| E03-REQ-17 | Parcel 001, never edited; then after an edit, a save and a reset | 30,90 ha and a text that says there is no edited boundary, both times | E2E |
| E03-REQ-18 and 21 | Never edited parcel: start an edit, move a point, save; turn the switch on, then off | On during the edit without a click, and no switch; off after saving; on; off | E2E |
| E03-REQ-21, disabled | Never edited parcel; an edited parcel after a reset | The switch is disabled and the comparison is off | E2E |
| E03-REQ-21, reader | A farmer without `parcels.editBoundary`, set in the stored data by the test; own parcel with an edited boundary | The switch works; there is no edit or reset control | E2E |
| Scenario B | Run it without `@pending` | It passes | E2E |

Verify: Run scenario B by hand.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/epic-boundary-editing.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-5, AD-8
- scenario — tests/e2e/features/b-edit-boundaries.feature, steps B4, B5

## Notes

- The owner decisions on the switch and on the saved boundary are in the epic Notes.
- Decision: 2026-12-15, owner — after an edit, comparison returns to the position of the switch from before the edit. The switch keeps its position when another parcel is selected.
- Decision: 2026-12-16, owner — the legend gets three entries: original boundary, added land and removed land. The edited boundary has none.
- Decision: 2026-12-16, owner — the switch is hidden during an edit, so that the editor does not become higher.
- Decision: 2026-12-16, owner — a user without the edit permission can also use the switch. The two known limits below are accepted.
- A change is finished when the user releases the mouse button, or has added or removed a point.
- Supply the three comparison layers from the first render, hidden with `visible: false`, and never interactive (AD-3). Otherwise a layer added during an edit lies above the edit handles.
- The session rounds coordinates to 9 decimals, so an unchanged draft can differ from the original by 0,1 mm. This changes the area of a demo parcel by less than 0,00001 ha.
- Found 2026-12-16 in a trial outside the repository: because of this rounding, `@turf/difference` reports added and removed land for 39 of the 40 unchanged demo parcels. With the original rounded to 9 decimals too, it reports none. An added point that was not moved still gives up to 0,0004 ha, so an outline around the overlays would draw a line there.
- Found in the same trial: the overlays lie above the parcels, so a strong fill (opacity 0.7) almost hides the saved outline inside added or removed land. The epic Notes require that it stays visible during an edit.
- Found in the same trial: two kinds of existing expectation in `boundary-edit.spec.ts` fail with the comparison on during an edit, and may change. The longest legend has 18 entries instead of 15. Two tests look for the pure colour of the saved outline where the draft left it; in a first edit the original outline and the removed land now lie there. All other tests of the editor, the layers and the table passed.
- Measured 2026-12-16 at 1440 x 900: with 18 entries, 37 pixels stay free between the parcel count and the legend. The legend must stay narrower than 176 pixels, where the toolbar starts; "Floarea-soarelui" is now its longest label and gives 144.
- Choose colours that `drawnOnMap` in the map test helper does not count as the selection highlight, as for the draft in story 3.1.
- Known limit: a parcel selected through "Asigurări" stays selected when both "Parcele" and "Asigurări" are off. The comparison then shows the original boundary and the land changes, but not the edited outline.
- Known limit: for an imported boundary that crosses itself, the original area is not meaningful, so the figures and the overlays do not agree. All 69 parcels of the real file pass the shape check.
- This story removes `@pending` from scenario B. The steps B2 to B5 and the last step, "the original boundary is still available", are not written. The reload step exists, but checks the farmer's parcel 019 only; scenario B edits parcel 001.
