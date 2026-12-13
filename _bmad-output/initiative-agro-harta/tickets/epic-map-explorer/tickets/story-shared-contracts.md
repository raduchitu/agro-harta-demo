---
id: 7
type: story
title: "Shared components and contracts are ready for parallel work"
parent: epic-map-explorer
covers: ["E01-REQ-25", "E01-REQ-26", "E01-REQ-27", "E01-REQ-28", "E01-REQ-29", "E01-REQ-30", "E01-REQ-31"]
invariants: ["INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [5, 6]
refined: false
hitl: false
risk: high
---

# Shared components and contracts are ready for parallel work

## Description

The shared form components exist, and a trial of each stub by its future owner shows that epics 2, 3 and 4 need no change to a frozen file.

**Story 1.7. Scenario steps made possible:** none; this story enables others.

## Requirements

- **E01-REQ-25 — Provide components:** The component library shall provide button, text field, select, date field, tabs, dialog, confirmation and message components.
- **E01-REQ-26 — Share scenario steps:** The common step definitions shall cover sign-in, parcel selection and page reload.
- **E01-REQ-27 — Prove the edit session:** A throwaway trial shall drag a vertex with Terra Draw through `startEdit` on the fallback map.
- **E01-REQ-28 — Freeze contracts:** The architecture document shall record the date on which the shared files were frozen.
- **E01-REQ-29 — Know every county:** The domain shall list the 41 counties and Bucharest with their official codes.
- **E01-REQ-30 — Cover declared crops:** The domain crop types shall include two-row barley, fodder plants and uncultivated land.
- **E01-REQ-31 — Carry parcel data:** The import contract shall carry the number of each parcel and an optional crop with type, season and declared hectares.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-25 | Open each component by keyboard | Each one works without a mouse | E2E, by eye |
| E01-REQ-26 | Run scenarios D and F | They use the shared steps | E2E |
| E01-REQ-27 | Trial branch | The draft changes; the contract needs no change, or changes now | By eye |
| E01-REQ-28 | Read the file ownership section | A dated note is present | Review |
| E01-REQ-29 | `DB`; `B`; `XX` | Dâmbovița; București; no county. 42 entries in total | Unit |
| E01-REQ-30 | The crop type list | 10 types: the 7 from Phase 0 and the 3 new ones | Unit |
| E01-REQ-31 | `ImportParcel` with and without a crop | Both compile; a parcel without a number does not | Typecheck |
| Boundary, demo data | Generate the seed before and after the change | Identical tables | Unit |
| Boundary, old browser data | Stored data of version 1 | Replaced by a new seed | Unit |

Verify: Read the stubs of epics 2, 3 and 4 and confirm that each can be filled without editing a frozen file.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 9
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-3, AD-9 to AD-13

## Notes

- Extra check for the high risk: an error here costs three agents rework, so the owner reviews the contracts before the parallel phases start.
- Decision: 2026-12-13, owner — the contract changes of the replan (AD-13) land here, before the freeze.
- A parcel and a client keep storing the county name. The code is only a key for reading files.
- `ImportParcel` in `src/store/types.ts` gets `number` and `crop`, which is `null` or the type, season year and cultivated area of `Crop`.
- Raise `STORE_VERSION` from 1 to 2, because two persisted types change (AD-10).
- `generateSeed` picks from all of `CROP_TYPES` today. Give it its own list of the current 7 crops: otherwise the demo crops change and uncultivated land can get a policy.
- `tests/unit/generateSeed.test.ts` expects a demo block in every county of `COUNTIES`. Change it to the 5 demo counties.
