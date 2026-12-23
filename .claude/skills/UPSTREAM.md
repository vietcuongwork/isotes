# Upstream: mattpocock/skills

Copied from https://github.com/mattpocock/skills at `4588b32` (2026-10-05), MIT — see `LICENSE-mattpocock-skills`.
`teach` lives user-wide in `~/.claude/skills/teach/`.

| Here | Upstream path |
|---|---|
| `grilling`, `writing-for-agents` | `skills/productivity/<name>` |
| `diagnosing-bugs`, `tdd`, `codebase-design`, `domain-modeling`, `improve-codebase-architecture`, `retro` | `skills/engineering/<name>` |
| `review-two-axis` | `skills/engineering/code-review` (renamed: clashes with the built-in `code-review`) |
| `to-phases` | `skills/engineering/to-tickets` (adapted: phases in the vault planning note, no tracker or publishing; tasks inside phases) |

Local edits to keep on re-sync: `improve-codebase-architecture/SKILL.md` §1 passes "the structure map named in `CLAUDE.md`", not `documentation/project_structure.md` (2026-10-07). Harness batches A–D (2026-10-07, see the vault's `Ref_harness-engineering.md`): `retro` §3 gains Harness rot / Entropy sweep / Setback layers / Routing gaps / Model change and the what/why/fix line; `review-two-axis` gains the criteria table, item (d) and pasted Verify results; `to-phases` gains Phase 0 readiness and the golden-path run at acceptance (app features only); `diagnosing-bugs` gains the probe format (Phase 4), the touch-path check and log-first story (Phase 3), and the Big-bug Steps 1–5 (hand-off); `autopilot` gains the preflight/Demo additions. ADR split (2026-10-12, see the vault's `Tasks_design-decisions-reorg.md`): `domain-modeling` writes one file per ADR in `documentation/adr/` with an index (`ADR-FORMAT.md` rewritten: Status/Date/Area header, superseding and amending, dated Note lines); `review-two-axis`, `diagnosing-bugs`, `improve-codebase-architecture`, `codebase-design`, `retro`, `to-phases` and `tdd` read the accepted ADRs in the touched area (`documentation/adr/README.md`) instead of `documentation/design_decisions.md`. pstack port (2026-10-13, see the vault's `Feat_pstack-port_spec.md`): `retro` §3 gains Principle pruning (0 reads in the last 4 weekly reports → a backlog item for the user). `commit-message` and `walk-through` are local skills (from AGENTS.md), not upstream. Rule porting (2026-11-06): `writing-for-agents` Pruning gains "Keep the reason when you cut"; `codebase-design` §Function scope points to `isotes-code-style.md` instead of AGENTS.md. Skill split (2026-11-07): `diagnosing-bugs` Phases 1–2 move to `LOOP.md` and Phases 3–4 to `HYPOTHESES.md`, so the probe format, touch-path check and log-first story listed above now live in `HYPOTHESES.md`; its simulator triggers go through idb (`verify-isotes` `HEADLESS.md`) before computer use, and Phase 5 cites CLAUDE.md "Working rules" and AGENTS.md rule 3. `codebase-design` "Designing for testability" moves to `TESTABILITY.md`, linked from "Going deeper". Feature-end retro (2026-11-08, see the vault's `Feat_no-duplicate-names_review.md`): `retro` step 2 reads every session of a named feature, its notes, diaries and transcripts, instead of one session. `to-phases` gains Principles lines per step, and moves its acceptance task to `ACCEPTANCE.md` and its task rules to `phase-formats.md` (2026-12-21). `grilling` gains a Principles line under its UI-question paragraph (`experience-first`, `exhaust-the-design-space`), a local addition: neither upstream nor pstack has a Spec step (2026-12-22). Bug playbook (2026-12-22): the Big-bug Steps 1–5 listed above move from `diagnosing-bugs` to `.claude/playbooks/bug.md` Steps 4–7, and the skill's "Big bug hand-off" keeps only the STOP line and a pointer. `codebase-design`'s description names the refactor and bug playbooks (2026-12-22).

Removed, don't re-add on re-sync (2026-12-07): `grill-me`, `grill-with-docs`, `wait-what` and `research`. None was started once in two months of transcripts (Oct 5 to Dec 7); `grilling` covers both grill skills. `prototype` (2026-12-21): redundant.

Harness trim (2026-11-27): `retro` §4 gains the prose-rule filter (second occurrence, class not instance, one in one out) and renumbers the later steps; `review-two-axis` drops the Deviation-label check for an unlogged-change check; `to-phases` §4 merges three Verify rules into the red-state rule and gains probe tasks, the Facts used line, `deferred.sh` and `pnpm plan:check`.

Review rewrite (2026-12-19): `review-two-axis` drops the sub-agents' word caps (as upstream did later: they dropped findings on large diffs), backs every finding with a run or a quoted value before recording it, gains step 6 (the decision table, moved from the review template, with a fix-in-acceptance row for smells), reads `RULES.md` (the rule index, moved from `documentation/rule-enforcement.md`), moves its run rules to `headless.md`, and moves the smell baseline to `SMELLS.md`.

Retro rewrite (2026-12-19): `retro` gains a description that names its triggers and a Principles line on steps 3 and 4, and its run rules (apply, guardrails, patches, the audit budget) move from step 5 to `headless.md`. Step 3 Routing gaps and Experiments are dropped, with their bullets in `weekly.md`: those changes are now part of the workflow.

