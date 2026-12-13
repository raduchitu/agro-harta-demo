---
id: 7
type: story
title: "Shared components and contracts are ready for parallel work"
parent: epic-map-explorer
covers: ["E01-REQ-25", "E01-REQ-26", "E01-REQ-27", "E01-REQ-28"]
invariants: ["INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: [5, 6]
refined: false
hitl: false
risk: high
---

# Shared components and contracts are ready for parallel work

## Description

The shared form components exist, and a trial of each stub by its future owner shows that epics 2, 3 and 4 need no change to a frozen file.

**Story 1.7. Scenario steps made possible:** none; this story enables others.

## Requirements

- **E01-REQ-25 — Provide components:** The component library shall provide button, text field, select, date field, tabs, dialog, confirmation and message components.
- **E01-REQ-26 — Share scenario steps:** The common step definitions shall cover sign-in, parcel selection and page reload.
- **E01-REQ-27 — Prove the edit session:** A throwaway trial shall drag a vertex with Terra Draw through `startEdit` on the fallback map.
- **E01-REQ-28 — Freeze contracts:** The architecture document shall record the date on which the shared files were frozen.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E01-REQ-25 | Open each component by keyboard | Each one works without a mouse | E2E, by eye |
| E01-REQ-26 | Run scenarios D and F | They use the shared steps | E2E |
| E01-REQ-27 | Trial branch | The draft changes; the contract needs no change, or changes now | By eye |
| E01-REQ-28 | Read the file ownership section | A dated note is present | Review |

Verify: Read the stubs of epics 2, 3 and 4 and confirm that each can be filled without editing a frozen file.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-map-explorer/epic-map-explorer.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 9
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-1, AD-3, AD-11, AD-12

## Notes

- Extra check for the high risk: an error here costs three agents rework, so the owner reviews the contracts before the parallel phases start.
