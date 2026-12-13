---
id: 1
type: story
title: "Administrators create and edit clients"
parent: epic-clients-and-import
covers: ["E04-REQ-01", "E04-REQ-02", "E04-REQ-03", "E04-REQ-04"]
invariants: ["INV-1"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature"]
after: ["1.7"]
refined: false
hitl: false
risk: low
---

# Administrators create and edit clients

## Description

The clients screen creates and edits holdings, companies and farmers in the tree.

**Story 4.1. Scenario steps made possible:** A1, A2, A3.

## Requirements

- **E04-REQ-01 — Create clients:** WHEN an administrator saves a new holding, company or farmer, the client tree shall show it.
- **E04-REQ-02 — Edit clients:** WHEN an administrator changes a company's holding, the client tree shall move the company.
- **E04-REQ-03 — Require fields:** IF the name is empty or already used by the same client type, THEN the form shall save nothing.
- **E04-REQ-04 — Refuse other roles:** IF the user lacks `clients.manage`, THEN the store shall refuse the change.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E04-REQ-01 | Create one of each | All three appear; the company is under its holding | E2E |
| E04-REQ-02 | Set an independent company to a holding | The company moves with its parcels | Unit, E2E |
| E04-REQ-03 | Empty name; duplicate name | A message for each | Unit, E2E |
| E04-REQ-04 | Company user | `AccessDeniedError`; no edit controls | Unit, E2E |

Verify: Create a holding with one company and find both in the map explorer tree.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-clients-and-import/epic-clients-and-import.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 3.1 and 7, screen 2
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-2
- scenario — tests/e2e/features/a-register-and-import.feature, steps A1, A2, A3
