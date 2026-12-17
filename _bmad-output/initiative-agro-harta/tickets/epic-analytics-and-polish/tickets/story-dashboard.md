---
id: 1
type: story
title: "Users see totals, charts and recent imports"
parent: epic-analytics-and-polish
covers: ["E05-REQ-01", "E05-REQ-02", "E05-REQ-03", "E05-REQ-14", "E05-REQ-17"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/features/dashboard/DashboardPage.tsx", "src/features/shp-import/ImportHistory.tsx"]
after: ["epic-parcel-records", "epic-boundary-editing", "epic-clients-and-import"]
refined: true
hitl: false
risk: low
---

# Users see totals, charts and recent imports

## Description

The dashboard adds client and parcel totals, a chart of area by crop and by coverage status, the recent imports and links to the map and clients, following the client choice. It replaces the placeholder of the dashboard.

**Story 5.1.** Scenario steps made possible: none; E6 passes already.

## Requirements

- **E05-REQ-01 — Show totals:** The dashboard shall show the number of holdings, companies, farmers and parcels, and their hectares, in the user's scope.
- **E05-REQ-01 — Hide for farmers:** WHILE the current user is a farmer, the dashboard shall hide the holding and company totals.
- **E05-REQ-01 — Count below the choice:** WHILE a client is chosen in the client tree, the dashboard shall count the chosen client and the clients under it.
- **E05-REQ-01 — Narrow the parcels:** WHILE a client is chosen in the client tree, the dashboard shall calculate parcels, hectares and both charts from the parcels under it.
- **E05-REQ-02 — Chart by crop:** The dashboard shall chart the parcel hectares per current crop, with one group for parcels without a crop.
- **E05-REQ-02 — Chart by status:** The dashboard shall chart the parcel hectares per coverage status: insured, attention and uninsured.
- **E05-REQ-02 — Use the map colours:** The dashboard shall draw each crop and each coverage status in its map colour.
- **E05-REQ-02 — Read the values:** The dashboard shall show the hectares of each chart group as text.
- **E05-REQ-02 — No parcels:** IF no parcel is under the client choice, THEN the dashboard shall show a "no parcels" message in place of the charts.
- **E05-REQ-03 — Link to the map:** The dashboard shall link to the map screen.
- **E05-REQ-03 — Link to the clients:** The dashboard shall link to the clients screen.
- **E05-REQ-17 — List recent imports:** WHERE the user has `shp.import`, the dashboard shall list the five newest imports in the user's scope, newest first.
- **E05-REQ-17 — Narrow the imports:** WHILE a client is chosen in the client tree, the dashboard shall list only the imports of the APIA codes under it.
- **E05-REQ-17 — Describe an import:** The dashboard shall show the file name, client and date of each listed import.
- **E05-REQ-17 — Open the history:** WHEN the user clicks a listed import, the application shall open the import screen, which holds the import history.
- **E05-REQ-17 — No imports:** IF no import is under the client choice, THEN the dashboard shall show a "no imports" message.
- **E05-REQ-17 — Hide without permission:** IF the user lacks `shp.import`, THEN the dashboard shall show no import list.
- **E05-REQ-14 — Remove the placeholder:** The dashboard shall show no "planned for phase 5" placeholder in any role.
- **E05-REQ-14 — Working links:** WHEN the user follows a dashboard link, the application shall open the linked screen in each role.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: the insured and uninsured area figures and scenario E6 (story 1.6), the chosen-client line with its "Șterge filtrul" button, and the import history (story 4.5).
- Must not change: files outside `features/dashboard/` and its tests. No frozen file is expected to change; if the build needs one, it stops and asks Radu.

## Verification

On fresh demo data. Hectares are shown in the ro-RO format with two decimals.

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-01 | Administrator, no choice | 2 holdings, 4 companies, 3 farmers, 40 parcels, 1294.71 ha | Unit, E2E |
| E05-REQ-01 | Administrator chooses Agro Group Câmpia (demo) | 1 holding, 2 companies, 0 farmers, 16 parcels | Unit, E2E |
| E05-REQ-01 | Administrator chooses Agro Farm SRL (demo) | 0 holdings, 1 company, 0 farmers, 10 parcels | Unit |
| E05-REQ-01 | Administrator creates a client and chooses it | That client counts 1, with 0 parcels and the "no parcels" message | E2E |
| E05-REQ-01, INV-1 | Company user, no choice | 1 holding, 1 company, 0 farmers, 10 parcels, 278.11 ha | E2E |
| E05-REQ-01 | Farmer | No holding or company total; 1 farmer, 4 parcels, 185.77 ha | E2E |
| E05-REQ-02 | Any role | The crop groups and the status groups each add up to the total hectares | Unit |
| E05-REQ-02 | Change the current crop of a parcel | Its hectares move from the old crop group to the new one | E2E |
| E05-REQ-02 | Insure an uninsured parcel | The insured group grows and the uninsured group shrinks by its area | E2E |
| E05-REQ-03, 14 | Each role clicks each link | The map screen and the clients screen open | E2E |
| E05-REQ-17 | Administrator, no choice | 5 imports, the RO900000008 file first and the RO900000004 file last | E2E |
| E05-REQ-17 | Administrator chooses Agro Farm SRL (demo) | Its 2 imports only | E2E |
| E05-REQ-17 | Click a listed import | The import screen opens with its history | E2E |
| E05-REQ-17, INV-1 | Company user; farmer | Its 2 imports only; no import list | E2E |
| E05-REQ-14 | Each role | No placeholder on the dashboard | E2E |

Verify: As each demo account, compare the dashboard totals with the parcel table and the client tree, then choose a client and compare again.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, section 7, screen 1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-7, AD-8, AD-11, File ownership
- code — src/features/shp-import/ImportHistory.tsx, the lookup of client and user per import that the list needs again

## Notes

- Decision: 2026-12-17, owner — with a client chosen, the client totals count that client and those under it: a holding counts 1 holding and its companies; a company 1 company; a farmer 1 farmer; an APIA code its owner. A client without parcels still counts.
- Decision: 2026-12-17, owner — the dashboard lists the five newest imports, and they follow the client choice.
- Decision: 2026-12-17, owner — the farmer's dashboard hides the holding and company totals, which would always be 0 (narrows E05-REQ-01 for farmers).
- Decision: 2026-12-17, owner — the code of this story stays in `features/dashboard/`; see the epic Notes for what story 5.2 does with it.
- Decision: 2026-12-17, owner — each chart group shows its hectares as text, so a user and a test can read it without hovering.
- Decision: 2026-12-17, owner — a listed import shows its file name, client and date, and a click opens the import screen; the history has no page per import (story 4.5).
- Decision: 2026-12-17, owner — both charts use the colours of the map, from `map/layers/`, which features may import.
- Decision: 2026-12-17, owner — Radu approved the story.
- Story 5.2 makes the dashboard follow the other filters too (E05-REQ-16); this story follows the client choice only.
- `useScopedData().imports` is stored oldest first, so "newest" is the end of the list, as in the import history.
- The placeholder below the two area figures goes away (decision of 2026-12-14, story 1.6).
