---
id: 4
type: story
title: "Users confirm an import and see the parcels"
parent: epic-clients-and-import
covers: ["E04-REQ-18", "E04-REQ-19", "E04-REQ-20", "E04-REQ-21", "E04-REQ-31"]
invariants: ["INV-1", "INV-2"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: [2, 3]
refined: false
hitl: false
risk: medium
---

# Users confirm an import and see the parcels

## Description

Confirming stores the import and its parcels together, then opens them on the map.

**Story 4.4. Scenario steps made possible:** A7, A8.

## Requirements

- **E04-REQ-18 — Store import:** WHEN the user confirms, the store shall add the import record and all its parcels in one change.
- **E04-REQ-19 — Show result:** WHEN the import is stored, the application shall offer to show the new parcels on the map.
- **E04-REQ-20 — Survive a full store:** IF the browser storage is full, THEN the application shall show an error and keep the earlier data.
- **E04-REQ-21 — Refuse foreign RO identifiers:** IF the RO identifier is outside the user's scope, THEN the store shall refuse the import.
- **E04-REQ-31 — Store crops:** WHEN the import is stored, the store shall add a main crop for each parcel whose crop was recognised.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-2` (both geometries kept)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-18 | Confirm 4 parcels | One import, 4 parcels, under the chosen RO identifier | Unit, E2E |
| E04-REQ-19 | Follow the link | The map fits the 4 parcels; the table lists them | E2E |
| E04-REQ-20 | Simulated quota error | Message; no partial import | Unit |
| E04-REQ-21 | Company user, foreign RO id | `AccessDeniedError`; data unchanged | Unit |
| E04-REQ-31 | Two parcels, one with a recognised crop | Two parcels, one new main crop with its season and declared area | Unit |

Verify: Run scenario A by hand.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.2, 3.3 and 4.3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2, AD-10, AD-13
- scenario — tests/e2e/features/a-register-and-import.feature, steps A7, A8

## Notes

- The parcel number, county, locality and crop come from the preview of story 4.3 through `ImportParcel`. This story does not read the attributes again.
- An imported crop is a main crop (owner, 2026-12-15, Notes of epic 2). `ImportParcel` does not say so; the store action sets it.
- Decision: 2026-12-14, owner — "show the new parcels" filters the map by the RO identifier. Parcels of an earlier import for the same RO identifier are shown too.
