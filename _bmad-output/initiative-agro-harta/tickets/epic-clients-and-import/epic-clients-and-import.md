---
type: epic
title: "Administrators register clients and import their parcels"
parent: initiative-agro-harta
covers: [CAP-4]
invariants: ["INV-1", "INV-2", "INV-3", "INV-6"]
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: ["epic-map-explorer"]
status: done
refined: true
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
- **E04-REQ-03 — Require fields:** IF the name is empty, or a holding's or company's name is already used by the same client type, THEN the form shall save nothing.
- **E04-REQ-04 — Refuse other roles:** IF the user lacks `clients.manage`, THEN the store shall refuse a change of a client or an RO identifier.
- **E04-REQ-05 — Add RO identifier:** WHEN an administrator adds an RO identifier, the client shall list it with its parcel count.
- **E04-REQ-06 — Keep codes unique:** IF the code exists or does not match `RO` plus at least nine digits, THEN the form shall save nothing.
- **E04-REQ-07 — Set access:** WHEN an administrator changes a user's clients or permissions, the new access shall apply at the next switch to that user.
- **E04-REQ-08 — Show assigned users:** The clients screen shall show the users assigned to each client.
- **E04-REQ-09 — Keep one administrator:** IF a change removes `users.manage` from the last user who has it, THEN the store shall refuse it.
- **E04-REQ-10 — Preview parcels:** WHEN the user drops a valid ZIP file, the import screen shall preview its parcels on a map and their attributes in a table.
- **E04-REQ-11 — Correct the position:** The importer shall use the pinned EPSG:3844 definition for every Stereo 70 file.
- **E04-REQ-12 — Warn without projection:** IF the ZIP has no `.prj`, THEN the preview shall warn that Stereo 70 was assumed.
- **E04-REQ-13 — Reject bad files:** IF the ZIP lacks a `.shp` or `.dbf`, has no polygons or has several layers, THEN the import screen shall name the problem.
- **E04-REQ-14 — Take location from the block:** IF the file misses a parcel's county or locality, THEN the preview shall take the value from the physical block that contains the parcel.
- **E04-REQ-15 — Ask for a missing location:** IF neither the file nor a physical block gives a parcel's county or locality, THEN the preview shall ask the user for it before confirmation.
- **E04-REQ-16 — Limit to own clients:** The import screen shall offer only the clients and RO identifiers in the user's scope.
- **E04-REQ-17 — Show progress:** WHILE a file is processed, the import screen shall show progress and block a second upload.
- **E04-REQ-18 — Store import:** WHEN the user confirms, the store shall add the import record and all its parcels in one change.
- **E04-REQ-19 — Show result:** WHEN the import is stored, the application shall offer to show the new parcels on the map.
- **E04-REQ-20 — Survive a full store:** IF the browser storage is full, THEN the application shall show an error and keep the earlier data.
- **E04-REQ-21 — Refuse foreign RO identifiers:** IF the user lacks `shp.import` or the RO identifier is outside the user's scope, THEN the store shall refuse the import.
- **E04-REQ-22 — List imports:** The import history shall list the imports in the user's scope, newest first.
- **E04-REQ-23 — Show details:** Each history row shall show the file, client, RO identifier, user, date, parcel count and warnings.
- **E04-REQ-24 — Take location from the file:** The preview shall take the county and locality of each parcel from the file.
- **E04-REQ-25 — Read text without `.cpg`:** IF the ZIP has no `.cpg`, THEN the importer shall read valid UTF-8 as UTF-8 and any other text as Windows-1250.
- **E04-REQ-26 — Show blank values as missing:** IF a date or a number in the file is blank, THEN the preview shall show the dash for a missing value.
- **E04-REQ-27 — Read the parcel number:** The preview shall show the parcel number from the file, or the row number when the file has none.
- **E04-REQ-28 — Read the crop:** WHEN the file gives a known crop code, a usable season and a usable declared area, the preview shall show that crop for the parcel.
- **E04-REQ-29 — Accept an unknown crop:** IF the crop code is unknown, THEN the preview shall show the parcel without a crop and keep the original crop name in its attributes.
- **E04-REQ-30 — Warn about another RO code:** IF the RO code in the file differs from the chosen RO identifier, THEN the preview shall show a warning and still allow the import.
- **E04-REQ-31 — Store crops:** WHEN the import is stored, the store shall add a main crop for each parcel whose crop was recognised.
- **E04-REQ-32 — Accept WGS84:** WHEN the `.prj` names geographic WGS84, the importer shall keep the coordinates unchanged.
- **E04-REQ-33 — Warn about another system:** IF the `.prj` names another readable system, THEN the preview shall show the converted parcels with a warning about the unverified system.
- **E04-REQ-34 — Reject unreadable files:** IF the ZIP, the `.shp`, the `.dbf` or the `.prj` cannot be read, THEN the import screen shall name the problem.
- **E04-REQ-35 — Skip rows without a boundary:** IF some rows have no boundary, THEN the preview shall leave them out and show a warning with their number.
- **E04-REQ-36 — Refuse an unusable crop:** IF a known crop code lacks a usable season or area, THEN the preview shall show no crop and warn with the parcel count.
- **E04-REQ-37 — Fill missing locations:** WHEN the user gives a missing county or locality, the preview shall use it for every parcel that misses that value.
- **E04-REQ-38 — Adjust a location:** The preview shall let the user change a county or locality that came from the user, parcel by parcel.
- **E04-REQ-39 — Warn about known numbers:** IF the RO identifier already has parcels with numbers from the preview, THEN the preview shall warn with their count and still allow the import.
- **E04-REQ-40 — Discard the preview:** WHEN the account changes or the demo data is reset, the import screen shall discard the chosen client, the file and the preview.
- **E04-REQ-41 — Require CUI and county:** IF a company's CUI is empty or already used, or a company or farmer has no county, THEN the form shall save nothing.
- **E04-REQ-42 — Show the hierarchy:** The clients screen shall show the user's holdings, companies, farmers and RO identifiers as an expandable tree with parcel counts.
- **E04-REQ-43 — Keep managers unlimited:** IF a user without access to all clients would hold `clients.manage` or `users.manage`, THEN the access form shall save nothing.
- **E04-REQ-44 — Refuse access changes:** IF the user lacks `users.manage`, THEN the store shall refuse a change of a user's access.
- **E04-REQ-45 — Reject positions outside Romania:** IF a converted position is outside Romania, THEN the import screen shall name the problem.
- **E04-REQ-46 — Enter a new RO identifier:** WHEN an administrator enters an RO identifier on the import screen for a client without one, the store shall add it at once.
- **E04-REQ-47 — Warn about a larger crop area:** IF a declared crop area is larger than its parcel, THEN the preview shall keep the crop and warn with the parcel count.
- **E04-REQ-48 — Require a CNP:** IF a farmer's CNP is empty or already used, THEN the form shall save nothing.
- **E04-REQ-49 — Show client data:** The clients screen shall show the CUI and county of each company, and the CNP and county of each farmer.
- **E04-REQ-50 — Tell farmers apart:** The client list of the import screen shall show the CNP beside the name of each farmer.
- **E04-REQ-51 — One code per client:** IF a client already has an RO identifier, THEN the store shall refuse another one for that client.
- **E04-REQ-52 — Choose the only code:** WHEN the user chooses a client with exactly one RO identifier, the import screen shall choose and show that RO identifier.
- **E04-REQ-53 — Keep earlier codes:** WHERE stored data has a client with several RO identifiers, the application shall keep them with their imports and parcels.
- **E04-REQ-54 — Name and explain the code:** The application shall name the RO identifier "Cod APIA (RO)" and explain it at each field where a user types one.
- **E04-REQ-55 — Show the destination:** WHILE a preview is open, the import screen shall show the client, the RO identifier and the parcel count directly above the confirmation.
- **E04-REQ-56 — Acknowledge another client:** WHILE the chosen client differs from the client at the choice of the file, the import screen shall require an acknowledgment before the confirmation.
- **E04-REQ-57 — Correct an unused code:** WHEN an administrator corrects an RO identifier without imports and parcels, the store shall replace its code.
- **E04-REQ-58 — Protect a used code:** IF an RO identifier has an import or a parcel, THEN the store shall refuse a correction of its code.
- **E04-REQ-59 — Take the code from the file:** WHEN an administrator opens a file with exactly one valid `farm_id` for a client without an RO identifier, the import screen shall propose that code.
- **E04-REQ-60 — Leave out a foreign code:** IF the `farm_id` belongs to another client, THEN the import screen shall propose nothing and say so.

