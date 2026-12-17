---
type: initiative
title: "Agro harta: a clickable GIS prototype for agricultural land and insurance"
sources: [docs/spec/agro-harta-spec.md]
companions: [_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md]
after: []
risk: medium
---

# Agro harta: a clickable GIS prototype for agricultural land and insurance

## Description

A browser application that behaves like a real agricultural GIS management product, with generated
data and a simulated backend. The [spec](../../docs/spec/agro-harta-spec.md) is the PRD and is not
restated here.

## Outcome

A reviewer completes demo scenarios A to F (spec §10) in the running application without meeting a
dead end.

## Capabilities

The owner decided one epic per delivery phase. Each phase ends in something that can be demoed.

| ID | Capability | Owning epic | Scenarios completed |
| --- | --- | --- | --- |
| CAP-1 | Explore clients, parcels and physical blocks on a map, limited by role | epic-map-explorer | D, F (view) |
| CAP-2 | Record crops, treatments, observations and insurance per parcel | epic-parcel-records | C, E |
| CAP-3 | Edit a parcel boundary and compare it with the imported one | epic-boundary-editing | B, F (edit) |
| CAP-4 | Manage clients and import their parcels from SHP files | epic-clients-and-import | A |
| CAP-5 | Analyse coverage, export data and present the full demo | epic-analytics-and-polish | A to F, end to end |

## Invariants

- **INV-1 — Scoped access:** The store shall limit every parcel read and write by the current user's role and ownership. Exception: every demo account may reset the demo data (AD-2).
- **INV-2 — Both geometries kept:** The store shall keep `geometryOriginal` unchanged after import.
- **INV-3 — Adapter only:** Features shall reach the map through the `MapAdapter` interface only.
- **INV-4 — Demo label:** The application shall label generated data as demonstration data on every screen.
- **INV-5 — Deterministic data:** The mock generator shall return identical data for an identical seed and reference date.
- **INV-6 — Correct position:** The importer shall place Stereo 70 input within 1 metre of the PROJ result for EPSG:3844.

## Done when

- The six scenario files in `tests/e2e/features/` run without a `@pending` tag and pass.
- A farmer account cannot read or change another client's parcel through any screen or store action.
- `npm run check` passes.
- Every navigation item and button leads to a working result.

## Boundaries

- Non-goal: production authentication, databases and backend services (spec §6.4).
- Non-goal: the official nationwide physical-block dataset; representative blocks are generated.
- Non-goal: a mobile layout; the application targets desktop (spec §9).

## References

- prd — docs/spec/agro-harta-spec.md
- architecture — _bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md

## Notes

- Decision: 2026-12-13, owner — one epic per phase, although BMAD advises against phases as epics. Phases 2, 3 and 4 run in parallel.
- Decision: 2026-12-13, owner — no Google Maps key; the labelled fallback map is primary and the Google adapter is a stub.
- Decision: 2026-12-13, owner — Romanian UI with i18n-ready strings; local hosting only.
- Decision: 2026-12-13, owner — Phase 1 adds the insured and uninsured area figures to the dashboard, so scenario E can pass in Phase 2.
- Decision: 2026-12-13, owner — BMAD brief, PRD and UX steps are skipped because the spec covers them.
- Decision: 2026-12-13, owner — the import preview asks the user for county and locality when no physical block contains a parcel.
- Decision: 2026-12-13, owner — the demo is not public; it stays in the local repository.
- Decision: 2026-12-13, owner — area is measured in the Stereo 70 plane, not with Turf (AD-8).
- Decision: 2026-12-13, owner — replan after a real parcel file arrived (AD-13). An import takes the location from the file, then from the physical block, and asks the user only for what is still missing. This replaces the earlier decision on the import preview.
- Decision: 2026-12-13, owner — the real file stays in `private-data/` and is not git-ignored. Its RO code, names and shapes never appear in code, tests, samples or documents.
- Decision: 2026-12-17, owner — a working Google Maps key exists, so story 5.4 builds the Google adapter. This supersedes the decision of 2026-12-13 that it stays a stub; the demo map stays for use without a key and for the browser tests.
