# agro-harta-demo handoff

Dated navigation aid, one section per workstream. Not a source of requirements
or approval; see `AGENTS.md`.

## Phase 0: architecture, backlog, skeleton

Updated: 2026-12-13. Base revision `d67745b`; everything below is uncommitted.

- **State:** Phase 0 is complete. Phase 1 has not started and needs Radu's go-ahead.
- **Architecture:** `_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md`,
  `status: draft` until Radu approves it.
- **Backlog:** 5 epics, 26 stories in `_bmad-output/initiative-agro-harta/tickets/`. All are
  `refined: false`, which means "waiting for Radu's approval". `tickets.py trace` is clean.
- **Owner decisions:** no Google key, Romanian UI, local only, no commits by agents, coverage
  figures on the dashboard in Phase 1. Recorded in the initiative file.
- **Verified locally:** `npm run check` passes (47 unit tests). `npm run test:e2e`: 4 smoke tests
  pass, 8 scenarios are skipped as `@pending`. Block positions checked by eye on satellite images.
- **Not verified:** Terra Draw editing, SHP import in the app, a real state SHP file, Google Maps,
  browsers other than Chromium.
- **Open questions:** a real parcel SHP file. `rou_admin_boundaries.shp.zip` in the
  root holds county borders, not parcels; it is untracked and unused.
- **Worktrees:** `.agents/`, `.claude/` and `_bmad/custom/config.user.toml` (active initiative) are
  git-ignored, so worktrees for parallel phases must get them separately.
- **Waiting for the data owner (decide before story 1.7 freezes the contracts):** `Test.zip` in the
  root (untracked) comes from an app the owner used: WGS84, columns `Name` and `descriptio`, no RO
  code, one test shape. Unknown: which app, and whether imports come from it, from APIA, or both.
  Story 4.3 is unchanged on purpose. Known gap: `ImportParcel` does not carry the parcel number.
- **Google key:** a file `google_apy_key_demo` appeared in the repository root during Phase 0. It was
  not read or used, and is now git-ignored. If it is the key, story 5.4 can be unblocked.
- **Next step (suggestion):** approve the architecture and epic 1, then story 1.1.

## BMad and agent instruction setup

Updated: 2026-12-13. Committed as `d67745b`.

- **Set up:** BMad 7.2.1 (`_bmad/`, monorepo). VNRP's team policy ported to
  `AGENTS.md`, `CLAUDE.md`, `docs/agent-workflow.md`, `docs/project-context.md`
  and seven `_bmad/custom/bmad-*.toml` overrides. The mapping is in
  `docs/agent-workflow.md`.
- **Owner decisions:** BMad setup defaults accepted; `.agents/`, `.claude/`
  and `.idea/` git-ignored; `core.standalone = true`, so `~/_bmad` (cars2click) is not inherited.
- **Verified (configuration only):** all seven overrides resolve with the policy
  hooks and pass the schema check. `bmad-agent-po` was checked by hand, because
  `verify_overrides.py` reads only `workflow.*` keys and reports it `MISSING`.
  Output resolves to `_bmad-output/` in this repo.
- **Not verified:** that an agent obeys the hooks. This needs a fresh
  conversation running a read-only BMad task.
