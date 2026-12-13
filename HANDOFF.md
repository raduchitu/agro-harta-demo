# agro-harta-demo handoff

Dated navigation aid, one section per workstream. Not a source of requirements
or approval; see `AGENTS.md`.

## Story 1.1: demo accounts and reset

Updated: 2026-12-13. Base revision `ba35d32`; this story is uncommitted.

- **State:** built and reviewed (four reviewers, 31 findings, 7 fixes); waits for Radu's review and
  commit. The plan, `story-demo-accounts-plan.md` in
  `_bmad-output/initiative-agro-harta/tickets/epic-map-explorer/tickets/`, owns the status.
- **Built:** `UserMenu` replaces `RoleSwitcher`; `resetDemoData` works; `RequirePermission` guards
  `/import`; `ConfirmDialog` is the first shared dialog (story 1.7 completes the set).
- **Owner decision:** every demo account may reset the data. Recorded as an exception in AD-2
  and INV-1.
- **Verified locally:** `npm run check` passes (49 unit tests). `npm run test:e2e`: 7 browser tests
  pass, 8 scenarios stay skipped as `@pending`.
- **Known limits:** below about 1240 px the header wraps and the open menu covers part of it. A second
  open tab can write old data back after a reset.
- **Not verified:** browsers other than Chromium. Clearing selections on a reset has a unit test
  only, because no screen selects anything yet.

## Phase 0: architecture, backlog, skeleton

Updated: 2026-12-13. Committed as `ba35d32`.

- **State:** Phase 0 is complete. Phase 1 has started with story 1.1 (section above). Radu approved
  the architecture and epic 1 on 2026-12-13.
- **Architecture:** `_bmad-output/initiative-agro-harta/arch-spine-agro-harta/arch-spine-agro-harta.md`,
  `status: final`.
- **Backlog:** 5 epics, 26 stories in `_bmad-output/initiative-agro-harta/tickets/`. Epic 1 is
  `refined: true`. Its story files and epics 2 to 5 are still `refined: false`, which means "waiting
  for Radu's approval". `tickets.py trace` is clean.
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
- **Next step (suggestion):** commit story 1.1, approve the story files of epic 1, then story 1.2.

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
