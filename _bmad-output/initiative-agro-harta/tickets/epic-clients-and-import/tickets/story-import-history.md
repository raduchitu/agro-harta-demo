---
id: 5
type: story
title: "Users review past imports"
parent: epic-clients-and-import
covers: ["E04-REQ-22", "E04-REQ-23"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [7]
refined: false
hitl: false
risk: low
---

# Users review past imports

## Description

The import screen lists earlier imports with the file, client, user, date, parcel count and warnings.

**Story 4.5. Scenario steps made possible:** None.

## Requirements

- **E04-REQ-22 — List imports:** The import history shall list the imports in the user's scope, newest first.
- **E04-REQ-22 — Say when there is none:** IF the user's scope has no import, THEN the import history shall say so.
- **E04-REQ-23 — Show details:** Each history row shall show the file, client, RO identifier, user, date, parcel count and warnings.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except an existing test that this story names.
- Not in this story: deleting or repeating an import; the recent imports on the dashboard (story 5.1).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-22 | Administrator; company user | 8 seeded imports; 2 imports. The newest is first | E2E |
| E04-REQ-22, new import | Import demo-ialomita-stereo70.zip | It is the first row, with 4 parcels and the current user | E2E |
| E04-REQ-22, none | A company user whose only company has no import, set in the stored data by the test | A message | E2E |
| E04-REQ-23 | A seeded import | All seven values; the dash for no warnings | E2E |
| E04-REQ-23, warnings | Import demo-teleorman-fara-prj.zip | The Stereo 70 warning is shown, also after a reload | E2E |

Verify: Import a file and find it at the top of the history.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 7, screen 4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2

## Notes

- Decision: 2026-12-16, owner — this story waits for story 4.7, which changes the same screen and the demo data. The demo data keeps its 8 imports: RO900000001 then has two, and the company user sees both.
- The history names the RO identifier "Cod APIA (RO)" (E04-REQ-54).
- The import record has no parcel count. Count its parcels, so that the figure cannot differ from the data.
- `useDemoUsers` gives the name of the user, also for a company user whose file an administrator imported.