To see upstream changes since the copy, in a clone of the upstream repo:

```bash
git diff 4588b32..HEAD -- skills/engineering/tdd
```

# Upstream: cursor/plugins pstack

Copied from https://github.com/cursor/plugins at `11713c6` (2026-10-12), MIT, © 2026 Lauren Tan — see `LICENSE-pstack`.

| Here | Upstream path |
|---|---|
| `create-verification-skill` (`SKILL.md`, `references/feature-map-example/`) | `pstack/skills/create-verification-skill` |
| `maintain-verification-skill` (`SKILL.md`; local edits below) | `pstack/skills/maintain-verification-skill` |
| `.claude/principles/<name>.md` (prefix dropped, frontmatter kept; private, git-ignored; indexed in `.claude/principles/README.md`, which is local) | `pstack/skills/principle-<name>/SKILL.md` |
| `.claude/rules/isotes-typescript.md` (a path-scoped rule, not a skill; private) | `pstack/skills/typescript-best-practices/SKILL.md` |
| `documentation/typescript-patterns.md` (unchanged; private) | `pstack/skills/typescript-best-practices/references/patterns.md` |
| `unslop` (`SKILL.md`, unchanged; `/unslop` only) | `pstack/skills/unslop` |
| `correct` (`SKILL.md`; `/correct` only; its rule table is `.claude/skills/review-two-axis/RULES.md`) | `pstack/skills/correct` |

Local edits to keep on re-sync (`create-verification-skill/SKILL.md`): `.cursor/skills/` → `.claude/skills/`; §5 "Offer the maintenance loop" dropped; `retro` offers `maintain-verification-skill` instead. `verify-isotes` is this generator's output, not upstream.

Local edits to keep on re-sync (`maintain-verification-skill/SKILL.md`, from upstream main as fetched 2026-12-18, commit not recorded): target fixed to `verify-isotes` (upstream step 0 dropped); source reads run one at a time in the main session instead of parallel subagents; outcome `changed` writes a vault proposals note instead of one PR, and nothing is edited during the pass; the live pass follows `verify-isotes` (Launch, Doctor, `flow.sh` one flow per call); index hygiene also compares `.sim/` with `SIM.md`; product bugs become `Debug_` candidates.

Local edits to keep on re-sync (principles; each is one line, so an isotes rule wins inside the copy). `never-block-on-the-human` isn't ported.
- `outcome-oriented-execution`: "Intermediate breakage is acceptable …" → every task stays non-breaking (CLAUDE.md Planning); "Declare where temporary breakage is acceptable" → name the phase that removes any temporary form (expand–contract).
- `fix-root-causes`: "When stuck, instrument. Don't guess" → two quick fixes first, each reverted if it fails (`diagnosing-bugs` Phase 0), then instrument.
- `guard-the-context-window`: "Keep frequently used content inline" → keep skills around 100 lines, longer content in reference files.
- `prove-it-works`: "the **show-me-your-work** skill" (not ported) → the task's Verify line in the implementation note.
- `explain-the-number`: the `benchmark-checklist` link (not ported) → "check that it repeats and that the work really happened before you report it".
- `minimize-reader-load`: "wrappers with one caller" → pass-through wrappers only; a one-caller function that names a separable concern stays (AGENTS.md "Function scope").
- `test-behavior-not-implementation`: "For a mock, assert the payload it received" → for a mock at a system boundary only (`tdd/mocking.md`).
- `type-system-discipline`: after "Derive types from authoritative schemas", a line that `schema.ts` mirrors tokens by hand and code past a transform uses `src/types/` (AGENTS.md, `isotes-architecture`).

Local edits to keep on re-sync (`isotes-typescript.md`):
- Frontmatter: Cursor's `name`/`description`/`paths`/`disable-model-invocation` → `paths:` `src/**/*.ts`, `src/**/*.tsx`.
- A **Scope** line after "Apply … first": code a task writes or changes; branded types and object args only where the area already uses them or the task says to; no retrofits (AGENTS.md rule 7).
- Exhaustiveness: adds `return _exhaustive;` (a bare declaration fails `pnpm check`'s 0-warning cap).
- Schema-derived types: adds "past a transform function, derive from `src/types/`, never from schema row types" (AGENTS.md).
- Structured telemetry: `console.log` allowed for the permanent `[lifecycle]` lines in `_layout.tsx`.
- "Examples: `references/patterns.md`" → `documentation/typescript-patterns.md`.

Local edits to keep on re-sync (`correct/SKILL.md`; isotes has no CI):
- The rule table: "the agent instruction file" → `.claude/skills/review-two-axis/RULES.md`.
- "Run the same command locally and in CI" → run each check in `pnpm check`; "a lint or CI check" → "a lint or a `pnpm check` step".
- "one commit each" → each fix is its own file proposal under AGENTS.md "Smallest steps", committed by the user with a `commit-message` message.

```bash
git diff 11713c6..HEAD -- pstack/skills/create-verification-skill 'pstack/skills/principle-*' pstack/skills/typescript-best-practices pstack/skills/unslop pstack/skills/correct
```

To check every local copy against `11713c6` (or name files as arguments), from the repo root:

```bash
.claude/skills/pstack-diff.sh
```

It prints `same` or a diff per file, then a `-- N files: …` summary, and exits 1 on a missing, unmapped or unfetched file. Every diff should be one of the local edits listed above.
