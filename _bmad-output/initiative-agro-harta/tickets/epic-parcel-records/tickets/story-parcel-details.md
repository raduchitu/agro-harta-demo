---
id: 1
type: story
title: "Users read all details of a parcel in tabs"
parent: epic-parcel-records
covers: ["E02-REQ-01", "E02-REQ-02", "E02-REQ-03", "E02-REQ-30"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/c-agricultural-data.feature"]
after: ["1.7"]
refined: true
hitl: false
risk: low
---

# Users read all details of a parcel in tabs

## Description

The panel and the details screen show six tabs for the selected parcel, starting with general information and the imported attributes.

**Story 2.1. Scenario steps made possible:** C1.

## Requirements

- **E02-REQ-01 — Show tabs:** WHEN a parcel is selected, the parcel panel shall show the six tabs named in spec section 3.5.
- **E02-REQ-01 — Keep the summary:** The general tab shall show the number, owner, RO identifier, area, crop and coverage status of the parcel.
- **E02-REQ-02 — Show imported attributes:** The general tab shall show every original attribute with its imported name and value.
- **E02-REQ-02 — Format numbers:** The general tab shall show a numeric attribute with a decimal comma and without a thousands point.
- **E02-REQ-02 — Format yes or no:** The general tab shall show a true attribute as "Da" and a false attribute as "Nu".
- **E02-REQ-02 — Mark empty attributes:** IF an imported attribute is `null` or empty text, THEN the general tab shall show a dash.
- **E02-REQ-03 — Use both places:** The details screen shall show the same content as the map side panel.
- **E02-REQ-30 — Start at the general tab:** WHEN the user selects another parcel, the parcel panel shall open the general tab.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.
- Must not change: the text for "no parcel selected", and the block details in the right panel.
- Not in this story: the content of the other five tabs. Each stays empty until its own story: 2.2, 2.3, 2.4, 2.6 and 3.3.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E02-REQ-01 | Administrator; select parcel 001 | Tabs "General", "Culturi", "Tratamente", "Observații", "Modificări contur", "Asigurare"; "General" is open | E2E |
| E02-REQ-01, summary | Parcel 001 | "001", "Maria Ionescu (demo)", "RO900000007", "30,90 ha", "Porumb", "Asigurată" | E2E |
| E02-REQ-02 | Parcel 001 | NR_PARC "001", COD_RO "RO900000007", BLOC_FIZ "IF-0001", JUDET "Ilfov", LOCALIT "Moara Vlăsiei", SUPRAF_HA "30,9" | E2E |
| E02-REQ-02, formats | Attributes with the numbers `2026` and `12345.678`, and with `true` and `false` | "2026", "12345,678", "Da", "Nu" | E2E, with changed stored data |
| E02-REQ-02, empty | A parcel with an attribute that is `null` and one that is empty text | Each name with a dash | E2E, with changed stored data |
| E02-REQ-03 | Select parcel 001; open "Detalii parcelă" | The same tabs and the same values | E2E |
| E02-REQ-30 | Open "Culturi" on parcel 001; select parcel 003 | "General" is open and shows 003 | E2E |
| E02-REQ-30, same parcel | Open "Culturi" on parcel 001; click row 001 again | "Culturi" stays open | E2E |
| INV-1 | Administrator; select parcel 001; open "Detalii parcelă"; switch to the farmer | "Nicio parcelă selectată"; no data of parcel 001 | E2E |
| Narrow panel | All six tabs in the right panel at 1440 x 900 | Each name is readable and can be opened | By eye |

Verify: Select a parcel on the map, open the details screen and compare the two.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-parcel-records/epic-parcel-records.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.5 and 7, screen 5
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-8, AD-11
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C1

## Notes

- Decision: 2026-12-15, owner — scenario C uses parcel "016" in the three places that name "001". Parcel 001 belongs to "Maria Ionescu (demo)", so INV-1 hides it from the company user. Parcel 016 belongs to "Agro Farm SRL (demo)" and grows wheat, so the change to "Rapiță" is visible. This story edits the scenario file; `@pending` stays until story 2.4.
- The summary of story 1.5 moves into the general tab. The browser tests find it by its heading "Parcelă", and expect exactly its six values there. Keep that heading, and give the imported attributes a heading of their own.
- Decision: 2026-12-15, owner — imported values appear in the Romanian style: a decimal comma, and "Da" or "Nu". Numbers have no thousands point, so a year stays "2026". Text stays as imported.
- The `Tabs` component keeps every panel mounted. Give the tabs a `key` per parcel, or a form of the old parcel stays open.
