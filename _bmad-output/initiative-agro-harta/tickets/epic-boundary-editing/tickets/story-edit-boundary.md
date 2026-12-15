---
id: 1
type: story
title: "Users move, add and remove boundary points"
parent: epic-boundary-editing
covers: ["E03-REQ-01", "E03-REQ-02", "E03-REQ-03", "E03-REQ-04", "E03-REQ-05", "E03-REQ-06", "E03-REQ-14", "E03-REQ-15", "E03-REQ-16", "E03-REQ-19"]
invariants: ["INV-1", "INV-2", "INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/b-edit-boundaries.feature", "tests/e2e/features/f-farmer-access.feature"]
after: ["1.7", "1.9"]
refined: true
hitl: false
risk: high
---

# Users move, add and remove boundary points

## Description

An edit mode on the map changes the points of a parcel, then saves or cancels. This completes the second scenario F.

**Story 3.1. Scenario steps made possible:** B1, B2, B3, B6, F3, F4. This completes the second scenario F.

## Requirements

- **E03-REQ-01 — Edit points:** WHILE edit mode is active, the map shall let the user drag, add and remove boundary points.
- **E03-REQ-01 — Bring into view:** WHEN an edit starts, the map shall show the parcel in the same view as a click on its table row.
- **E03-REQ-01 — Show the parcel layer:** WHEN an edit starts, the editor shall turn the layer "Parcele" on.
- **E03-REQ-01 — Explain the controls:** WHILE edit mode is active, the editor shall say how to move, add and remove a point.
- **E03-REQ-01 — Keep three points:** IF the boundary has three points, THEN the editor shall keep all three.
- **E03-REQ-01 — Keep the saved boundary:** WHILE edit mode is active, the map shall show the saved boundary of the parcel without the selection highlight.
- **E03-REQ-02 — Save boundary:** WHEN the user saves, the store shall write the draft to `geometryModified` only.
- **E03-REQ-03 — Cancel edit:** WHEN the user cancels, the map shall show the boundary from before the edit.
- **E03-REQ-03 — Highlight again:** WHEN the edit ends by save or cancel, the map shall highlight the selected parcel again.
- **E03-REQ-04 — Reject invalid shapes:** IF the draft crosses itself, has fewer than three points or has no area, THEN the editor shall disable saving and say why.
- **E03-REQ-04 — Reject a zero area:** The shape check shall treat an area that rounds to 0,00 ha as no area.
- **E03-REQ-04 — Allow repeated points:** The shape check shall count neighbouring points less than 1 mm apart as one point.
- **E03-REQ-05 — Refuse foreign parcels:** IF the user lacks the `parcels.editBoundary` permission or cannot access the parcel, THEN the store shall refuse the save or the reset.
- **E03-REQ-06 — Protect complex parcels:** IF the parcel has several parts or a hole, THEN the editor shall explain that it cannot be edited.
- **E03-REQ-14 — Keep others read-only:** IF the user lacks the `parcels.editBoundary` permission, THEN the editor shall offer no edit or reset control.
- **E03-REQ-15 — Update every view:** WHEN a boundary is saved or reset, the map, the table, the general tab and the dashboard shall follow the new boundary.
- **E03-REQ-16 — Require a change:** WHILE the draft has no change, the editor shall disable saving.
- **E03-REQ-19 — Warn about larger records:** WHILE the saved parcel area is smaller than its recorded crop or insured area, the editor shall show a warning.
- **E03-REQ-19 — Name the records:** The warning shall name each record that is too large, with its area and the parcel area.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-2` (both geometries kept), `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Not in this story: dragging the whole parcel and the reset (story 3.2); the comparison and the geometry tab (story 3.3).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E03-REQ-01 | Drag, add and remove one point | The draft follows each action; the hint names all three | E2E, by eye |
| E03-REQ-01, view | Administrator: click the row of parcel 001, move the map until the parcel is out of view, start an edit | The map shows the parcel where the row click showed it; a point can be dragged without another zoom | E2E |
| E03-REQ-01, hidden parcel | Turn "Asigurări" on and "Parcele" off; select a parcel on the map; turn "Asigurări" off; start an edit; cancel | "Parcele" is on and the saved boundary is drawn; after the cancel "Parcele" stays on and the parcel stays selected | E2E |
| Layout | 1440 x 900, coverage layer on, all panels open, no client filter: an edit with the hint, then with a crossing shape, then a saved boundary with the warning for a crop and a policy | The legend covers no button and no text of the editor | By eye |
| E03-REQ-01, three points | Parcel 001: remove one point, then try to remove another | Three points stay | E2E |
| E03-REQ-01, keyboard | Drag a point, so that the map has the keyboard focus; press Delete, then Escape | The draft and its handles stay | E2E |
| E03-REQ-01 and 03, highlight | Start an edit; cancel. Start again; drag a point; save | During each edit the saved boundary has its normal thin line and no cyan outline; after each edit the cyan outline is back | E2E, by eye |
| E03-REQ-02 | Save an edit, reload | Edited boundary shown; `geometryOriginal` is byte for byte the same | Unit, E2E |
| E03-REQ-03 | Drag a point, cancel | No change in the stored data; no question | E2E |
| E03-REQ-04, crossing | Drag a point across the opposite side; drag it back inside | Saving is disabled with a message; then it works again | Unit, E2E |
| E03-REQ-04, no area | Three different points on one line | Refused, with the reason | Unit |
| E03-REQ-04, too few points | A triangle with two points 0,5 mm apart | Refused, with the reason | Unit |
| E03-REQ-04, repeated points | A square with one point twice in a row; a square with a point 0,5 mm from its neighbour | Both are valid | Unit |
| E03-REQ-05 | Farmer: save for the foreign parcel 001, and for an unknown id. A user without the permission: save for an own parcel | `AccessDeniedError` each time; data unchanged | Unit |
| E03-REQ-06 | A parcel with two parts; a parcel with a hole, both put into the stored data by the test | A message; no edit mode | E2E |
| E03-REQ-14 | A farmer without `parcels.editBoundary`, set in the stored data by the test; own parcel | No edit control | E2E |
| E03-REQ-15 | Parcel 001: move a point outwards until the area is above 33 ha, save | The table and the general tab show the same new area; the status is "Necesită atenție", because 30,90 ha are insured; the uninsured area on the dashboard grows by the added hectares, within 0,01 ha | E2E |
| E03-REQ-16 | Start an edit and change nothing | Saving is disabled; it works after the first change | E2E |
| E03-REQ-19 | Parcel 001: move a point inwards, save | Saved; a warning names the crop and the policy, each with 30,90 ha, and the new area | E2E |
| E03-REQ-19, crop only | Parcel 002, which has no policy: the same | The warning names only the crop, with 32,71 ha | E2E |
| E03-REQ-19, none | Parcel 001: move a point outwards, save | No warning | E2E |
| E03-REQ-19, limits | A record equal to the parcel area after rounding to two decimals; an expired policy that is too large | No warning | Unit |
| E01-REQ-32, lock | With an edit open, use the table, client tree, layer toggles and account menu; then save | They do not react during the edit; they work again after it | E2E |
| E01-REQ-34, leave | With an edit open, press the browser's Back button; cancel; press it again and confirm. Repeat with a slowed CPU | The question; the draft stays; then the other screen opens, its account menu works and nothing asks again | E2E |
| E01-REQ-34, redirect | Administrator: open "Import SHP", then "Hartă"; switch to the farmer; start an edit; press Back and confirm | The dashboard opens without another question | E2E |
| Second scenario F | Run it without `@pending` | It passes | E2E |