## Story Coverage Matrix

In build order.

| Story | Slice | Requirements | Invariants | Scenario steps |
| --- | --- | --- | --- | --- |
| **4.3** | Users upload an SHP file and preview it | E04-REQ-10 to 13, 16 to 17, 25 to 27, 32 to 35, 40, 45 | INV-1, INV-3, INV-6 | A5, A6 |
| **4.6** | Users complete and check the parcels in the preview | E04-REQ-14 to 15, 24, 28 to 30, 36 to 39, 47 | INV-1 | None |
| **4.1** | Administrators create and edit clients | E04-REQ-01 to 04, 41 to 42, 48 to 50 | INV-1 | A1, A2, A3 |
| **4.2** | Administrators add RO identifiers and set user access | E04-REQ-04 to 09, 43 to 44 | INV-1 | A4 |
| **4.4** | Users confirm an import and see the parcels | E04-REQ-15, 18 to 21, 31, 46 | INV-1, INV-2 | A7, A8 |
| **4.7** | Each client has one APIA code, and the import shows its destination | E04-REQ-06, 46, 51 to 58 | INV-1, INV-5 | None; A4 to A7 stay |
| **4.5** | Users review past imports | E04-REQ-22 to 23 | INV-1 | None |
| **4.8** | Administrators take the APIA code of a client from the file | E04-REQ-59 to 60 | INV-1 | None |

