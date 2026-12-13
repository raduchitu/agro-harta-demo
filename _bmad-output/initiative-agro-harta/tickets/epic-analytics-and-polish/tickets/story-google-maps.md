---
id: 4
type: story
title: "The map runs on Google Maps when a key exists"
parent: epic-analytics-and-polish
covers: ["E05-REQ-10", "E05-REQ-11", "E05-REQ-12"]
invariants: ["INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md"]
after: ["epic-boundary-editing", "epic-parcel-records"]
refined: false
hitl: true
risk: medium
---

# The map runs on Google Maps when a key exists

## Description

The Google adapter implements the same contract, and the fallback stays for use without a key. A person creates and restricts the API key.

**Story 5.4. Scenario steps made possible:** none; this story enables others.

## Requirements

- **E05-REQ-10 — Use Google with a key:** WHERE a Google Maps key is configured, the application shall use Google Maps and hide the demo map label.
- **E05-REQ-11 — Keep the fallback:** IF the key is missing or Google Maps fails to load, THEN the application shall use the labelled demo map.
- **E05-REQ-12 — Match behaviour:** The Google adapter shall pass scenarios B, D and E without a change in any feature.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-10 | Set the key in `.env.local` | Google base map; no label | By eye |
| E05-REQ-11 | Remove the key; use a wrong key | Demo map and label | E2E, by eye |
| E05-REQ-12 | Run with a key | All three pass | E2E |

Verify: Run scenarios B, D and E once with a key and once without.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, section Requirements
- spec — docs/spec/agro-harta-spec.md, section 6.1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-4, AD-5

## Notes

- Unknown: Is there a Google Maps JavaScript API key for the demo?
- The base map has three choices: satellite, street and off (story 1.3, spec 4.1). The Google adapter must support all three. With "off", the visible layers appear on a plain background.
