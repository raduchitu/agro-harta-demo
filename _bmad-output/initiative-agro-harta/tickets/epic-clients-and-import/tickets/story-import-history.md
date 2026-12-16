---
id: 5
type: story
title: "Users review past imports"
parent: epic-clients-and-import
covers: ["E04-REQ-22", "E04-REQ-23"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [7]
refined: true
hitl: false
risk: low
---

# Users review past imports

## Description

The import screen lists earlier imports with the file, client, user, date, parcel count and warnings.

**Story 4.5. Scenario steps made possible:** None. Steps A5 to A8 must keep working unchanged.

## Requirements

- **E04-REQ-22 — List imports:** The import history shall list the imports in the user's scope, newest first.
- **E04-REQ-22 — Add a new import at once:** WHEN an import is stored, the import history shall show it as the first row.
- **E04-REQ-22 — Say when there is none:** IF the user's scope has no import, THEN the import history shall say so.
- **E04-REQ-23 — Show details:** Each history row shall show the file, client, RO identifier, user, date, parcel count and warnings.
- **E04-REQ-23 — Show every warning:** Each history row shall show the full text of each warning that was stored with the import.
- **E04-REQ-23 — Mark no warnings:** IF an import has no warnings, THEN its row shall show the dash for a missing value.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the existing test below and the README.
- Must not change: the import record, the store, the demo data and `STORE_VERSION`. The record already has everything that the history needs.
- Not in this story: deleting, repeating or opening an import; search, filters and sorting in the history; the recent imports on the dashboard (story 5.1).
- Not in this story: a history for farmers. They have no import screen, because they lack `shp.import`.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-22 | Administrator | 8 rows, from `parcele_RO900000008_demo.zip` to `parcele_RO900000001_demo.zip` | E2E |
| E04-REQ-22, scope | Switch to the company user with the import screen open | 2 rows: `parcele_RO900000001_2_demo.zip`, then `parcele_RO900000001_demo.zip`; no other client on the screen | E2E |
| E04-REQ-22, new import | Import demo-ialomita-stereo70.zip for "Agro Farm SRL (demo)" | At once 9 rows; the first has 4 parcels and the current user | E2E |
| E04-REQ-22, second import | Import the same file again | 10 rows; the second import is first, with its warning about known numbers; each of the two has 4 parcels | E2E |
| E04-REQ-22, refused import | Confirm an import with a full storage | The same rows as before | E2E |
| E04-REQ-22, reset | Import a file, then reset the demo data | The 8 demo imports | E2E |
| E04-REQ-22, none | Administrator: a new company, and access to it only for the company user. Switch to that user | The message, and no row | E2E |
| E04-REQ-23 | The row of `parcele_RO900000001_2_demo.zip` | "Agro Farm SRL (demo)", RO900000001, "Mihai Agro Farm (demo)", the date of the record, 4 parcels, the dash | E2E |
| E04-REQ-23, farmer | The row of `parcele_RO900000006_demo.zip` | "Ion Popescu (demo)" and RO900000006, without the CNP | E2E |
| E04-REQ-23, parcel counts | The 8 demo imports, newest first | 2, 5, 4, 6, 7, 6, 4, 6 | E2E |
| E04-REQ-23, other user | Company user: the row of `parcele_RO900000001_demo.zip` | "Ana Broker (demo)", who imported it | E2E |
| E04-REQ-23, warnings | Import demo-teleorman-fara-prj.zip twice for one client | The second row has both warnings in full: the assumed Stereo 70 and the known numbers; also after a reload | E2E |
| E04-REQ-23, two earlier codes | Stored data with two codes for "Agro Farm SRL (demo)" | Each import shows its own code: RO900000002 and RO900000001 | E2E |

Verify: Import a file and find it at the top of the history.

**Gate:** `npm run check` and the complete `npm run test:e2e` pass, with all scenarios A to F and no skipped test.

## Changed test expectations

Measured on 2026-12-16 with a trial history in a copy outside the repository: all 802 unit tests passed, and one of the 356 browser tests failed. No other expected result may change. If the build finds one more, it goes in the plan with its reason and needs Radu's approval.

| File | Test | Change | Reason |
| --- | --- | --- | --- |
| `shp-import` | "a data reset discards the open preview" | It counts "Teleorman Cereale SRL (demo)" on the whole screen. After a reset, the history names this client too, so the count must look at the form only, or be 2 | E04-REQ-23 |

The same test after an account switch still expects no such name, so it must not change.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 7, screen 4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2, AD-14, File ownership

## Notes

- Decision: 2026-12-16, owner — this story waits for story 4.7, which changes the same screen and the demo data. The demo data keeps its 8 imports: RO900000001 then has two, and the company user sees both.
- Decision: 2026-12-16, owner — the history shows a farmer by name only, without the CNP. Two farmers can have the same name; the RO identifier in the row tells them apart.
- Decision: 2026-12-16, owner — the history is always visible, below the form, the preview and the result of an import.
- Decision: 2026-12-16, owner — all imports are listed, without pages or a limit.
- Decision: 2026-12-16, owner — the date has the time too, as `15.03.2026, 14:05`, because one client can get several imports on one day.
- Decision: 2026-12-16, owner — the texts are "Istoricul importurilor"; the columns "Fișier", "Client", "Cod APIA (RO)", "Utilizator", "Data", "Parcele" and "Avertismente"; and, without imports, "Nu există niciun import pentru clienții tăi."
- The import record has no parcel count. Count its parcels by `importId`, so that the figure cannot differ from the data.
- The record has no client name either. The row shows the current name of the client that holds the RO identifier, so a renamed client has its new name in older rows too.
- `useDemoUsers` gives the name of the user, also for a company user whose file an administrator imported.
- `formatDateTime` in `lib/format.ts` already gives the date and time in the user's time zone. The demo imports are dated from the day of the first visit, so a test must take the date from the stored record.
- Warnings are stored as texts, so the history shows them as they were at the import. Imports from before story 4.7 can still have the old name of the code in a warning.
- A warning can name the RO code of the file, also when it belongs to another client. The company user already sees that code in the attributes of the imported parcels.
- Existing tests read every element with the role `status` on the import screen, and every `dd` outside the preview as the chosen code. The warnings and the message of the history must therefore not use `Message`, and the rows no description list.
- The history needs no form state, so it can stand outside `ImportForm`, which gets a new key at each account switch and reset.
- The README describes the import screen: add the history in this story. Remove `TODO(4.5)` from `ImportPage.tsx`.