## Done when

- Both scenarios A run without `@pending` and pass.
- The four sample files import with the correct position and warnings.
- A failed or refused import leaves the data unchanged, in memory and in the browser.
- The store refuses client, access and import changes from a user without the permission or the ownership.
- No client gets a second RO identifier, and clients that already have two keep both with all their parcels.

## Boundaries

- Non-goal: deleting clients, RO identifiers or imports; the spec does not ask for it.
- Non-goal: changing an RO code that has an import or a parcel, moving a code to another client, or merging two codes. Separate work, see `deferred-work.md`.
- Non-goal: creating users or changing their role; the administrator changes access only.
- Non-goal: merging a new import with existing parcels of the same number. The user gets a warning only.
- Non-goal: choosing single parcels of a file, or changing boundaries and attributes in the preview.
- Non-goal: a question before an open preview or client form is lost.
- Touch point: the client tree from Phase 1; this epic takes over `features/clients/`.
- Touch point: the question about unsaved input; owner: epic-map-explorer, story 1.9. It stays unchanged.

## References

- parent — _bmad-output/initiative-agro-harta/initiative-agro-harta.md, section Capabilities
- spec — docs/spec/agro-harta-spec.md, sections 2.1, 3.1, 3.2, 6.2 and 7
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-3, AD-6, AD-10, AD-13, AD-14, File ownership

## Notes

