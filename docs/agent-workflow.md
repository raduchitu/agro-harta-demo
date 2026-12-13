# agro-harta-demo context and BMAD workflow

## Start or resume

1. Read `AGENTS.md` and the current user request. Identify the authorized task
   and mode: review, investigation, documentation or implementation. A request
   to review does not authorize fixes; implementation does not authorize a
   commit, status transition or deployment.
2. Read `HANDOFF.md` as a dated index, then verify its pointers in the current
   checkout (`git status --short`, `git rev-parse HEAD`). Preserve existing work.
   A handoff's next step is a suggestion, not fresh authorization.
3. Find the named ticket under `_bmad-output/` (may not exist yet): its container
   file, its entry in `tickets/tickets.toml`, its `story-<slug>.md` if present,
   and its `story-<slug>-plan.md`, which owns the status. Read the owner
   decisions, ACs and review history. Use `rg -n '<ticket title or symbol>'`
   over the relevant folders. Read only the design sections and immediate code
   and fixture consumers needed for this task. Check `deferred-work.md` in the
   initiative folder for explicit ownership; do not reopen adjacent work
   automatically.

## Execute and verify

- Apply the boundaries in `AGENTS.md` throughout the workflow. In particular,
  skip BMAD's automatic status writes (including plan frontmatter,
  `tickets.py mark` and epic closure), commits and deployment actions unless
  explicitly authorized. Continue the independent authorized work; present the
  exact proposed transition or action for approval afterward. Do not report a
  proposed transition as already applied.
- In this BMad version `bmad-build` and `bmad-build-auto` commit when they
  finish, and Sofia (`bmad-agent-po`) treats a yes to a ticket as a yes to
  commit it. Neither is approval here. `bmad-build-auto` also requires a clean
  working tree, so it ends `blocked` unless Radu approves its commits first.
- Review mode stays read-only, including automatic review notes, follow-up
  checkboxes and handoff writes. Adjudicate findings before presenting them.
  In edit mode, update factual task/evidence notes within authorized scope;
  leave lifecycle status unchanged unless approved.
- Check current code and contracts against the governing decisions. Run the
  focused reproduction, controls and required story/CI gates appropriate to
  the change. Report unavailable dependencies and skipped/unexercised paths.
  Documentation-only changes need link/path, customization and diff checks;
  they do not establish application or production behavior.

## Handoff at a stopping point

For authorized edit work, replace the relevant section of `HANDOFF.md` with a
short dated snapshot. Keep parallel workstreams distinct. For read-only work,
provide the same handoff in the response without writing files. Include:

- Task and exact story/investigation paths; binding decisions and scope.
- Base revision, local changes and authoritative evidence paths.
- What was verified, how, and in which environment; what remains unverified.
- Open questions, deferred ownership and the next concrete step.
- Approval boundaries: pending commit, status, capture, activation or deployment.

Keep one current summary per workstream; leave history in owning story/evidence
artifacts. Do not store credentials, complete payloads or copied test logs in
the handoff. Update enduring rules only when an owner decision changes them.

## BMAD customization and maintenance

`docs/project-context.md` is the discoverable pointer; `CLAUDE.md` is the Claude
adapter. Neither duplicates `AGENTS.md`.

Team workflow overrides live in `_bmad/custom/bmad-*.toml`. The policy was ported
from the VNRP project, whose BMad version had different skill names:

| VNRP override | Override here |
|---|---|
| bmad-code-review | `bmad-code-review` |
| bmad-retrospective | `bmad-retrospective` |
| bmad-dev-story, bmad-quick-dev | `bmad-build` |
| bmad-dev-auto | `bmad-build-auto` |
| bmad-create-story, bmad-correct-course, bmad-sprint-planning | `bmad-agent-po` |
| bmad-generate-project-context | `bmad-project-context` |
| (none) | `bmad-review` |

Each loads `AGENTS.md` and this workflow before the standard steps and applies
the same handoff rule on completion. These are instruction-level customizations,
not runtime permission enforcement. Root rules apply to all other workflows too.

`bmad-agent-po` is an agent, so its override uses the `[agent]` table. It has no
`on_complete` hook; its completion rule is the last `persistent_facts` entry.

`_bmad/custom/config.toml` sets `core.standalone = true`. Without it BMad also
reads any `_bmad/` in a parent folder, such as `~/_bmad`, and writes planning
output there instead of to `_bmad-output/` in this repo.

### Resolve the active workflow before actions

Use the current checkout as `{project-root}` and its
`.claude/skills/<skill-name>` directory as `{skill-root}`, including in delegated
runs. Record both absolute paths. If the entry point loaded a global skill,
read the local `SKILL.md` before workflow actions and use the local version for
all workflow resources, customization defaults, activation and completion.
Pass these paths and the authorization scope to any delegated run. If the local
skill or its `customize.toml` is missing, report the installation gap rather
than silently substituting a global version.

Always pass `--project-root`: otherwise the resolver can select an unrelated
ancestor `_bmad/` and return defaults successfully. From the project root:

```bash
uv run _bmad/scripts/resolve_customization.py \
  --skill "$PWD/.claude/skills/bmad-build" --project-root "$PWD" --key workflow
```

Use `--key agent` for `bmad-agent-po`.

For a workflow with a team override, compare the result with its
`_bmad/custom/<skill-name>.toml` before proceeding. Verify the policy-loading
prepend step, both policy file references in `persistent_facts`, the approval
boundaries, the handoff append step and the completion instruction. Preserve
any workflow-specific facts too, such as the managed-block rule in
`bmad-project-context`. Check content, not just non-empty arrays or exit status.
Execute the activation steps and load the referenced files before the main
workflow. Resolve and follow the completion instruction with the same local
skill path.

If resolution fails or expected hooks are absent, manually resolve the local
`customize.toml`, project team TOML and project personal `*.user.toml` in that
order; skip an absent optional personal file. Apply the resolver's structural
merge rules: scalars override, tables
deep-merge, arrays of tables consistently keyed by `code` or `id` merge by that
key, and other arrays append. Recheck and execute the effective hooks; merely
reading the policy files does not replace activation or completion. Report
unresolved conflicts or unreadable/invalid required files before continuing
dependent workflow actions. Root owner rules still apply. Personal overrides
merge last but cannot authorize actions the owner has not approved; do not copy
private settings into the repository.

### Verify after install or update

Do not edit installer-managed files (listed in `AGENTS.md`) to maintain this
policy. Check every team override against its local skill's `customize.toml` and
activation/completion consumers. From the project root, resolve all covered
workflows (currently seven):

```bash
for override in _bmad/custom/bmad-*.toml; do
  skill_name="${override##*/}"
  skill_name="${skill_name%.toml}"
  case "$skill_name" in *.user) continue ;; esac
  key=workflow
  [ "$skill_name" = bmad-agent-po ] && key=agent
  printf '\nSkill: %s\n' "$skill_name"
  uv run _bmad/scripts/resolve_customization.py \
    --skill "$PWD/.claude/skills/$skill_name" --project-root "$PWD" --key "$key" || break
done
```

Inspect every result using the checks above; this loop is a diagnostic, not an
automatic pass/fail policy validator. Record the revision, actual skill paths,
results and gaps. Then use a fresh conversation through the normal BMAD entry
point for a read-only task within the owner's scope. Verify local-skill
selection, policy loading, activation and completion hooks, and that unapproved
writes remain proposals. If this fresh invocation has not been exercised, mark
it pending; configuration checks alone do not prove agent behavior.

New workflows should reuse these pointers through their supported hooks.
Context generation maintains its managed block and the pointers; it must not
rebuild a catalogue of changing implementation facts.
