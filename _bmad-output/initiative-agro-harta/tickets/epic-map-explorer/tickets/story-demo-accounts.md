---
id: 1
type: story
title: "A reviewer switches demo accounts and resets the demo"
parent: epic-map-explorer
covers: ["E01-REQ-01", "E01-REQ-02", "E01-REQ-03", "E01-REQ-04"]
invariants: ["INV-1", "INV-4"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "tests/e2e/features/a-register-and-import.feature", "tests/e2e/features/f-farmer-access.feature"]
after: []
refined: false
hitl: false
risk: medium
---

# A reviewer switches demo accounts and resets the demo

## Description

The Phase 0 role switcher becomes a user menu with the role, the scope and a reset, and hides screens the role cannot use.

**Story 1.1. Scenario steps made possible:** A1, F1, F2.

## Requirements

- **E01-REQ-01 — Switch account:** WHEN the reviewer selects a demo account, the application shall show only the data in that account's scope.
- **E01-REQ-02 — Hide unavailable screens:** The navigation shall show the import screen only to a user with the `shp.import` permission.
- **E01-REQ-03 — Reset demo data:** WHEN the reviewer confirms "reset demo data", the store shall replace every table with a new seed.
- **E01-REQ-04 — Cancel reset:** IF the reviewer cancels the reset, THEN the store shall keep the current data.

## Invariants & Boundaries

- Binding invariants: `INV-1` (scoped access), `INV-4` (demo label)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-01 | Select the farmer account | 4 parcels remain; no other client is visible | E2E |
| E01-REQ-02 | Farmer account | No "Import SHP" item; its address opens the dashboard | E2E |
| E01-REQ-03 | Change data, reset, reload | The original 40 parcels return | Unit, E2E |
| E01-REQ-04 | Open the dialog and cancel | Data is unchanged | E2E |

Verify: Switch to each account in turn and confirm the visible parcel count; reset and confirm the original data returns.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, sections 2, 6.3 and 6.4
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-2, AD-9, AD-10
- scenario — tests/e2e/features/a-register-and-import.feature, steps A1
- scenario — tests/e2e/features/f-farmer-access.feature, steps F1, F2
