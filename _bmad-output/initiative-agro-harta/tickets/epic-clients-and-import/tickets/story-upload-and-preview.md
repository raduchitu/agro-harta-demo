---
id: 3
type: story
title: "Users upload an SHP file and preview it"
parent: epic-clients-and-import
covers: ["E04-REQ-10", "E04-REQ-11", "E04-REQ-12", "E04-REQ-13", "E04-REQ-14", "E04-REQ-15", "E04-REQ-16", "E04-REQ-17"]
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
- **E04-REQ-14 — Take location from the block:** The preview shall take the county and locality of each parcel from the physical block that contains it.
- **E04-REQ-15 — Ask for a missing location:** IF no physical block contains a parcel, THEN the preview shall ask the user for its county and locality before confirmation.
- **E04-REQ-16 — Limit to own clients:** The import screen shall offer only the clients and RO identifiers in the user's scope.
- **E04-REQ-17 — Show progress:** WHILE a file is processed, the import screen shall show progress and block a second upload.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-6` (correct position)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-10 | demo-ialomita-stereo70.zip | 4 parcels inside block IL-0004 | Unit, E2E |
| E04-REQ-11 | Sample file with an ESRI `.prj` | Within 1 m of the PROJ result | Unit |
| E04-REQ-12 | demo-teleorman-fara-prj.zip | 3 parcels and a warning | Unit, E2E |
| E04-REQ-13 | A text file; a ZIP without `.dbf`; a point file; a ZIP with two layers | A specific message for each | Unit, E2E |
| E04-REQ-14 | Parcels in IL-0004 | Căzănești, Ialomița | Unit |
| E04-REQ-15 | A parcel outside all blocks | Confirm is disabled until both are given | Unit, E2E |
| E04-REQ-16 | Company user | One company, two RO identifiers | E2E |
| E04-REQ-17 | Drop a file | Progress, then the preview | E2E |

Verify: Import each of the three files in `public/samples/` up to the preview.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.2 and 6.2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-6
- scenario — tests/e2e/features/a-register-and-import.feature, steps A5, A6

## Notes

- Extra check for the high risk: compare one corner per sample file with PROJ, as tests/unit/projection.test.ts does.
- Romanian text in the DBF: use the `.cpg` file, and fall back to Windows-1250.
- Decision: 2026-12-13, owner — the preview asks the user when a parcel lies outside every physical block.
- Open question: attribute names in a real state export; a real parcel file is needed. Owner: Radu.