- Decision: 2026-12-13, owner — replan after a real parcel file arrived: its columns are the reference import format (AD-13). Stories 4.3 and 4.4 changed; E04-REQ-24 to 31 are new.
- Decision: 2026-12-13, owner — a different RO code in the file gives a warning and does not stop the import.
- Decision: 2026-12-15, owner — an imported crop is a main crop. Story 2.7 adds main and second crops to the crop record and must be done before this epic starts. `tickets.toml` does not show this, because a declared dependency would make this epic wait for all of epic 2. Story 2.7 is done.
- Decision: 2026-12-16, owner — the build order is 4.3, 4.1, 4.2, 4.4, 4.5. Reading SHP files is the riskiest part and needs no client screen. Story 4.3 waits only for story 1.7, so it can also run beside story 4.1. Story 4.6 was added after 4.3 later that day, see below.
- Decision: 2026-12-16, owner — an open preview or client form is lost without a question when the user opens another screen. Nothing stored is affected, and no frozen file changes.
- Decision: 2026-12-16, owner — the rules for crops, locations, empty rows and known numbers are in the Notes of stories 4.3 and 4.6, the CUI in story 4.1, and the access of managers in story 4.2.
- Decision: 2026-12-16, owner — story 4.3 was twice the size of any other story, so it was split. Story 4.3 reads and places the file; the new story 4.6 adds location, crop and the warnings about them. The build order is now 4.3, 4.6, 4.1, 4.2, 4.4, 4.5.
- Decision: 2026-12-16, owner — a file with parcels outside Romania is rejected (E04-REQ-45), administrators can enter a new RO identifier during an import (E04-REQ-46), and a crop area larger than the parcel gives a warning (E04-REQ-47).
- Decision: 2026-12-16, owner — a farmer has a required and unique CNP, and two farmers may have the same name (E04-REQ-03 changed, E04-REQ-48 and 50 are new). The clients screen shows the CUI, the CNP and the county (E04-REQ-49). The details are in the Notes of story 4.1, which also makes the change to three frozen files.
- Decision: 2026-12-16, owner — correct course: an RO identifier is the APIA code of the Registrul unic de identificare, and a company or a farmer has at most one. Source: Ordinul MADR nr. 102/2024, Art. 3 and 4, https://legislatie.just.ro/Public/DetaliiDocument/280442. Story 4.7 implements it, and stories 4.1 to 4.6 stay as records of what was built.
- This supersedes, from story 4.7 on:
  - "`RO` plus nine digits" in E04-REQ-06 and in stories 4.2 and 4.4: now at least nine. E04-REQ-06 changed.
  - "A client gets one or more RO identifiers" in story 4.2, and the cases of stories 4.2 and 4.4 that add a code to a client with one. E04-REQ-46 changed, E04-REQ-51 is new.
  - "An RO identifier is never changed", the earlier non-goal of this epic: a code without imports and parcels can be corrected (E04-REQ-57 and 58).
  - In story 4.4, the confirmation waits for the choice of an RO identifier after another client is chosen: the only code is now chosen at once, and an acknowledgment is needed instead (E04-REQ-52 and 56).
  - The demo data of the stories in epics 1 and 4, with two codes for "Agro Farm SRL (demo)".
- Unchanged: another RO code in the file gives a warning and does not stop the import (owner, 2026-12-13).
- Decision: 2026-12-16, owner — existing browsers are not migrated or reset. A client with two codes keeps both and gets no third one (E04-REQ-53).
- Decision: 2026-12-16, owner — taking the code from the file is a story of its own, 4.8. It changes the rule of story 4.3 that no file is taken before an RO identifier is chosen, for administrators only.
- Decision: 2026-12-16, owner — the build order is now 4.7, 4.5, 4.8, and then epic 5. Stories 4.5, 4.7 and 4.8 change the import screen, so each waits for the one before.
- Decision: 2026-12-16, owner — the focus of the keyboard is never lost when the field for a code goes away. The rules are in story 4.7. Story 4.8 allows a first code with a preview that needs no acknowledgment, so its refinement must say where the focus goes then.
- These tickets keep the term "RO identifier" for the APIA code. Only the texts of the application change.
- No epic PRD or UX design: the initiative decision of 2026-12-13 skips them, and the spec, the architecture and these Notes settle the epic.
