---
type: epic
title: "Administrators register clients and import their parcels"
parent: initiative-agro-harta
covers: [CAP-4]
invariants: ["INV-1", "INV-2", "INV-6"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: ["epic-map-explorer"]
refined: false
risk: high
---

# Administrators register clients and import their parcels

## Description

Phase 4. Adds client management and the SHP import, from upload to history.

## Outcome

An administrator registers a client and sees the parcels from a state SHP file on the map within one session.

## Requirements

- **E04-REQ-01 — Create clients:** WHEN an administrator saves a new holding, company or farmer, the client tree shall show it.
- **E04-REQ-02 — Edit clients:** WHEN an administrator changes a company's holding, the client tree shall move the company.
- **E04-REQ-03 — Require fields:** IF the name is empty or already used by the same client type, THEN the form shall save nothing.
- **E04-REQ-04 — Refuse other roles:** IF the user lacks `clients.manage`, THEN the store shall refuse the change.
- **E04-REQ-05 — Add RO identifier:** WHEN an administrator adds an RO identifier, the client shall list it with its parcel count.
- **E04-REQ-06 — Keep codes unique:** IF the code exists or does not match `RO` plus nine digits, THEN the form shall save nothing.
- **E04-REQ-07 — Set access:** WHEN an administrator changes a user's clients or permissions, the new access shall apply at the next switch to that user.
- **E04-REQ-08 — Show assigned users:** The clients screen shall show the users assigned to each client.
- **E04-REQ-09 — Keep one administrator:** IF a change removes `users.manage` from the last user who has it, THEN the store shall refuse it.
- **E04-REQ-10 — Preview parcels:** WHEN the user drops a valid ZIP file, the import screen shall preview its parcels on a map and their attributes in a table.
- **E04-REQ-11 — Correct the position:** The importer shall use the pinned EPSG:3844 definition for every Stereo 70 file.
- **E04-REQ-12 — Warn without projection:** IF the ZIP has no `.prj`, THEN the preview shall warn that Stereo 70 was assumed.
- **E04-REQ-13 — Reject bad files:** IF the ZIP lacks a `.shp` or `.dbf`, has no polygons or has several layers, THEN the import screen shall name the problem.
- **E04-REQ-14 — Take location from the block:** IF the file gives no county or locality for a parcel, THEN the preview shall take the missing value from the physical block that contains it.
- **E04-REQ-15 — Ask for a missing location:** IF neither the file nor a physical block gives the county or locality of a parcel, THEN the preview shall ask the user for the missing value before confirmation.
- **E04-REQ-16 — Limit to own clients:** The import screen shall offer only the clients and RO identifiers in the user's scope.
- **E04-REQ-17 — Show progress:** WHILE a file is processed, the import screen shall show progress and block a second upload.
- **E04-REQ-18 — Store import:** WHEN the user confirms, the store shall add the import record and all its parcels in one change.
- **E04-REQ-19 — Show result:** WHEN the import is stored, the application shall offer to show the new parcels on the map.
- **E04-REQ-20 — Survive a full store:** IF the browser storage is full, THEN the application shall show an error and keep the earlier data.
- **E04-REQ-21 — Refuse foreign RO identifiers:** IF the RO identifier is outside the user's scope, THEN the store shall refuse the import.
- **E04-REQ-22 — List imports:** The import history shall list the imports in the user's scope, newest first.
- **E04-REQ-23 — Show details:** Each history row shall show the file, RO identifier, user, date, parcel count and warnings.
- **E04-REQ-24 — Take location from the file:** The preview shall take the county and locality of each parcel from the file.
- **E04-REQ-25 — Read text without `.cpg`:** IF the ZIP has no `.cpg`, THEN the importer shall read the text as UTF-8, or as Windows-1250 when it is not valid UTF-8.
- **E04-REQ-26 — Show blank dates as empty:** IF a date in the file is blank, THEN the preview shall show an empty cell.
- **E04-REQ-27 — Read the parcel number:** The preview shall show the parcel number from the file, or the row number when the file has none.
- **E04-REQ-28 — Read the crop:** WHEN the file gives a known crop code, a season and a declared area, the preview shall show that crop for the parcel.
- **E04-REQ-29 — Accept an unknown crop:** IF the crop code is unknown, THEN the preview shall show the parcel without a crop and keep the original crop name in its attributes.
- **E04-REQ-30 — Warn about another RO code:** IF the RO code in the file differs from the chosen RO identifier, THEN the preview shall show a warning and still allow the import.
- **E04-REQ-31 — Store crops:** WHEN the import is stored, the store shall add a main crop for each parcel whose crop was recognised.

## Story Coverage Matrix

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **4.1** | Administrators create and edit clients | E04-REQ-01 to 04 | INV-1 | A1, A2, A3 |
| **4.2** | Administrators add RO identifiers and set user access | E04-REQ-05 to 09 | INV-1 | A4 |
| **4.3** | Users upload an SHP file and preview it | E04-REQ-10 to 17, E04-REQ-24 to 30 | INV-1, INV-6 | A5, A6 |
| **4.4** | Users confirm an import and see the parcels | E04-REQ-18 to 21, E04-REQ-31 | INV-1, INV-2 | A7, A8 |
| **4.5** | Users review past imports | E04-REQ-22 to 23 | INV-1 | A8 |

## Done when

- Scenario A runs without `@pending` and passes.
- The four sample files import with the correct position and warnings.
- A failed import leaves the data unchanged.

## Boundaries

- Non-goal: deleting clients or imports; the spec does not ask for it.
- Non-goal: merging a new import with existing parcels of the same number.
- Touch point: the client tree from Phase 1; this epic takes over `features/clients/`.

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, File ownership

## Notes

- Decision: 2026-12-13, owner — replan after a real parcel file arrived: its columns are the reference import format (AD-13). Stories 4.3 and 4.4 changed; E04-REQ-24 to 31 are new.
- Decision: 2026-12-13, owner — a different RO code in the file gives a warning and does not stop the import.
- Decision: 2026-12-15, owner — an imported crop is a main crop. Story 2.7 adds main and second crops to the crop record and must be done before this epic starts. `tickets.toml` does not show this, because a declared dependency would make this epic wait for all of epic 2.
