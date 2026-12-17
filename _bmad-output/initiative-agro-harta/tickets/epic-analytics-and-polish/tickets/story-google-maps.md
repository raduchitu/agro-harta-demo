---
id: 4
type: story
title: "The map runs on Google Maps when a key exists"
parent: epic-analytics-and-polish
covers: ["E05-REQ-10", "E05-REQ-11", "E05-REQ-12", "E05-REQ-13", "E05-REQ-15"]
invariants: ["INV-3"]
context: ["_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md", "src/map/adapter.ts", "src/map/createMapAdapter.ts", "src/map/google/createGoogleAdapter.ts"]
after: [6]
refined: false
hitl: true
risk: high
---

# The map runs on Google Maps when a key exists

## Description

The Google adapter implements the same contract, and the labelled demo map stays for use without a key and for the browser tests. A person restricts the API key and checks scenarios B, D and E on Google Maps.

**Story 5.4.** Scenario steps made possible: none; the suite keeps running on the demo map.

## Requirements

- **E05-REQ-10 — Use Google with a key:** WHERE a Google Maps key is configured, the application shall use Google Maps and hide the demo map label.
- **E05-REQ-11 — Keep the fallback:** IF the key is missing or Google Maps fails to load, THEN the application shall use the labelled demo map.
- **E05-REQ-12 — Match behaviour:** The Google adapter shall support scenarios B, D and E without a change in any feature.
- **E05-REQ-13 — Pass all scenarios:** The scenario suite shall pass without a `@pending` tag.
- **E05-REQ-15 — Work without tiles:** WHILE the tile servers are unreachable, the application shall still draw parcels and blocks.

## Invariants & Boundaries

- Binding invariants: `INV-3` (adapter only)
- Must not change: files outside this epic's row in the file ownership table of the architecture document, except the frozen files that this ticket names.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| E05-REQ-10 | The key in `.env.local` | Google base map, satellite, street and off; no demo label | By eye |
| E05-REQ-11 | No key; a wrong key | Demo map and label | E2E, by eye |
| E05-REQ-12 | With the key | Scenarios B, D and E, and the coverage map of 5.6, work | By hand |
| E05-REQ-13 | `npm run test:e2e` with the key in `.env.local` | Runs on the demo map; no failed or skipped scenario | E2E |
| E05-REQ-15 | Block the tile addresses | Polygons on an empty background | E2E, existing test |

Verify: Run scenarios B, D and E by hand with the key, and the whole suite without it.

## References

- parent — _bmad-output/initiative-agro-harta/tickets/epic-analytics-and-polish/epic-analytics-and-polish.md, sections Requirements and Notes
- spec — docs/spec/agro-harta-spec.md, section 6.1
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md, AD-3, AD-4, AD-5, AD-11

## Notes

- Decision: 2026-12-17, owner — build it. The key in `google_apy_key_demo` loaded Google Maps without an error on 2026-12-17; see the epic Notes. A person restricts it to the local addresses before the demo is shared.
- The base map has three choices: satellite, street and off (story 1.3, spec 4.1). The Google adapter must support all three. With "off", the visible layers appear on a plain background.
- `npm run test:e2e` builds with `vite build`, which reads `.env.local`. With the key there, the suite would run on Google Maps, whose canvas the helpers in `tests/e2e/support/map.ts` cannot read. The test build must stay without the key, which changes the frozen `playwright.config.ts` or `vite.config.ts` as coordinated work.
- The adapter follows AD-5 for edit sessions: no clicks during an edit, `destroy` ends an open session. It needs `@googlemaps/js-api-loader` and `terra-draw-google-maps-adapter` in the frozen `package.json`, as coordinated work.
- Update AD-4 in the architecture document, whose title still says that the Google adapter is a stub.
- Risk high: a second map SDK under the edit session of epic 3, checked by hand only.
