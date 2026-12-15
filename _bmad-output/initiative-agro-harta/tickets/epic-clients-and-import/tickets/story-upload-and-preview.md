---
id: 3
type: story
title: "Users upload an SHP file and preview it"
parent: epic-clients-and-import
covers: ["E04-REQ-10", "E04-REQ-11", "E04-REQ-12", "E04-REQ-13", "E04-REQ-14", "E04-REQ-15", "E04-REQ-16", "E04-REQ-17", "E04-REQ-24", "E04-REQ-25", "E04-REQ-26", "E04-REQ-27", "E04-REQ-28", "E04-REQ-29", "E04-REQ-30"]
invariants: ["INV-1", "INV-6"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: ["1.7"]
refined: false
hitl: false
risk: high
---

# Users upload an SHP file and preview it

## Description

A guided import takes a zipped shapefile for a client and RO identifier, checks it, and previews the parcels on a map and in a table.

**Story 4.3. Scenario steps made possible:** A5, A6.

## Requirements

- **E04-REQ-10 — Preview parcels:** WHEN the user drops a valid ZIP file, the import screen shall preview its parcels on a map and their attributes in a table.
- **E04-REQ-11 — Correct the position:** The importer shall use the pinned EPSG:3844 definition for every Stereo 70 file.
- **E04-REQ-12 — Warn without projection:** IF the ZIP has no `.prj`, THEN the preview shall warn that Stereo 70 was assumed.
- **E04-REQ-13 — Reject bad files:** IF the ZIP lacks a `.shp` or `.dbf`, has no polygons or has several layers, THEN the import screen shall name the problem.
- **E04-REQ-14 — Take location from the block:** IF the file gives no county or locality for a parcel, THEN the preview shall take the missing value from the physical block that contains it.
- **E04-REQ-15 — Ask for a missing location:** IF neither the file nor a physical block gives the county or locality of a parcel, THEN the preview shall ask the user for the missing value before confirmation.
- **E04-REQ-16 — Limit to own clients:** The import screen shall offer only the clients and RO identifiers in the user's scope.
- **E04-REQ-17 — Show progress:** WHILE a file is processed, the import screen shall show progress and block a second upload.
- **E04-REQ-24 — Take location from the file:** The preview shall take the county and locality of each parcel from the file.
- **E04-REQ-25 — Read text without `.cpg`:** IF the ZIP has no `.cpg`, THEN the importer shall read the text as UTF-8, or as Windows-1250 when it is not valid UTF-8.
- **E04-REQ-26 — Show blank dates as empty:** IF a date in the file is blank, THEN the preview shall show an empty cell.
- **E04-REQ-27 — Read the parcel number:** The preview shall show the parcel number from the file, or the row number when the file has none.
- **E04-REQ-28 — Read the crop:** WHEN the file gives a known crop code, a season and a declared area, the preview shall show that crop for the parcel.
- **E04-REQ-29 — Accept an unknown crop:** IF the crop code is unknown, THEN the preview shall show the parcel without a crop and keep the original crop name in its attributes.
- **E04-REQ-30 — Warn about another RO code:** IF the RO code in the file differs from the chosen RO identifier, THEN the preview shall show a warning and still allow the import.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-6` (correct position)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: the three existing sample files. Their columns have other names, so they prove the fallbacks for number and location.
- Must not use: the real RO code, names or shapes from `private-data/` in code, tests, samples or documents.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-10 | demo-ialomita-stereo70.zip | 4 parcels inside block IL-0004 | Unit, E2E |
| E04-REQ-11 | Sample file with an ESRI `.prj` | Within 1 m of the PROJ result | Unit |
| E04-REQ-12 | demo-teleorman-fara-prj.zip | 3 parcels and a warning | Unit, E2E |
| E04-REQ-13 | A text file; a ZIP without `.dbf`; a point file; a ZIP with two layers | A specific message for each | Unit, E2E |
| E04-REQ-14 | Parcels in IL-0004 | Căzănești, Ialomița | Unit |
| E04-REQ-15 | A parcel outside all blocks, in a file without location columns | Confirm is disabled until both are given | Unit, E2E |
| E04-REQ-15, one value | Same, but the file gives the county | Only the locality is asked for | Unit |
| E04-REQ-16 | Company user | One company, two RO identifiers | E2E |
| E04-REQ-17 | Drop a file | Progress, then the preview | E2E |
| E04-REQ-24 | demo-braila-apia.zip, outside all blocks | Brăila and the commune from the file; no question | Unit, E2E |
| E04-REQ-24, unknown code | County code `XX` | Treated as missing | Unit |
| E04-REQ-25 | The same Romanian text in UTF-8 and in Windows-1250, both without `.cpg` | Correct letters in both | Unit |
| E04-REQ-26 | A blank date; the date 2026-03-15 | Empty cell; 15 March, not 14 March | Unit |
| E04-REQ-27 | demo-braila-apia.zip; demo-ialomita-stereo70.zip | Numbers from `parcel_nr`; 1 to 4 | Unit |
| E04-REQ-28 | Crop code 106, season 2026, 12.34 ha | Two-row barley, 2026, 12.34 ha | Unit, E2E |
| E04-REQ-29 | Crop code 999 | No crop; the name stays in the attributes | Unit |
| E04-REQ-30 | demo-braila-apia.zip for another RO identifier | A warning; confirm stays enabled | Unit, E2E |

Verify: Import each of the four files in `public/samples/` up to the preview.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.2 and 6.2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-6, AD-13
- scenario — tests/e2e/features/a-register-and-import.feature, steps A5, A6

## Notes

- Extra check for the high risk: compare one corner per sample file with PROJ, as tests/unit/projection.test.ts does.
- Romanian text in the DBF: use the `.cpg` file when there is one; otherwise E04-REQ-25 applies. The real file has no `.cpg` and holds UTF-8.
- Decision: 2026-12-13, owner — the preview asks the user when a parcel lies outside every physical block. Narrowed by the replan of the same day: only when the file does not give the location either.
- Decision: 2026-12-13, owner — location comes from the file first, then from the physical block, then from the user.
- Decision: 2026-12-13, owner — a different RO code in the file gives a warning and does not stop the import.
- Column names, value rules and the crop codes are in AD-13. Match the crop by code: names in real files contain typing errors.
- shpjs returns a DBF date as local midnight and a blank date as a day in 1899. Read the local parts of the date, not UTC.
- New sample `demo-braila-apia.zip`: the AD-13 columns, no `.cpg`, invented parcels in Brăila outside every demo block, RO code RO900000005, at least one of the three new crops and one blank date. Extend `scripts/generate-sample-shp.ts` and `scripts/shapefile.ts` (date fields, optional `.cpg`), list the file in `ImportPage.tsx`, and update `tests/unit/sampleShp.test.ts`, which expects three files that all lie in demo blocks.
- Open question: what does the import do with a crop season before 2000 or after next year? The crop form of story 2.2 refuses such a season and cannot change it on a saved crop, so that crop could never be edited.
- Assumption: other files of this kind use the same column names. Only one real file was checked.
