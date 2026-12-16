---
id: 2
type: story
title: "Administrators add RO identifiers and set user access"
parent: epic-clients-and-import
covers: ["E04-REQ-04", "E04-REQ-05", "E04-REQ-06", "E04-REQ-07", "E04-REQ-08", "E04-REQ-09", "E04-REQ-43", "E04-REQ-44"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: [1]
refined: true
hitl: false
risk: medium
---

# Administrators add RO identifiers and set user access

## Description

A client gets one or more RO identifiers, and an administrator sets what each user may see and do.

**Story 4.2. Scenario steps made possible:** A4.

## Requirements

- **E04-REQ-04 — Refuse other roles:** IF the user lacks `clients.manage`, THEN the store shall refuse a change of a client or an RO identifier.
- **E04-REQ-05 — Add RO identifier:** WHEN an administrator adds an RO identifier, the client shall list it with its parcel count.
- **E04-REQ-05 — Correct the typing:** WHEN an administrator saves an RO code, the store shall keep it in capital letters without outer spaces.
- **E04-REQ-06 — Keep codes unique:** IF the code exists or does not match `RO` plus nine digits, THEN the form shall save nothing.
- **E04-REQ-06 — Say why:** IF the form refuses a code, THEN it shall show the reason beside the field.
- **E04-REQ-07 — List the users:** WHERE the user has `users.manage`, the clients screen shall list every user with a control to change the access.
- **E04-REQ-07 — Set access:** WHEN an administrator changes a user's clients or permissions, the new access shall apply at the next switch to that user.
- **E04-REQ-07 — Own access:** WHEN an administrator changes their own access, the new access shall apply at once.
- **E04-REQ-07 — Clear a hidden selection:** WHEN a change of the own access hides the filtered client or the selected parcel, the store shall clear that selection.
- **E04-REQ-07 — Explain an empty access:** IF the user has no client, THEN the clients screen shall say that no client is assigned.
- **E04-REQ-08 — Show assigned users:** The clients screen shall show the users assigned to each client.
- **E04-REQ-08 — Leave out general access:** The list of assigned users shall leave out users with access to all clients.
- **E04-REQ-09 — Keep one administrator:** IF a change removes `users.manage` from the last user who has it, THEN the store shall refuse it.
- **E04-REQ-43 — Keep managers unlimited:** IF a user without access to all clients would hold `clients.manage` or `users.manage`, THEN the access form shall save nothing.
- **E04-REQ-43 — Say why:** IF the access form refuses a change, THEN it shall say why.
- **E04-REQ-44 — Refuse access changes:** IF the user lacks `users.manage`, THEN the store shall refuse a change of a user's access.
- **E04-REQ-44 — Offer no controls:** IF the user lacks `users.manage`, THEN the clients screen shall offer no control to change access.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the existing tests in the Notes.
- Must not change: the map's client filter and the selected parcel, while the user may still see them.
- Not in this story: creating or deleting users, and changing a user's role.
- Not in this story: an RO identifier for a holding, or access to a holding as a whole. Both belong to companies and farmers.
- Not in this story: the empty line for the clients in the account menu of a user without clients. Its file is frozen.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-04 | Company user: add an RO identifier to the own company | `AccessDeniedError`; data unchanged; no control on the screen | Unit, E2E |
| E04-REQ-05 | Add RO900000099 to a company, and another code to a farmer | Each is listed with 0 parcels, also in the map's tree | E2E |
| E04-REQ-05, typing | Add " ro900000099 " | Listed and stored as RO900000099 | Unit, E2E |
| E04-REQ-06 | Empty; RO900000001, which another client has; "ro900000001"; the same code twice for one client; "ABC"; `RO` plus eight digits; `RO` plus ten digits | A message at the field for each; data unchanged | Unit, E2E |
| E04-REQ-07 | Give the company user "Terra Dobrogea SRL (demo)" too, switch to that user, then reload | Both companies, each under its holding, with 17 parcels in total | Unit, E2E |
| E04-REQ-07, list | Administrator | The three users, the administrator included, each with a control to change the access | E2E |
| E04-REQ-07, permission | Take `shp.import` from the company user, then switch | No import in the navigation; `/import` opens the dashboard | E2E |
| E04-REQ-07, own access | The administrator takes `insurance.edit` from the own account | The insurance tab offers no control to add, edit or delete a policy, without a switch | E2E |
| E04-REQ-07, hidden selection | Give the company user all clients and `users.manage`. Filter the map by "Terra Dobrogea SRL (demo)" and select one of its parcels. Then limit the administrator to "Agro Farm SRL (demo)", without both manage permissions | No filter and no selected parcel; the map shows the 10 parcels of Agro Farm; the list of users is gone | Unit, E2E |
| E04-REQ-07, selection kept | The same, but filter by Agro Farm and select one of its parcels | The filter and the parcel stay | Unit |
| E04-REQ-07, only the parcel hidden | The same, but filter by "Agro Group Câmpia (demo)" and select a parcel of "Green Fields SRL (demo)" | The filter stays, because the holding is still visible; no parcel is selected | Unit |
| E04-REQ-07, another user | Administrator: filter by "Terra Dobrogea SRL (demo)", select one of its parcels, then change the clients of the company user | The filter and the parcel stay | Unit |
| E04-REQ-07, no client | Take the only company from the company user, then switch; open each screen | The clients screen gives the message; the map shows no parcel; no screen fails | Unit, E2E |
| E04-REQ-08 | Administrator and company user: "Agro Farm SRL (demo)" | "Mihai Agro Farm (demo)" only | E2E |
| E04-REQ-09 | Take `users.manage` from the only administrator | Message; data unchanged | Unit, E2E |
| E04-REQ-43 | Give the company user `clients.manage`; limit the administrator to one company | A message for each; data unchanged. With access to all clients, the first is saved | Unit, E2E |
| E04-REQ-44, one permission | Give the company user all clients and `clients.manage` only, then switch | Controls for clients and RO identifiers; no list of users | E2E |
| E04-REQ-44 | Company user: change the own access to all clients | `AccessDeniedError`; data unchanged; no control on the screen | Unit, E2E |

Verify: Give the company user a second company, switch to that user and see both companies.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 2.1, 3.1 and 7, screen 2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2, AD-12, File ownership
- scenario — tests/e2e/features/a-register-and-import.feature, step A4

## Notes

- The RO code format, `RO` plus nine digits, was confirmed with a real file on 2026-12-13.
- Decision: 2026-12-16, owner — managing clients or users needs access to all clients. Otherwise a user could create a client and not see it.
- Decision: 2026-12-16, owner — the access form opens from a list of all users on the clients screen. The tree shows the names of the assigned users only, without a control. The tree alone would not do, because it leaves out users with access to all clients.
- Decision: 2026-12-16, owner — a user may have no client at all. The clients screen then says so.
- Decision: 2026-12-16, owner — an RO code may be typed with outer spaces and small letters. It is stored in capital letters, because the import compares codes exactly. The checks of E04-REQ-06 apply to the corrected code. Story 4.4 uses the same rule.
- Decision: 2026-12-16, owner — every user may get any company and any farmer, whatever the role. Everyone who sees a client also sees the names of its assigned users.
- Existing tests to update in `tests/e2e/clients.spec.ts`: the helper that reads all the text of a row, if the assigned users appear there, and the test that counts the buttons with "Adaugă" and "Modifică" (12 today), if the new controls use these words.
- Story 4.4 writes the scenario steps A2 to A4 in `epic-4.steps.ts`, which story 4.3 creates. This story adds its own browser tests only.
- The current user is read from the stored users at each change, so a change of the own access cannot wait for a switch.
- `RefusedError` has the reasons `duplicate` and `lastAdministrator`, and its file is frozen. It has none for E04-REQ-43 or for the format of an RO code, so the forms check both.
- From the build of story 4.1: the client form finds duplicates only among the clients that the user sees, and the client actions check the permission but not the scope, so E04-REQ-43 must hold.
- Checked 2026-12-16 in the code: no change of access clears the filter or the selected parcel today. Without the new rule, the dashboard would show a filter without a client name. The store action for companies shows how to clear the parcel.