Verify: As the farmer, move one point of an owned parcel, save and reload.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-boundary-editing/epic-boundary-editing.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-5, AD-8
- scenario — tests/e2e/features/b-edit-boundaries.feature, steps B1, B2, B3, B6
- scenario — tests/e2e/features/f-farmer-access.feature, steps F3, F4
- related — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, E01-REQ-32 to 34 and E01-REQ-37

## Notes

- Extra check for the high risk: compare `geometryOriginal` byte for byte before and after a save in a unit test.
- Decision: 2026-12-14, owner — during an edit the parcel table, client tree, layer toggles and account menu are locked until the user saves or cancels, and opening another screen asks before the draft is lost. Story 1.7 builds the lock (E01-REQ-32 to 34); this story opens and closes it, and adds its browser tests.
- Decision: 2026-12-15, owner — a right-click removes a point, with a visible hint. "Renunță" discards the draft without a question.
- Decision: 2026-12-15, owner — the warning uses the current crop (`currentCrop`) and a policy that has not expired. Crops of earlier seasons and expired policies do not count.
- Decision: 2026-12-15, owner — the warning is on the map, for the selected parcel, and stays until the areas fit again. It is calculated from the saved data and not stored.
- Decision: 2026-12-15, owner — starting an edit moves the map to the view of a row click, also when the user had already zoomed in. The map adapter is frozen and cannot report the present view.
- Decision: 2026-12-15, owner — starting an edit turns the layer "Parcele" on, as a row click does. Otherwise a parcel selected through the coverage layer can be selected but not drawn, with the toggles locked. The layer stays on after the edit.
- The decision on the saved boundary is in the epic Notes. Use `setSelection` of the map adapter for the `parcels` and `insurance` layers, so that no frozen file changes. Do not clear the selected parcel in the store: that also empties the right panel.
- Found 2026-12-15 in Terra Draw 1.40: without `selfIntersectable`, a drag into a crossing shape stops, so the message of E03-REQ-04 never appears. A removed point is not checked. The Delete key removes the whole polygon, and Escape or a click beside it deselects it, unless the session turns them off. It refuses a polygon with a hole, and does not remove a point from a triangle.
- Found 2026-12-15 in Terra Draw 1.40: it reacts within 40 pixels of a point or a midpoint. At the zoom of a row click, that covers all of parcel 001, so a click inside adds a point and story 3.2 cannot drag the parcel. Set a smaller `pointerDistance`, about 10 pixels.
- Found 2026-12-15 in the source of Terra Draw 1.40: its select mode also blocks Ctrl+R and Ctrl+S of the browser, even when rotating and scaling are off. Turn all its keyboard shortcuts off (`keyEvents: null`), not only Delete and Escape.
- Measured 2026-12-15 at 1440 x 900: the legend lies above the toolbar area in the page order, so it covers what overlaps. With 11 entries, about 180 pixels are free between the parcel count and the legend; with 15 entries, an estimated 95.
- Give the draft and its handles a colour that `drawnOnMap` in the map test helper does not count as the selection highlight. The default blue of Terra Draw does count.
- Found 2026-12-15: `@turf/kinks` reports a crossing for a repeated point, and none for three points on one line. In the real file, 2 of 69 parcels have repeated points; none has a hole or several parts.
- An imported boundary that really crosses itself opens in the editor. Saving works once the user has repaired it.
