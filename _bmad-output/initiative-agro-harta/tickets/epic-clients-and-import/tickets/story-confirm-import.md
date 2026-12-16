---
id: 4
type: story
title: "Users confirm an import and see the parcels"
parent: epic-clients-and-import
covers: ["E04-REQ-15", "E04-REQ-18", "E04-REQ-19", "E04-REQ-20", "E04-REQ-21", "E04-REQ-31", "E04-REQ-46"]
invariants: ["INV-1", "INV-2"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: [2, 6]
refined: false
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
- **E04-REQ-19 — Show result:** WHEN the import is stored, the application shall offer to show the new parcels on the map.
- **E04-REQ-19 — Show the parcel layer:** WHEN the user opens the new parcels, the map shall turn the layer "Parcele" on.
- **E04-REQ-20 — Survive a full store:** IF the browser storage is full, THEN the application shall show an error and keep the earlier data.
- **E04-REQ-21 — Refuse foreign RO identifiers:** IF the user lacks `shp.import` or the RO identifier is outside the user's scope, THEN the store shall refuse the import.
- **E04-REQ-31 — Store crops:** WHEN the import is stored, the store shall add a main crop for each parcel whose crop was recognised.
- **E04-REQ-46 — Enter a new RO identifier:** WHEN an administrator enters a new RO identifier on the import screen, the store shall add it to the chosen client at once.
- **E04-REQ-46 — Choose it:** WHEN the new RO identifier is stored, the import screen shall choose it for the import.
- **E04-REQ-46 — Refuse a bad code:** IF the new code exists or does not match `RO` plus nine digits, THEN the import screen shall save nothing.
- **E04-REQ-46 — Offer it to administrators only:** IF the user lacks `clients.manage`, THEN the import screen shall offer no field for a new code.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-2` (both geometries kept)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except an existing test that this story names.
- Not in this story: the list of earlier imports (story 4.5).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-15 | Two parcels without a locality; then give it | Confirm is disabled, then enabled | E2E |
| E04-REQ-15, RO identifier | With an open preview, choose another client and no RO identifier yet | The preview stays; confirm is disabled until an RO identifier is chosen | E2E |
| E04-REQ-18 | Confirm 4 parcels | One import by the current user, 4 parcels under the chosen RO identifier, with the file's boundary as `geometryOriginal` and no edited one | Unit, E2E |
| E04-REQ-18, once | Double-click on confirm | One import; the result shows 4 parcels | E2E |
| E04-REQ-18, with warnings | demo-braila-apia.zip for RO900000001 | Confirm is enabled; the record holds the texts of the preview's warnings | Unit, E2E |
| E04-REQ-19 | Turn "Parcele" off on the map, import for an RO identifier without parcels, follow the link | The layer is on, the map fits the 4 parcels and the table lists them | E2E |
| E04-REQ-20 | A storage that refuses the larger data | A message; the data in memory and in the browser is the same as before; the preview stays | Unit, E2E |
| E04-REQ-21 | Company user: a foreign RO id; an unknown id. Farmer: the own RO id | `AccessDeniedError` each time; data unchanged | Unit |
| E04-REQ-31 | Two parcels, one with a recognised crop | Two parcels, one new main crop with its season and declared area | Unit |
| E04-REQ-46 | Administrator: choose a company, enter RO900000098, leave without an import | The code is chosen on the import screen; afterwards the company lists it with 0 parcels | E2E |
| E04-REQ-46, open preview | With an open preview, enter RO900000097 for the same client | The preview stays; the new code is chosen | E2E |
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
- An imported crop is a main crop (owner, 2026-12-15, Notes of the epic). `ImportParcel` does not say so; the store action sets it.
- Decision: 2026-12-16, owner — the user can select or enter the RO identifier (spec section 3.2). Only administrators may enter one, and it is stored at once, not with the import.
- The store action and the rules for a code come from story 4.2. Features may not import each other, so each screen checks the format itself. Keep the two checks equal with a unit test that reads both.
- Decision: 2026-12-14, owner — "show the new parcels" filters the map by the RO identifier. Parcels of an earlier import for the same RO identifier are shown too.
- This story writes all steps of the first scenario that are still missing, also A2 to A4.
- Checked 2026-12-16 with a trial of Zustand: a save to a full storage throws, keeps the old stored data and leaves the new data in memory. Setting the earlier tables again restores both. `RefusedError` has the reason `storageFull`.
