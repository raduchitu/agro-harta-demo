---
id: 6
type: story
title: "Users complete and check the parcels in the preview"
parent: epic-clients-and-import
covers: ["E04-REQ-14", "E04-REQ-15", "E04-REQ-24", "E04-REQ-28", "E04-REQ-29", "E04-REQ-30", "E04-REQ-36", "E04-REQ-37", "E04-REQ-38", "E04-REQ-39", "E04-REQ-47"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [3]
refined: true
hitl: false
risk: medium
---

# Users complete and check the parcels in the preview

## Description

The preview of story 4.3 also shows the location and crop of each parcel, asks for a missing location, and warns about doubtful data.

**Story 4.6. Scenario steps made possible:** None. Story 4.4 stores what this preview resolves.

## Requirements

- **E04-REQ-14 — Take location from the block:** IF the file misses a parcel's county or locality, THEN the preview shall take the value from the physical block that contains the parcel.
- **E04-REQ-15 — Ask for a missing location:** IF neither the file nor a physical block gives a parcel's county or locality, THEN the preview shall ask the user for it before confirmation.
- **E04-REQ-24 — Take location from the file:** The preview shall take the county and locality of each parcel from the file.
- **E04-REQ-28 — Read the crop:** WHEN the file gives a known crop code, a usable season and a usable declared area, the preview shall show that crop for the parcel.
- **E04-REQ-29 — Accept an unknown crop:** IF the crop code is unknown, THEN the preview shall show the parcel without a crop and keep the original crop name in its attributes.
- **E04-REQ-30 — Warn about another RO code:** IF the RO code in the file differs from the chosen RO identifier, THEN the preview shall show a warning and still allow the import.
- **E04-REQ-36 — Refuse an unusable crop:** IF a known crop code lacks a usable season or area, THEN the preview shall show no crop and warn with the parcel count.
- **E04-REQ-37 — Fill missing locations:** WHEN the user gives a missing county or locality, the preview shall use it for every parcel that misses that value.
- **E04-REQ-38 — Adjust a location:** The preview shall let the user change a county or locality that came from the user, parcel by parcel.
- **E04-REQ-39 — Warn about known numbers:** IF the RO identifier already has parcels with numbers from the preview, THEN the preview shall warn with their count and still allow the import.
- **E04-REQ-47 — Warn about a larger crop area:** IF a declared crop area is larger than its parcel, THEN the preview shall keep the crop and warn with the parcel count.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except an existing test that this story names.
- Must not change: the four sample files.
- Must not use: the real RO code, names or shapes from `private-data/` in code, tests, samples or documents.
- Not in this story: the confirm button, the stored import and a new RO identifier (story 4.4).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-14 | Parcels in IL-0004 | Căzănești, Ialomița | Unit |
| E04-REQ-15 | Two parcels outside all blocks, in a file without location columns | One question for the county and one for the locality | Unit, E2E |
| E04-REQ-15, one value | Same, but the file gives the county | Only the locality is asked for | Unit |
| E04-REQ-24 | demo-braila-apia.zip, outside all blocks | Brăila and the commune from the file; no question | Unit, E2E |
| E04-REQ-24, unknown code | County code `XX` | Treated as missing | Unit |
| E04-REQ-28 | Crop code 106, season 2026, 12.34 ha | Orzoaică, 2026, 12,34 ha | Unit, E2E |
| E04-REQ-28, limits | Seasons 2000 and next year | Both give a crop; the limits are those of the crop form | Unit |
| E04-REQ-29 | Crop code 999; no crop code | No crop and no warning; the crop name stays in the attributes | Unit |
| E04-REQ-30 | demo-braila-apia.zip for RO900000001, then RO900000005 chosen | A warning; it disappears with the second choice, and the preview stays | Unit, E2E |
| E04-REQ-36 | Code 101 with: no season; 1999; the year after next; no area; 0,001 ha | No crop for each; one warning with 5 parcels; the values stay in the attributes | Unit |
| E04-REQ-37 | Give one locality for two parcels without one | Both have it; a parcel with a locality from the file keeps its own | Unit, E2E |
| E04-REQ-38 | Then change the locality of one parcel | Only that parcel changes; values from the file or a block cannot be changed | Unit, E2E |
| E04-REQ-39 | Two of four numbers exist for this RO identifier; the same numbers exist for another one | A warning with 2; no warning | Unit |
| E04-REQ-39, row numbers | The four parcels of demo-ialomita-stereo70.zip are already stored for this RO identifier; choose the file again | A warning with 4, although its numbers are row numbers | Unit |
| E04-REQ-47 | Known crops with a declared area above the parcel area in two parcels, and equal after rounding to two decimals in a third | The three crops as declared; one warning with 2 parcels | Unit |

Verify: Preview demo-braila-apia.zip for RO900000001. Each parcel has its county and commune, at least one has a crop, and one warning names the other RO code.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.2 and 3.3
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-8, AD-13

## Notes

- Radu also previews the real file by hand: 69 parcels, no question and no warning except for another RO code.
- Decision: 2026-12-13, owner — location comes from the file first, then from the physical block, then from the user.
- Decision: 2026-12-13, owner — a different RO code in the file gives a warning and does not stop the import.
- Decision: 2026-12-16, owner — a known crop code with a missing season or area, or with a season before 2000 or after next year, gives a parcel without a crop and a warning. The crop form could not change such a season.
- Decision: 2026-12-16, owner — one answer fills every missing county or locality; the user can then change it parcel by parcel.
- Decision: 2026-12-16, owner — parcel numbers that the RO identifier already has give a warning and do not stop the import.
- Decision: 2026-12-16, owner — a declared area larger than the parcel is imported as it is, with a warning. The boundary editor warns only during an edit, so without this nobody would see it.
- Compare the declared area with the parcel area after rounding both to two decimals (AD-8).
- A usable area is above zero after rounding to two decimals, as in the crop form. The limits for the season are in the crop form of epic 2, which this feature may not import. Keep them equal with a unit test that reads both.
- Column names, value rules and the crop codes are in AD-13. Match the crop by code: names in real files contain typing errors.
- No crop code, or no RO code in the file, gives no warning.
- `useDemoUsers` and `usePhysicalBlocks` are not limited by scope; every other read goes through `useScopedData`.
