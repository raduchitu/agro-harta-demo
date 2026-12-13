# agro-harta-demo handoff

Dated navigation aid, one section per workstream. Not a source of requirements
or approval; see `AGENTS.md`.

## BMad and agent instruction setup

Updated: 2026-12-13. Uncommitted; the repository has no commits yet.

- **State:** no application code yet. Purpose, stack, phases and project rules are
  recorded in `AGENTS.md`. The spec, e2e scenarios and architecture doc it names
  are not in the repo yet.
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
- **Open:** add `docs/spec/agro-harta-spec.md` and the six scenarios (A-F).
- **Next step (suggestion):** the fresh read-only BMad run, then the architecture
  doc, once the spec is in the repo.
