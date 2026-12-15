---
id: 2
type: story
title: "Users assign the current crop"
parent: epic-parcel-records
covers: ["E02-REQ-04", "E02-REQ-05", "E02-REQ-06", "E02-REQ-07", "E02-REQ-25", "E02-REQ-26", "E02-REQ-27", "E02-REQ-29"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/c-agricultural-data.feature"]
after: [1, 7, "1.9"]
refined: true
hitl: false
risk: low
---

# Users assign the current crop

## Description

The crops tab edits the main and the second crop per season, and each crop type has its own colour on the map.

**Story 2.2. Scenario steps made possible:** C2, C5, C6.

## Requirements

"Season" is the harvest year. "Kind" is main crop ("Cultură principală") or second crop ("Cultură secundară").

- **E02-REQ-04 — Save crop:** WHEN the user saves a crop, the store shall keep at most one crop of each kind for that parcel and season.
- **E02-REQ-04 — List the seasons:** The crops tab shall list every recorded crop with its season, kind, area and notes, newest season first.
- **E02-REQ-04 — Order one season:** IF a season has two crops, THEN the crops tab shall list the second crop above the main crop.
- **E02-REQ-04 — Say there are none:** IF a parcel has no crops, THEN the crops tab shall say so.
- **E02-REQ-04 — Replace a season:** IF the user adds a crop for a recorded season and kind, THEN the store shall replace the type, area and notes of that record.
- **E02-REQ-04 — Keep season and kind:** WHILE the user edits a saved crop, the form shall not let the user change its season or kind.
- **E02-REQ-04 — Require values:** IF the crop type, season, kind or cultivated area is missing, THEN the form shall name the missing field and save nothing.
- **E02-REQ-05 — Colour by crop:** The parcel layer shall give each crop type its own colour.
- **E02-REQ-05 — Colour a missing crop:** The parcel layer shall give parcels without a crop a colour that no crop type has.
- **E02-REQ-05 — List crops on the map:** WHILE the parcel layer is on, the legend shall list only the current crops of the parcels in the client selection.
- **E02-REQ-05 — Replace the parcel entry:** The legend shall show the crop entries in place of the entry "Parcele".
- **E02-REQ-05 — List a missing crop:** IF a parcel in the client selection has no crop, THEN the legend shall have an entry for parcels without a crop.
- **E02-REQ-06 — Reject excess area:** IF the cultivated area exceeds the parcel area, both rounded to two decimals, THEN the form shall show an error and save nothing.
- **E02-REQ-06 — Reject a zero area:** IF the cultivated area is not a number above zero after rounding to two decimals, THEN the form shall show an error and save nothing.
- **E02-REQ-07 — Refuse foreign parcels:** IF the user cannot edit the parcel, THEN the store shall refuse the change.
- **E02-REQ-25 — Keep records read-only:** IF the user lacks the `parcels.editRecords` permission, THEN the crops tab shall show the crops without edit controls.
- **E02-REQ-26 — Refuse foreign records:** IF a change names a crop that belongs to another parcel, THEN the store shall refuse the change.
- **E02-REQ-27 — Limit the season:** IF the season is after next year or before 2000, THEN the form shall show an error and save nothing.
- **E02-REQ-27 — Require a whole year:** IF the season is not a whole year, THEN the form shall show an error and save nothing.
- **E02-REQ-29 — Protect unsaved input:** WHILE the crop form has unsaved input, the form shall report it to the question of E01-REQ-37.
- **E02-REQ-29 — Edit one at a time:** WHILE a crop form is open, the crops tab shall disable its add and edit controls outside the form.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: the parcel outline, the selection highlight and the layer order.
- Not in this story: deleting a crop (Decision in the epic Notes).

## Verification

"This year" is the year of the test run. The demo data has a crop for this year and last year on each parcel.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-04 | Company user, parcel 016: save "Rapiță" as this year's main crop, which is "Grâu" | One record for this year, "Rapiță", in the tab, the general tab and the table; also after a reload | Unit, E2E |
| E02-REQ-04, past season | Parcel 016: save "Porumb" as last year's main crop | The tab shows it; the table and the map keep this year's crop | Unit, E2E |
| E02-REQ-04, second crop | Parcel 016: save "Porumb" as this year's second crop, 15,40 ha | Saved, because each area is compared separately. "Porumb" is the current crop in the general tab, the table and the map; "Grâu" stays in the list as main crop | Unit, E2E |
| E02-REQ-04, second crop replaced | The same, then add "Soia" as this year's second crop | One second crop, "Soia"; the main crop is unchanged | Unit |
| E02-REQ-04, only a second crop | Parcel 016: save a second crop for 2020, which has no main crop | Saved and listed | Unit |
| E02-REQ-04, list | Parcel 016 with two crops this year; add notes to the main crop and save | This year's second crop, this year's main crop, last year's main crop, each with its type, kind, area and notes | E2E |
| E02-REQ-04, none | A parcel whose crops are removed from the stored data, because every demo parcel has crops | A text that says there are none | E2E |
| E02-REQ-04, fixed values | Edit this year's crop | The season and the kind cannot be changed | E2E |
| E02-REQ-04, missing values | Save an empty form | Four messages; nothing saved | E2E |
| E02-REQ-05 | All 10 crop types | 10 different colours, and another one for "no crop" | Unit |
| E02-REQ-05, colours | Each crop on satellite, street and off | Neighbouring parcels with different crops can be told apart; the highlight and the block outline stay visible | By eye |
| E02-REQ-05, legend | Farmer account | The crop entries are exactly "Grâu", "Porumb" and "Orz" | E2E |
| E02-REQ-05, parcel entry | Both layers on; then only the parcel layer | "Blocuri fizice" and the crops; then only the crops. No "Parcele" | E2E |
| E02-REQ-05, client selection | Administrator; select "Ion Popescu (demo)"; clear the filter | The same three entries; then the 7 crops of the demo data | E2E |
| E02-REQ-05, legend changes | Farmer: save "Rapiță" as this year's main crop of parcel 020 | "Porumb" leaves the legend and "Rapiță" appears; the colour of the parcel changes | Unit, E2E |
| E02-REQ-05, no crop | A parcel without a crop record | Its own colour and a legend entry; no such entry without such a parcel | Unit |
| E02-REQ-05, space | Administrator, both layers on, all panels open, 1440 x 900 | The legend is completely visible and covers no other label | E2E, by eye |
| E02-REQ-06 | 100 ha on parcel 016 (15,40 ha) | Error message; data unchanged | E2E |
| E02-REQ-06, rounding | 20.00 ha and 20.01 ha on a parcel of 19.996 ha | Saved; error message | Unit |
| E02-REQ-06, zero | `0`; `0,001`; `abc` | Error message each time; data unchanged | E2E |
| E02-REQ-07 | Farmer, foreign parcel id; farmer without `parcels.editRecords`, own parcel | `AccessDeniedError` each time; data unchanged | Unit |
| E02-REQ-25 | The farmer's stored permissions without `parcels.editRecords` | The crops are visible; no add, edit or save control | E2E |
| E02-REQ-26 | Farmer, own parcel 019 with the crop id of a foreign parcel; then with the crop id of own parcel 020 | `AccessDeniedError` each time; data unchanged | Unit |
| E02-REQ-27 | The year after next; next year; 2000; 1999 | Error; saved; saved; error | Unit or E2E |
| E02-REQ-27, whole year | `abc`; `2025,5` | Error message each time; data unchanged | E2E |
| E02-REQ-27, next year | Parcel 017: save "Grâu" as next year's main crop | "Grâu" is the current crop in the general tab, the table and the map; this year's crop stays in the list | Unit, E2E |
| E02-REQ-29, cancel | Change the crop of parcel 016 without saving; select row 017; cancel | Parcel 016 and the input stay | E2E |
| E02-REQ-29, confirm | The same, then confirm | Parcel 017 is selected; parcel 016 keeps its old crop | E2E |
| E02-REQ-29, every way out | Unsaved input; then a block, empty map, the parcel layer, another client, another screen, the Back button and another account | One question each time | E2E |
| E02-REQ-29, details screen | Unsaved input on "Detalii parcelă"; open "Hartă"; cancel; confirm | The input stays; then the map opens | E2E |
| E02-REQ-29, one at a time | Open the form of this year's crop | The controls for other crops are disabled; they work again after save or cancel | E2E |
| E02-REQ-29, saved | Save a crop; select row 017 | No question | E2E |
| E01-REQ-38 | Farmer: filter by "Porumb"; save "Rapiță" as this year's main crop of parcel 020 | The filter still shows "Porumb"; the table shows "no match" with its button; the button brings back 4 rows | E2E |

Verify: Set a crop and see it in the tab, in the table and in the map colour.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 3.5, Current Crop
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-7, AD-8
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C2, C5, C6
- related — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/story-ready-for-record-forms.md, E01-REQ-37 and 38

## Notes

- Decision: 2026-12-13, owner — areas are compared at two decimals (AD-8). Declared areas are rounded, so an exact comparison rejects about half of the correct values.
- The owner decisions on seasons, required fields, the legend and the save button are in the epic Notes.
- Decision: 2026-12-15, owner — the earliest season is 2000.
- Decision: 2026-12-15, owner — an area that rounds to 0,00 ha counts as zero.
- Decision: 2026-12-15, owner — the crop entries replace "Parcele" in the legend. Each crop sample has the parcel outline too. Without parcels in the client selection, the parcel layer has no entry.
- Decision: 2026-12-15, owner — adding a crop for a recorded season and kind replaces it without a question.
- Decision: 2026-12-15, owner — while a form is open, the tab disables its other add, edit and delete controls. The form's own cancel button discards the input without a question. Stories 2.3 and 2.6 follow the same rule.
- Decision: 2026-12-15, owner — the tab lists all recorded seasons, not only the current one.
- Decision: 2026-12-15, owner — "on the map" means the parcels in the client selection, also those outside the current view. The legend does not change while the user pans or zooms.
- Story 2.7 defines the current crop: the second crop of the latest season, or its main crop. A change to last year's crop does not change the map.
- This is the first form, so it holds the lasting browser tests for both requirements of story 1.9.
- A browser test that puts data in the stored state must generate it for today. The shared test data has a fixed date in 2026, so from January 2027 its latest season is last year.
- For the Back button test, reach the map through the navigation. The shared helper loads the page directly, and Back then leaves the application without a question.
- Fill a number field with `formatHectares`, not `String(value)`: `parseDecimal` reads `12.345` as 12345.
- The coverage layer of story 2.5 uses green, red and orange, the blocks are yellow and the highlight is cyan. Choose crop colours with that in mind.
- Known test changes: the legend texts in the map layer tests and in the unit tests of the legend, and the colour limits in the shared map helper, where a yellow or orange fill can count as a block outline. The architecture document allows both.
