---
id: 5
type: story
title: "Users review past imports"
parent: epic-clients-and-import
covers: ["E04-REQ-22", "E04-REQ-23"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: [4]
refined: false
hitl: false
risk: low
---

# Users review past imports

## Description

The import screen lists earlier imports with the file, client, user, date, parcel count and warnings.

**Story 4.5. Scenario steps made possible:** A8.

## Requirements

- **E04-REQ-22 — List imports:** The import history shall list the imports in the user's scope, newest first.
- **E04-REQ-23 — Show details:** Each history row shall show the file, RO identifier, user, date, parcel count and warnings.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-22 | Administrator; company user | 8 seeded imports; 2 imports | E2E |
| E04-REQ-23 | An import without `.prj` | The Stereo 70 warning is shown | E2E |

Verify: Import a file and find it at the top of the history.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 7, screen 4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2
- scenario — tests/e2e/features/a-register-and-import.feature, steps A8
