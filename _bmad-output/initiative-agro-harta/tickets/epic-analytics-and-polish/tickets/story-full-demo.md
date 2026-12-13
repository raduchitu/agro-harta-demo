---
id: 5
type: story
title: "A reviewer clicks through the whole demo"
parent: epic-analytics-and-polish
covers: ["E05-REQ-13", "E05-REQ-14", "E05-REQ-15"]
invariants: ["INV-1", "INV-2", "INV-3", "INV-4"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature", "tests/e2e/features/b-edit-boundaries.feature", "tests/e2e/features/c-agricultural-data.feature", "tests/e2e/features/d-physical-blocks.feature", "tests/e2e/features/e-insurance-coverage.feature", "tests/e2e/features/f-farmer-access.feature"]
after: [1, 2, 3]
refined: false
hitl: false
risk: medium
---

# A reviewer clicks through the whole demo

## Description

A complete click-through in each role, with the visual polish that it shows to be needed.

**Story 5.5. Scenario steps made possible:** A1, A8, B6, C6, D5, E6, F5.

## Requirements

- **E05-REQ-13 — Pass all scenarios:** The scenario suite shall pass without a `@pending` tag.
- **E05-REQ-14 — Leave no dead ends:** Every visible button and link shall lead to a working result in each role.
- **E05-REQ-15 — Work without tiles:** WHILE the tile servers are unreachable, the application shall still draw parcels and blocks.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-2` (both geometries kept), `INV-3` (adapter only), `INV-4` (demo label)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-13 | `npm run test:e2e` | No failed or skipped scenario | E2E |
| E05-REQ-14 | Click every control in three roles | No dead control, no placeholder text | By eye |
| E05-REQ-15 | Block the tile addresses | Polygons on an empty background | E2E |

Verify: A person who did not build the application runs scenarios A to F from the README.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 9 and 13
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, all
- scenario — tests/e2e/features/a-register-and-import.feature, steps A1, A8
- scenario — tests/e2e/features/b-edit-boundaries.feature, steps B6
- scenario — tests/e2e/features/c-agricultural-data.feature, steps C6
- scenario — tests/e2e/features/d-physical-blocks.feature, steps D5
- scenario — tests/e2e/features/e-insurance-coverage.feature, steps E6
- scenario — tests/e2e/features/f-farmer-access.feature, steps F5
