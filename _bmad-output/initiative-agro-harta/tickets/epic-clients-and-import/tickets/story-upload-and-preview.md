---
id: 3
type: story
title: "Users upload an SHP file and preview it"
parent: epic-clients-and-import
covers: ["E04-REQ-10", "E04-REQ-11", "E04-REQ-12", "E04-REQ-13", "E04-REQ-14", "E04-REQ-15", "E04-REQ-16", "E04-REQ-17", "E04-REQ-24", "E04-REQ-25", "E04-REQ-26", "E04-REQ-27", "E04-REQ-28", "E04-REQ-29", "E04-REQ-30", "E04-REQ-32", "E04-REQ-33", "E04-REQ-34", "E04-REQ-35", "E04-REQ-36", "E04-REQ-37", "E04-REQ-38", "E04-REQ-39", "E04-REQ-40"]
invariants: ["INV-1", "INV-3", "INV-6"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: ["1.7"]
refined: false
hitl: false
risk: high
---

# Users upload an SHP file and preview it

## Description

A guided import takes a zipped shapefile for a client and RO identifier, checks it, and previews the parcels on a map and in a table.

**Story 4.3. Scenario steps made possible:** A5, A6. This completes the second scenario of the file, without a projection.

## Requirements

- **E04-REQ-10 — Preview parcels:** WHEN the user drops a valid ZIP file, the import screen shall preview its parcels on a map and their attributes in a table.
- **E04-REQ-10 — Choose a file:** The import screen shall also accept a file through a file button.
- **E04-REQ-10 — Choose the RO identifier first:** WHILE no RO identifier is chosen, the import screen shall accept no file.
- **E04-REQ-11 — Correct the position:** The importer shall use the pinned EPSG:3844 definition for every Stereo 70 file.
- **E04-REQ-12 — Warn without projection:** IF the ZIP has no `.prj`, THEN the preview shall warn that Stereo 70 was assumed.
- **E04-REQ-13 — Reject bad files:** IF the ZIP lacks a `.shp` or `.dbf`, has no polygons or has several layers, THEN the import screen shall name the problem.
- **E04-REQ-14 — Take location from the block:** IF the file misses a parcel's county or locality, THEN the preview shall take the value from the physical block that contains the parcel.
- **E04-REQ-15 — Ask for a missing location:** IF neither the file nor a physical block gives a parcel's county or locality, THEN the preview shall ask the user for it before confirmation.
- **E04-REQ-16 — Limit to own clients:** The import screen shall offer only the clients and RO identifiers in the user's scope.
- **E04-REQ-16 — Say when there is no code:** IF the chosen client has no RO identifier, THEN the import screen shall say so.
- **E04-REQ-17 — Show progress:** WHILE a file is processed, the import screen shall show progress and block a second upload.
- **E04-REQ-24 — Take location from the file:** The preview shall take the county and locality of each parcel from the file.
- **E04-REQ-25 — Read text without `.cpg`:** IF the ZIP has no `.cpg`, THEN the importer shall read valid UTF-8 as UTF-8 and any other text as Windows-1250.
- **E04-REQ-26 — Show blank values as missing:** IF a date or a number in the file is blank, THEN the preview shall show the dash for a missing value.
- **E04-REQ-26 — Show dates:** The preview shall show a date from the file in the Romanian style, on the day that the file gives.
- **E04-REQ-27 — Read the parcel number:** The preview shall show the parcel number from the file, or the row number when the file has none.
- **E04-REQ-28 — Read the crop:** WHEN the file gives a known crop code, a usable season and a usable declared area, the preview shall show that crop for the parcel.
- **E04-REQ-29 — Accept an unknown crop:** IF the crop code is unknown, THEN the preview shall show the parcel without a crop and keep the original crop name in its attributes.
- **E04-REQ-30 — Warn about another RO code:** IF the RO code in the file differs from the chosen RO identifier, THEN the preview shall show a warning and still allow the import.
- **E04-REQ-32 — Accept WGS84:** WHEN the `.prj` names geographic WGS84, the importer shall keep the coordinates unchanged.
- **E04-REQ-33 — Warn about another system:** IF the `.prj` names another readable system, THEN the preview shall show the converted parcels with a warning about the unverified system.
- **E04-REQ-34 — Reject unreadable files:** IF the ZIP, the `.shp`, the `.dbf` or the `.prj` cannot be read, THEN the import screen shall name the problem.
- **E04-REQ-34 — Reject impossible positions:** IF a converted position is outside the valid longitude and latitude, THEN the import screen shall name the problem.
- **E04-REQ-35 — Skip rows without a boundary:** IF some rows have no boundary, THEN the preview shall leave them out and show a warning with their number.
- **E04-REQ-36 — Refuse an unusable crop:** IF a known crop code lacks a usable season or area, THEN the preview shall show no crop and warn with the parcel count.
- **E04-REQ-37 — Fill missing locations:** WHEN the user gives a missing county or locality, the preview shall use it for every parcel that misses that value.
- **E04-REQ-38 — Adjust a location:** The preview shall let the user change a county or locality that came from the user, parcel by parcel.
- **E04-REQ-39 — Warn about known numbers:** IF the RO identifier already has parcels with numbers from the preview, THEN the preview shall warn with their count and still allow the import.
- **E04-REQ-40 — Discard the preview:** WHEN the account changes or the demo data is reset, the import screen shall discard the chosen client, the file and the preview.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-3` (adapter only), `INV-6` (correct position)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except an existing test that this story names.
- Must not change: the three existing sample files. Their columns have other names, so they prove the fallbacks for number and location.
- Must not use: the real RO code, names or shapes from `private-data/` in code, tests, samples or documents.
- Not in this story: the confirm button and the stored import (story 4.4); the history (story 4.5).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-10 | demo-ialomita-stereo70.zip, by drop and by the file button | 4 parcels inside block IL-0004, on the map and in the table, with every column of the file | Unit, E2E |
| E04-REQ-10, order | No RO identifier chosen | No file can be chosen or dropped | E2E |
| E04-REQ-11 | Sample file with an ESRI `.prj` | Within 1 m of the PROJ result | Unit |
| E04-REQ-12 | demo-teleorman-fara-prj.zip | 3 parcels and a warning | Unit, E2E |
| E04-REQ-13 | A ZIP without `.shp`; without `.dbf`; with points; with two layers; with only empty shapes; two files at once | A specific message for each; no preview | Unit, E2E |
| E04-REQ-13, one layer | One layer in a subfolder, with a `__MACOSX` folder and extensions in capital letters | Accepted as one layer | Unit |
| E04-REQ-14 | Parcels in IL-0004 | Căzănești, Ialomița | Unit |
| E04-REQ-15 | Two parcels outside all blocks, in a file without location columns | One question for the county and one for the locality | Unit, E2E |
| E04-REQ-15, one value | Same, but the file gives the county | Only the locality is asked for | Unit |
| E04-REQ-16 | Company user | One company, two RO identifiers | E2E |
| E04-REQ-16, no code | A company without an RO identifier, put into the stored data by the test | A message; no file can be chosen | E2E |
| E04-REQ-17 | Drop a file; try a second one while the first is read | Progress, then the preview of the first file | E2E |
| E04-REQ-24 | demo-braila-apia.zip, outside all blocks | Brăila and the commune from the file; no question | Unit, E2E |
| E04-REQ-24, unknown code | County code `XX` | Treated as missing | Unit |
| E04-REQ-25 | The same Romanian text in UTF-8 and in Windows-1250, both without `.cpg`; a `.cpg` with an unknown name | The same text in all, with ș and ț written with a comma; an unknown name counts as no `.cpg` | Unit |
| E04-REQ-26 | A date of spaces; a date of zeros; a blank number | The dash for each | Unit |
| E04-REQ-26, dates | The date 2026-03-15, in the time zone of Bucharest | 15.03.2026 | Unit |
| E04-REQ-27 | demo-braila-apia.zip; demo-ialomita-stereo70.zip; one blank number in a file with numbers | Numbers from `parcel_nr`; 1 to 4; the row number for the blank one | Unit |
| E04-REQ-28 | Crop code 106, season 2026, 12.34 ha | Orzoaică, 2026, 12,34 ha | Unit, E2E |
| E04-REQ-28, limits | Seasons 2000 and next year | Both give a crop; the limits are those of the crop form | Unit |
| E04-REQ-29 | Crop code 999; no crop code | No crop and no warning; the crop name stays in the attributes | Unit |
| E04-REQ-30 | demo-braila-apia.zip for RO900000001, then RO900000005 chosen | A warning; it disappears with the second choice, and the preview stays | Unit, E2E |
| E04-REQ-32 | A file in WGS84 with its `.prj` | The coordinates of the file; no warning | Unit |
| E04-REQ-33 | A file in UTM zone 35N with its `.prj` | Converted, with a warning | Unit |
| E04-REQ-34 | A text file named `.zip`; a cut-off `.shp`; a cut-off `.dbf`; a `.prj` with other text; a `.dbf` with fewer rows than shapes; a WGS84 `.prj` with coordinates in metres | A specific message; no preview | Unit, E2E |
| E04-REQ-35 | Three rows, the second without a boundary | Two parcels with their own attributes; a warning that names 1 row | Unit |
| E04-REQ-36 | Code 101 with: no season; 1999; the year after next; no area; 0,001 ha | No crop for each; one warning with 5 parcels; the values stay in the attributes | Unit |
| E04-REQ-37 | Give one locality for two parcels without one | Both have it; a parcel with a locality from the file keeps its own | Unit, E2E |
| E04-REQ-38 | Then change the locality of one parcel | Only that parcel changes; values from the file or a block cannot be changed | Unit, E2E |
| E04-REQ-39 | Two of four numbers exist for this RO identifier; the same numbers exist for another one | A warning with 2; no warning | Unit |
| E04-REQ-39, row numbers | The four parcels of demo-ialomita-stereo70.zip are already stored for this RO identifier; choose the file again | A warning with 4, although its numbers are row numbers | Unit |
| E04-REQ-40 | Administrator with an open preview for RO900000005: switch to the company user. Repeat with a switch while the file is read, and with a reset | An empty import screen each time; nothing of the other client is shown | E2E |
| Second scenario A | Run it without `@pending` | It passes | E2E |

Verify: Import each of the four files in `public/samples/` up to the preview.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.2 and 6.2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-6, AD-13
- scenario — tests/e2e/features/a-register-and-import.feature, steps A5, A6, and the second scenario

## Notes

- Extra check for the high risk: compare one corner per sample file with PROJ, as tests/unit/projection.test.ts does. Radu also previews the real file by hand: 69 parcels, no question and no warning except for another RO code.
- Decision: 2026-12-13, owner — location comes from the file first, then from the physical block, then from the user.
- Decision: 2026-12-13, owner — a different RO code in the file gives a warning and does not stop the import.
- Decision: 2026-12-16, owner — a known crop code with a missing season or area, or with a season before 2000 or after next year, gives a parcel without a crop and a warning. The crop form could not change such a season.
- Decision: 2026-12-16, owner — one answer fills every missing county or locality; the user can then change it parcel by parcel.
- Decision: 2026-12-16, owner — rows without a boundary are left out, with a warning.
- Decision: 2026-12-16, owner — parcel numbers that the RO identifier already has give a warning and do not stop the import.
- Assumption: the import screen selects an RO identifier and does not create one, although spec section 3.2 says "select or enter". New codes are added on the clients screen (story 4.2).
- Assumption: a date is kept as text in the Romanian style, `15.03.2026`. Attribute values have no date type, and the tab "General" shows text as it is, so both places agree. This is an exception to the date convention of the architecture, for imported attributes only.
- Assumption: an area larger than the parcel is imported as it is. The boundary editor already warns about it (E03-REQ-19), and the crop form can correct it.
- A usable area is above zero after rounding to two decimals, as in the crop form. The limits for the season are in the crop form of epic 2, which this feature may not import. Keep them equal with a unit test that reads both.
- Column names, value rules and the crop codes are in AD-13. Match the crop by code: names in real files contain typing errors.
- Found 2026-12-16 in shpjs 6.2: a date of spaces gives an invalid date, and a date of zeros a day in 1899. Both are blank. A real date is local midnight, so read its local parts, not UTC. A blank number gives `NaN`. An unknown `.cpg` name is read as UTF-8 without an error.
- Found 2026-12-16 in shpjs 6.2: a row without a boundary gives `null` at its place, so shapes and attributes stay in step. Remove such a row from both together.
- Found 2026-12-16 in shpjs 6.2: a cut-off `.dbf` gives blank rows and no error. Compare the file length with the row count and row length in its header.
- Found 2026-12-16 in shpjs 6.2: each shape carries a `bbox` in the coordinates of the file, and Turf trusts it. Build a new geometry from the converted coordinates, without `bbox`.
- Windows-1250 has only ş and ţ with a cedilla. Change them to ș and ț with a comma, only in text read as Windows-1250.
- Known limit: shpjs reads a blank yes/no value as "no". The real file has no such column.
- Known limit: a column whose name is only digits, such as `2024`, comes before the others.
- `gis/` has no translations: it reports reasons and counts, and the preview makes the texts. The import record stores the finished texts in `warnings`.
- `useDemoUsers` and `usePhysicalBlocks` are not limited by scope; every other read goes through `useScopedData`.
- New sample `demo-braila-apia.zip`: the AD-13 columns, no `.cpg`, invented parcels in Brăila outside every demo block, RO code RO900000005, at least one of the three new crops and one blank date. Extend `scripts/generate-sample-shp.ts` and `scripts/shapefile.ts` (date fields, optional `.cpg`), and list the file on the import screen.
- Existing tests that change: `tests/unit/sampleShp.test.ts` expects three files that all lie in demo blocks and have a `.cpg`; `tests/e2e/smoke.spec.ts` expects three download links.
- `@pending` is on the whole feature file. Move it to the first scenario, which waits for story 4.4.
- Other column names wait for a second real file, see the deferred decisions of the architecture.
