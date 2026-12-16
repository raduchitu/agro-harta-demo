---
id: 3
type: story
title: "Users upload an SHP file and preview it"
parent: epic-clients-and-import
covers: ["E04-REQ-10", "E04-REQ-11", "E04-REQ-12", "E04-REQ-13", "E04-REQ-16", "E04-REQ-17", "E04-REQ-25", "E04-REQ-26", "E04-REQ-27", "E04-REQ-32", "E04-REQ-33", "E04-REQ-34", "E04-REQ-35", "E04-REQ-40", "E04-REQ-45"]
invariants: ["INV-1", "INV-3", "INV-6"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: ["1.7"]
refined: true
hitl: false
risk: high
---

# Users upload an SHP file and preview it

## Description

A guided import takes a zipped shapefile for a client and RO identifier, checks that it can be read and placed, and previews its parcels on a map and in a table.

**Story 4.3. Scenario steps made possible:** A5, A6. This completes the second scenario of the file, without a projection.

## Requirements

- **E04-REQ-10 — Preview parcels:** WHEN the user drops a valid ZIP file, the import screen shall preview its parcels on a map and their attributes in a table.
- **E04-REQ-10 — Choose a file:** The import screen shall also accept a file through a file button.
- **E04-REQ-10 — Choose the RO identifier first:** WHILE no RO identifier is chosen, the import screen shall accept no file.
- **E04-REQ-11 — Correct the position:** The importer shall use the pinned EPSG:3844 definition for every Stereo 70 file.
- **E04-REQ-12 — Warn without projection:** IF the ZIP has no `.prj`, THEN the preview shall warn that Stereo 70 was assumed.
- **E04-REQ-13 — Reject bad files:** IF the ZIP lacks a `.shp` or `.dbf`, has no polygons or has several layers, THEN the import screen shall name the problem.
- **E04-REQ-16 — Limit to own clients:** The import screen shall offer only the clients and RO identifiers in the user's scope.
- **E04-REQ-16 — Say when there is no code:** IF the chosen client has no RO identifier, THEN the import screen shall say so.
- **E04-REQ-17 — Show progress:** WHILE a file is processed, the import screen shall show progress and block a second upload.
- **E04-REQ-25 — Read text without `.cpg`:** IF the ZIP has no `.cpg`, THEN the importer shall read valid UTF-8 as UTF-8 and any other text as Windows-1250.
- **E04-REQ-26 — Show blank values as missing:** IF a date or a number in the file is blank, THEN the preview shall show the dash for a missing value.
- **E04-REQ-26 — Show dates:** The preview shall show a date from the file in the Romanian style, on the day that the file gives.
- **E04-REQ-26 — Keep dates in ISO:** The importer shall keep a date from the file as `YYYY-MM-DD` text in the attributes.
- **E04-REQ-27 — Read the parcel number:** The preview shall show the parcel number from the file, or the row number when the file has none.
- **E04-REQ-32 — Accept WGS84:** WHEN the `.prj` names geographic WGS84, the importer shall keep the coordinates unchanged.
- **E04-REQ-33 — Warn about another system:** IF the `.prj` names another readable system, THEN the preview shall show the converted parcels with a warning about the unverified system.
- **E04-REQ-34 — Reject unreadable files:** IF the ZIP, the `.shp`, the `.dbf` or the `.prj` cannot be read, THEN the import screen shall name the problem.
- **E04-REQ-35 — Skip rows without a boundary:** IF some rows have no boundary, THEN the preview shall leave them out and show a warning with their number.
- **E04-REQ-40 — Discard the preview:** WHEN the account changes or the demo data is reset, the import screen shall discard the chosen client, the file and the preview.
- **E04-REQ-45 — Reject positions outside Romania:** IF a converted position is outside Romania, THEN the import screen shall name the problem.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-3` (adapter only), `INV-6` (correct position)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except an existing test that this story names.
- Must not change: the three existing sample files. Their columns have other names, so they prove the fallbacks for the parcel number here and for the location in story 4.6.
- Must not use: the real RO code, names or shapes from `private-data/` in code, tests, samples or documents.
- Not in this story: location, crop and the warnings about them (story 4.6); the confirm button, the stored import and a new RO identifier (story 4.4); the history (story 4.5).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-10 | demo-ialomita-stereo70.zip, by drop and by the file button | 4 parcels inside block IL-0004, on the map and in the table, with every column of the file | Unit, E2E |
| E04-REQ-10, order | No RO identifier chosen | No file can be chosen or dropped | E2E |
| E04-REQ-11 | Sample file with an ESRI `.prj` | Within 1 m of the PROJ result | Unit |
| E04-REQ-12 | demo-teleorman-fara-prj.zip | 3 parcels and a warning | Unit, E2E |
| E04-REQ-13 | A ZIP without `.shp`; without `.dbf`; with points; with two layers; with only empty shapes; two files at once | A specific message for each; no preview | Unit, E2E |
| E04-REQ-13, one layer | One layer in a subfolder, with a `__MACOSX` folder and extensions in capital letters | Accepted as one layer | Unit |
| E04-REQ-16 | Company user | One company, two RO identifiers | E2E |
| E04-REQ-16, no code | A company without an RO identifier, put into the stored data by the test | A message; no file can be chosen | E2E |
| E04-REQ-17 | Drop a file; try a second one while the first is read | Progress, then the preview of the first file | E2E |
| E04-REQ-25 | The same Romanian text in UTF-8 and in Windows-1250, both without `.cpg`; a `.cpg` with an unknown name | The same text in all, with ș and ț written with a comma; an unknown name counts as no `.cpg` | Unit |
| E04-REQ-26 | A date of spaces; a date of zeros; a blank number | The dash for each | Unit |
| E04-REQ-26, dates | The date 2026-03-15, in the time zone of Bucharest | `2026-03-15` in the attributes; 15.03.2026 in the preview | Unit |
| E04-REQ-27 | demo-braila-apia.zip; demo-ialomita-stereo70.zip; one blank number in a file with numbers | Numbers from `parcel_nr`; 1 to 4; the row number for the blank one | Unit |
| E04-REQ-32 | A file in WGS84 with its `.prj` | The coordinates of the file; no warning | Unit |
| E04-REQ-33 | A file in UTM zone 35N with its `.prj` | Converted, with a warning | Unit |
| E04-REQ-34 | A text file named `.zip`; a cut-off `.shp`; a cut-off `.dbf`; a `.prj` with other text; a `.dbf` with fewer or more rows than shapes | A specific message; no preview | Unit, E2E |
| E04-REQ-35 | Three rows, the second without a boundary | Two parcels with their own attributes; a warning that names 1 row | Unit |
| E04-REQ-40 | Administrator with an open preview for RO900000005: switch to the company user. Repeat with a switch while the file is read, and with a reset | An empty import screen each time; nothing of the other client is shown | E2E |
| E04-REQ-45 | No `.prj` and coordinates in degrees; a WGS84 `.prj` with coordinates in metres; one of two parcels outside Romania | A message that the parcels are outside Romania; no preview | Unit, E2E |
| Second scenario A | Run it without `@pending` | It passes | E2E |

Verify: Import each of the four files in `public/samples/` up to the preview.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.2 and 6.2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-6, AD-13
- scenario — tests/e2e/features/a-register-and-import.feature, steps A5, A6, and the second scenario

## Notes

- Extra check for the high risk: compare one corner per sample file with PROJ, as tests/unit/projection.test.ts does. Radu also previews the real file by hand: 69 parcels in the right place and no warning.
- Decision: 2026-12-16, owner — rows without a boundary are left out, with a warning.
- Decision: 2026-12-16, owner — this story was split. Location, crop and the warnings about them are in story 4.6.
- Decision: 2026-12-16, owner — this story only selects an existing RO identifier. Story 4.4 adds "enter" from spec section 3.2.
- Decision: 2026-12-16, owner — a file with a position outside Romania is rejected, with or without a `.prj`.
- "Romania" is the box from 20 to 30 degrees east and from 43.5 to 48.5 degrees north. A place just across the border passes.
- Tried 2026-12-16: degrees read as Stereo 70 land at 19.03 east, 41.34 north, which is a valid position. A position that is not a number makes proj4 throw.
- Decision: 2026-12-16, owner — a date is stored as `2026-03-15`, as the architecture says. The tab "General" of epic 2 shows attribute text as it is, so it shows `2026-03-15`, and the preview 15.03.2026.
- Decision: 2026-12-16, owner — the column `parcel_nr` is also recognised in capital letters.
- Decision: 2026-12-16, owner — a date in the file with a very old year, such as 0026, counts as missing. The limit is 1 January 1900, not 2000 as in the forms, because a file can hold a real date from before 2000.
- Column names and value rules are in AD-13.
- Found 2026-12-16 in shpjs 6.2: a date of spaces gives an invalid date, and a date of zeros a day in 1899. Both are blank. A real date is local midnight, so read its local parts, not UTC. A blank number gives `NaN`. An unknown `.cpg` name is read as UTF-8 without an error.
- Found 2026-12-16 in shpjs 6.2: a row without a boundary gives `null` at its place, so shapes and attributes stay in step. Remove such a row from both together.
- Found 2026-12-16 in shpjs 6.2: a cut-off `.dbf` gives blank rows and no error. Compare the file length with the row count and row length in its header.
- Found 2026-12-16 in shpjs 6.2: a cut-off `.shp` gives fewer shapes and no error. Compare the number of shapes with the number of rows.
- Found 2026-12-16 in shpjs 6.2: each shape carries a `bbox` in the coordinates of the file, and Turf trusts it. Build a new geometry from the converted coordinates, without `bbox`.
- Windows-1250 has only ş and ţ with a cedilla. Change them to ș and ț with a comma, only in text read as Windows-1250.
- Known limit: shpjs reads a blank yes/no value as "no". The real file has no such column.
- Known limit: shpjs reads a row that is marked as deleted in the `.dbf` like any other row.
- Known limit: a column whose name is only digits, such as `2024`, comes before the others.
- An open preview stays when the user chooses another client or RO identifier.
- The store gives no signal for a reset, and a reset creates the same ids again. Only a reset replaces the table that `usePhysicalBlocks` returns. Do not watch `useScopedData` for this: it also changes when story 4.4 adds an RO identifier.
- `gis/` has no translations: it reports reasons and counts, and the preview makes the texts. The import record stores the finished texts in `warnings`.
- `useDemoUsers` and `usePhysicalBlocks` are not limited by scope; every other read goes through `useScopedData`.
- New sample `demo-braila-apia.zip`: the AD-13 columns, no `.cpg`, invented parcels in Brăila outside every demo block, RO code RO900000005, at least one of the three new crops, declared areas that fit the parcels, and one blank date. Extend `scripts/generate-sample-shp.ts` and `scripts/shapefile.ts` (date fields, optional `.cpg`), and list the file on the import screen.
- Existing tests that change: `tests/unit/sampleShp.test.ts` expects three files that all lie in demo blocks and have a `.cpg`; `tests/e2e/smoke.spec.ts` expects three download links.
- `@pending` is on the whole feature file. Move it to the first scenario, which waits for story 4.4.
- Other column names wait for a second real file, see the deferred decisions of the architecture.
