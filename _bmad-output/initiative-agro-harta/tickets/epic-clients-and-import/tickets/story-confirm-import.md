---
id: 4
type: story
title: "Users confirm an import and see the parcels"
parent: epic-clients-and-import
covers: ["E04-REQ-15", "E04-REQ-18", "E04-REQ-19", "E04-REQ-20", "E04-REQ-21", "E04-REQ-31", "E04-REQ-46"]
invariants: ["INV-1", "INV-2"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: [2, 6]
refined: true
hitl: false
risk: medium
---

# Users confirm an import and see the parcels

## Description

Confirming stores the import and its parcels together, then opens them on the map.

**Story 4.4. Scenario steps made possible:** A7, A8. This completes scenario A.

## Requirements

- **E04-REQ-15 — Ask for a missing location:** IF neither the file nor a physical block gives a parcel's county or locality, THEN the preview shall ask the user for it before confirmation.
- **E04-REQ-15 — Confirm complete parcels:** WHILE a parcel has no county or locality, the import screen shall disable the confirmation.
- **E04-REQ-15 — Confirm for an RO identifier:** WHILE no RO identifier is chosen, the import screen shall disable the confirmation.
- **E04-REQ-18 — Store import:** WHEN the user confirms, the store shall add the import record and all its parcels in one change.
- **E04-REQ-18 — Confirm once:** WHEN the import is stored, the import screen shall replace the preview with the number of imported parcels.
- **E04-REQ-18 — Clear the result:** WHEN the user chooses another file, the import screen shall remove the result of the earlier import.
- **E04-REQ-19 — Show result:** WHEN the import is stored, the application shall offer to show the new parcels on the map.
- **E04-REQ-19 — Filter the map:** WHEN the user opens the new parcels, the map shall filter by the RO identifier of the stored import.
- **E04-REQ-19 — Show the parcel layer:** WHEN the user opens the new parcels, the map shall turn the layer "Parcele" on.
- **E04-REQ-20 — Survive a full store:** IF the browser storage is full, THEN the application shall show an error and keep the earlier data.
- **E04-REQ-20 — Keep the preview:** IF the browser storage is full, THEN the import screen shall keep the preview with the locations that the user gave.
- **E04-REQ-21 — Refuse foreign RO identifiers:** IF the user lacks `shp.import` or the RO identifier is outside the user's scope, THEN the store shall refuse the import.
- **E04-REQ-31 — Store crops:** WHEN the import is stored, the store shall add a main crop for each parcel whose crop was recognised.
- **E04-REQ-46 — Enter a new RO identifier:** WHEN an administrator enters a new RO identifier on the import screen, the store shall add it to the chosen client at once.
- **E04-REQ-46 — Choose it:** WHEN the new RO identifier is stored, the import screen shall choose it for the import.
- **E04-REQ-46 — Correct the typing:** WHEN an administrator saves a new code, the store shall keep it in capital letters without outer spaces.
- **E04-REQ-46 — Refuse a bad code:** IF the new code exists or does not match `RO` plus nine digits, THEN the import screen shall save nothing.
- **E04-REQ-46 — Say why:** IF the import screen refuses a code, THEN it shall show the reason beside the field.
- **E04-REQ-46 — Help with the first code:** IF the chosen client has no RO identifier, THEN the import screen shall tell an administrator to enter one.
- **E04-REQ-46 — Offer it to administrators only:** IF the user lacks `clients.manage`, THEN the import screen shall offer no field for a new code.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-2` (both geometries kept)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the existing tests in the Notes.
- Must not change: the stored data format and `STORE_VERSION`.
- Not in this story: the list of earlier imports (story 4.5).
- Not in this story: a message for a full storage when a new RO identifier is saved. AD-10 accepts the raw error outside an import.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-15 | Two parcels without a county and a locality. Give both for all, then another locality for one parcel, and confirm | Confirm is disabled until both are given; each parcel is stored with the location that the preview shows | E2E |
| E04-REQ-15, RO identifier | With an open preview, choose another client and no RO identifier yet | The preview stays; confirm is disabled until an RO identifier is chosen | E2E |
| E04-REQ-18 | Confirm 4 parcels | One import by the current user, with the file name, the coordinate source and the UTC time of the confirmation; 4 parcels under the chosen RO identifier, with the file's attributes, its boundary as `geometryOriginal` and no edited one | Unit, E2E |
| E04-REQ-18, once | Double-click on confirm | One import; the result shows 4 parcels | E2E |
| E04-REQ-18, company user | Import demo-ialomita-stereo70.zip for RO900000002 | Stored with the company user as the importer; 8 parcels under that RO identifier | Unit, E2E |
| E04-REQ-18, next file | After an import, choose a second file | The result is gone; the preview of the second file shows for the same client and RO identifier | E2E |
| E04-REQ-18, with warnings | demo-braila-apia.zip for RO900000001 | Confirm is enabled; the record holds the texts of the preview's warnings; the 5 parcels are stored with the crops of the preview | Unit, E2E |
| E04-REQ-19 | Turn "Parcele" off on the map, import for an RO identifier without parcels, follow the link | The layer is on, the map fits the 4 parcels and the table lists them | E2E |
| E04-REQ-19, other choice | Import, then choose another client, then follow the link | The map shows the RO identifier of the import, not the new choice | E2E |
| E04-REQ-20 | After an earlier saved change, a storage that refuses the larger data | A message; the data in memory and in the browser is the same as before; the preview and a typed locality stay | Unit, E2E |
| E04-REQ-21 | Company user: a foreign RO id; an unknown id. Farmer: the own RO id | `AccessDeniedError` each time; data unchanged | Unit |
| E04-REQ-31 | Two parcels, one with a recognised crop | Two parcels, one new main crop with its season, declared area and empty notes | Unit |
| E04-REQ-46 | Administrator: choose a company, enter RO900000098, leave without an import | The code is chosen on the import screen; afterwards the company lists it with 0 parcels | E2E |
| E04-REQ-46, open preview | With an open preview, enter RO900000097 for the same client | The preview stays; the new code is chosen | E2E |
| E04-REQ-46, typing | Choose a farmer, enter " ro900000096 " | Stored for that farmer and chosen as RO900000096 | E2E |
| E04-REQ-46, first code | Create a company without an RO identifier and give the company user access to it. Choose it as administrator, then as company user | The administrator is told to enter one; the company user sees today's message | E2E |
| E04-REQ-46, bad code | RO900000001, which another client has; "ABC" | A message for each; data unchanged | E2E |
| E04-REQ-46, company user | Open the import screen | Only the two codes of the own company; no field for a new one | E2E |
| First scenario A | Run it without `@pending` | It passes | E2E |

Verify: Run scenario A by hand.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.2, 3.3 and 4.3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2, AD-10, AD-13
- scenario — tests/e2e/features/a-register-and-import.feature, steps A7, A8

## Notes

- The parcel number, county, locality and crop come from the preview of stories 4.3 and 4.6 through `ImportParcel`. This story does not read the attributes again.
- An imported crop is a main crop (owner, 2026-12-15, Notes of the epic). `ImportParcel` has no kind and no notes; the store action sets both.
- In the preview, a county or locality carries its source, and has no value while the user has not answered. `ImportParcel` takes the value only.
- The import record stores the warnings as the preview shows them at the moment of the confirmation.
- Decision: 2026-12-16, owner — the user can select or enter the RO identifier (spec section 3.2). Only administrators may enter one, and it is stored at once, not with the import.
- Decision: 2026-12-16, owner — an RO code may be typed with outer spaces and small letters (Notes of story 4.2, which names this story).
- The store action of story 4.2 corrects the typing and refuses duplicates, but does not check the format. Features may not import each other, so each screen checks the format itself. Keep the two checks equal with a unit test that reads both. The preview of story 4.6 already has the pattern of a code.
- Decision: 2026-12-14, owner — "show the new parcels" filters the map by the RO identifier. Parcels of an earlier import for the same RO identifier are shown too.
- This story writes all steps of the first scenario that are still missing, also A2 to A4. Step A3 must supply a CUI and a county.
- Existing tests: the helpers for the client and RO forms are inside `clients.spec.ts` and `client-access.spec.ts`; move them to `support/clients.ts` for the steps. `chooseRoIdentifier` in `support/import.ts` knows only the demo data. No expected result changes.
- The message for a client without an RO identifier says today that no import is possible. For administrators this is no longer true. An existing test reads its first words as administrator, so both texts start with them.
- Decision: 2026-12-16, owner — after an import, the client and the RO identifier stay chosen, and the result stays until the next file.
- Decision: 2026-12-16, owner — a full storage while a new RO identifier is saved gives no message, as for every save outside an import (AD-10).
- Checked twice on 2026-12-16 with a trial of Zustand: a save to a full storage throws, keeps the old stored data and leaves the new data in memory. Setting the earlier tables again restores both. `RefusedError` has the reason `storageFull`.
