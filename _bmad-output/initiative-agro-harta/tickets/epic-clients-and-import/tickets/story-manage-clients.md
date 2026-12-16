---
id: 1
type: story
title: "Administrators create and edit clients"
parent: epic-clients-and-import
covers: ["E04-REQ-01", "E04-REQ-02", "E04-REQ-03", "E04-REQ-04", "E04-REQ-41", "E04-REQ-42", "E04-REQ-48", "E04-REQ-49", "E04-REQ-50"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: ["1.7"]
refined: true
hitl: false
risk: medium
---

# Administrators create and edit clients

## Description

The clients screen shows the holdings, companies and farmers as a tree, and administrators create and edit them there. A farmer gets a CNP, as a company has a CUI.

**Story 4.1. Scenario steps made possible:** A1, A2, A3.

## Requirements

- **E04-REQ-01 — Create clients:** WHEN an administrator saves a new holding, company or farmer, the client tree shall show it.
- **E04-REQ-02 — Edit clients:** WHEN an administrator changes a company's holding, the client tree shall move the company.
- **E04-REQ-02 — Edit the other fields:** WHEN an administrator saves a changed client, every screen shall show the new values.
- **E04-REQ-02 — Clear a hidden selection:** WHEN a company leaves the holding that filters the map, the store shall clear the selection of its parcel.
- **E04-REQ-03 — Require fields:** IF the name is empty, or a holding's or company's name is already used by the same client type, THEN the form shall save nothing.
- **E04-REQ-03 — Say why:** IF the form refuses a value, THEN it shall show the reason beside that field.
- **E04-REQ-04 — Refuse other roles:** IF the user lacks `clients.manage`, THEN the store shall refuse a change of a client or an RO identifier.
- **E04-REQ-04 — Offer no controls:** IF the user lacks `clients.manage`, THEN the clients screen shall offer no control to add or edit.
- **E04-REQ-41 — Require CUI and county:** IF a company's CUI is empty or already used, or a company or farmer has no county, THEN the form shall save nothing.
- **E04-REQ-42 — Show the hierarchy:** The clients screen shall show the user's holdings, companies, farmers and RO identifiers as an expandable tree with parcel counts.
- **E04-REQ-48 — Require a CNP:** IF a farmer's CNP is empty or already used, THEN the form shall save nothing.
- **E04-REQ-48 — Warn about personal data:** The farmer form shall ask the user not to enter the CNP of a real person.
- **E04-REQ-49 — Show client data:** The clients screen shall show the CUI and county of each company, and the CNP and county of each farmer.
- **E04-REQ-50 — Tell farmers apart:** The client list of the import screen shall show the CNP beside the name of each farmer.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the three frozen files in the Notes.
- Must not change: every other value of the demo data.
- Must not change: the county of a parcel when the county of its client changes.
- Must not change: the place of an edited client in the tree, unless the company changes its holding.
- Must not change: the map's client filter. The clients screen neither sets nor clears it.
- Not in this story: adding RO identifiers, assigned users and access (story 4.2).
- Not in this story: checking the format of a CUI or a CNP, and turning a company into a farmer or the reverse.
- Not in this story: the message for a full browser storage (AD-10).

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-01 | Create one of each, then reload | All three are on the clients screen and in the map's tree, with 0 parcels; the company is under its holding | Unit, E2E |
| E04-REQ-01, collapsed holding | Collapse a holding on the clients screen; add a company to it | The holding opens and shows the company | E2E |
| E04-REQ-02 | Set the independent company "Teleorman Cereale SRL (demo)" to a holding; then set it back to none | The company moves with its 6 parcels, and back | Unit, E2E |
| E04-REQ-02, fields | Rename the farmer "Maria Ionescu (demo)" | The new name, in the same place, in both trees; also in the parcel table and in the client list of the import screen | E2E |
| E04-REQ-02, selection | Filter the map by "Agro Group Câmpia (demo)"; select parcel 001; move "Agro Farm SRL (demo)" to the other holding; open the map | The filter stays, with 6 parcels; the right panel shows no parcel | Unit, E2E |
| E04-REQ-02, selection kept | The same, but change only the county of the company; or filter by the company itself and move it | Parcel 001 stays selected | Unit |
| E04-REQ-03 | Empty name, for each client type; spaces only; the name of another holding and of another company, in capital letters and with outer spaces | A message at the name for each; data unchanged | Unit, E2E |
| E04-REQ-03, allowed | Save a client with its own name; a farmer with the name of another farmer and another CNP; a company with the name of a holding | All are saved | Unit |
| E04-REQ-04 | Company user: save a holding, a company and a farmer | `AccessDeniedError` each time; data unchanged | Unit |
| E04-REQ-04, controls | Company user; farmer | "Agro Farm SRL (demo)" under its holding, with 10 parcels; "Ion Popescu (demo)" with 4 parcels. No other client and no control to add or edit | E2E |
| E04-REQ-41 | Empty CUI; the CUI `DEMO-0001` for a new company; no county, for a company and for a farmer | A message at the field for each; data unchanged | Unit, E2E |
| E04-REQ-41, RO | A company has the CUI `12345678`. Give a new company `RO12345678`; `ro 12345678`; `RO12345679` | Refused; refused; saved as typed | Unit |
| E04-REQ-41, demo data | Change only the county of "Agro Farm SRL (demo)" | Saved; the CUI `DEMO-0001` is accepted | Unit |
| E04-REQ-42 | Administrator; collapse and expand a holding | 2 holdings, 4 companies, 3 farmers and 8 RO identifiers; 40 parcels in total | E2E |
| E04-REQ-48 | Empty CNP; spaces only; the CNP `demo-1001` for a new farmer | A message at the CNP for each; data unchanged | Unit, E2E |
| E04-REQ-48, demo data | Change only the county of "Ion Popescu (demo)" | Saved; the CNP `DEMO-1001` is accepted | Unit |
| E04-REQ-48, personal data | Open the form for a new farmer, then for an existing one | Both show the request | E2E |
| E04-REQ-49 | Administrator; company user | CUI or CNP and county at each of the 7 companies and farmers; CUI and county at the own company | E2E |
| E04-REQ-50 | Create a second "Maria Ionescu (demo)" with the CNP `DEMO-1099`; open the import screen | Two entries with different CNPs; companies show their name only | E2E |
| Boundary, demo data | `generateSeed` for 2026-06-01, before and after the change | Identical, except for the three CNPs | Temporary comparison |
| Boundary, old browser data | Stored data of version 3 | Replaced by a new seed | Unit |

Verify: Create a holding with one company and find both in the map explorer tree.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.1 and 7, screen 2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2, AD-9, AD-10, AD-12, File ownership
- scenario — tests/e2e/features/a-register-and-import.feature, steps A1, A2, A3

## Notes

- Decision: 2026-12-16, owner — the CUI is required and unique. Its format is not checked, because the demo companies have codes such as `DEMO-0001`.
- Decision: 2026-12-16, owner — names, CUIs and CNPs are compared without outer spaces and without a difference between capital and small letters. For a CUI, "RO" in front makes no difference either. The value is stored as typed, without outer spaces.
- Decision: 2026-12-16, owner — a farmer has a CNP, required and unique, because two people can have the same name. Its format is not checked. Names of farmers may repeat; names of holdings and companies may not.
- Decision: 2026-12-16, owner — every user sees the CUI, the CNP and the county of the clients in their scope.
- Decision: 2026-12-16, owner — the new field lands here and not in a story of its own, because epics 2 and 3 are done. It changes three frozen files: `src/domain/types.ts`, `src/data/generateSeed.ts` and the store version in `src/store/createAppStore.ts` (AD-10). Record the change and its date in the File ownership section of the architecture document. The files stay frozen afterwards.
- Decision: 2026-12-16, owner — a company that leaves the filtered holding loses the selection of its parcel. Choosing a filter on the map already works this way.
- Decision: 2026-12-16, owner — the risk is medium, because the story changes stored data that every screen reads.
- The demo farmers get the CNPs `DEMO-1001`, `DEMO-1002` and `DEMO-1003`. Tests and documents use only such codes, never 13 digits. The values must not use the random generator, or all demo data after them changes.
- A CNP is personal data and the browser stores it as plain text. This is accepted for the demo only.
- The filter and the selected parcel survive a change of screen, and a changed client does not clear them today. The store action for companies therefore clears the selection itself.
- Story 4.4 writes the scenario steps A2 to A4 in `epic-4.steps.ts`, which story 4.3 creates. This story adds its own browser tests only. Step A3 names no CUI and no county, so the step must supply both.
- A refused duplicate uses the reason `duplicate` of `RefusedError`, which story 1.7 prepared. It does not say which field is wrong, so the form must find that out itself.
- An open form must not survive an account switch or a data reset, as on the import screen (E04-REQ-40). In a modal dialog this cannot happen, because the account menu is out of reach.
- Checked 2026-12-16: no existing test expects the placeholder of the clients screen or the text of a farmer in the import list.
- The tree of the map filters the map with a click, so the clients screen must not set `clientFilter`.
- The manual check of story 1.8 becomes possible here: a new client without parcels shows the message of the parcel table.
