---
name: review-two-axis
description: "Two-axis review — Standards (isotes rules, design decisions, smell baseline) and Spec (the vault note the work implements) — run as parallel sub-agents and reported side by side. Use once at the end of a feature, in its review session after the last code phase (Step 4 of the feature playbook, `.claude/playbooks/feature.md`), after a non-trivial Fix_ task (bug playbook Step 7, `.claude/playbooks/bug.md`), or when the user asks to review changes since X. Not for trivial edits."
---

Two-axis review of the changes pinned in step 1:

- **Standards**: does the code conform to this repo's documented coding standards?
- **Spec**: does the code faithfully implement the originating issue / spec?

Both axes run as **parallel sub-agents** so they don't pollute each other's context, then this skill aggregates their findings.

## Process

### 1. Pin what to review

- **Default (a task under review):** the uncommitted changes to that task's files — `git diff HEAD -- <task files>`, plus any new untracked task files (`git status --porcelain -- <task files>`). `main` usually carries unrelated work in progress, so never review the whole working tree.
- **A fixed point the user names** (commit SHA, branch, tag, `HEAD~5`): `git diff <fixed-point>...HEAD` and `git log <fixed-point>..HEAD --oneline`.
- **A feature at its end** (the baseline commit T1 recorded): `git diff <baseline> -- <files the feature's tasks name>`, plus new untracked files among them. `git diff <baseline>` runs to the working tree, so it covers the last phase's uncommitted changes, which `...HEAD` leaves out.

Confirm the diff is non-empty before going further. An empty diff should fail here, not inside two parallel sub-agents.

### 2. Identify the spec source

The spec is the vault note the work implements:

1. A note the user names.
2. The current task's entry in `Feat_{slug}_planning.md` (for a feature at its end, the whole note) plus `Feat_{slug}_spec.md`, or the task in `Fix_{slug}.md` plus `Solution_{slug}.md`.
3. If none is clear, ask. If there isn't one (e.g. a small task), the **Spec** sub-agent skips and reports "no spec available".

Read the note(s) with the Obsidian MCP tools and paste the relevant contents into the Spec sub-agent's prompt.

For a task under review, also paste the task's planned **Verify** line and its draft Verify results from this conversation: review runs before the task is logged, so the note doesn't have them yet. For a feature at its end, paste the spec's acceptance criteria and the implementation note's Open checks and Deviation lines instead, since every task is already logged there. The review session runs in a fresh session opened with `/recall {slug}`, so read the three feature notes first.

### 3. Identify the standards sources

`RULES.md` in this folder is the index of every coding rule: its home and what enforces it. Leave out a rule at lint, type or check level, because the tool fails first. The standards sources are `CLAUDE.md`, every file in `.claude/rules/`, the accepted ADRs in the touched area (`documentation/adr/README.md`; an accepted ADR is deliberate, not a finding, unless its "Revisit when" condition is met), and `documentation/rhf-patterns.md` for form code.

On top of whatever the repo documents, the Standards axis always carries the smell baseline in `SMELLS.md` (this folder): twelve Fowler code smells, each a judgement call that a documented repo standard overrides.

### 3b. Run fallow

Run it before the sub-agents, from the checkout that holds the code under review (a feature's worktree). The base is step 1's fixed point: the feature's baseline commit, the named ref, or `HEAD` for a task under review. Write the coverage file first, because without it the complexity scores are estimates:

```
pnpm jest --coverage --coverageReporters=json
mkdir -p .sim/review
pnpm exec fallow audit --base <base> --coverage coverage/coverage-final.json --format json --quiet --output-file .sim/review/<slug>-fallow.json
```

- Exit 0 → `fallow: no new findings`. Exit 1 → findings. Exit 2 → `fallow: could not run`, which is not a finding.
- A finding is an entry with `introduced: true` in `dead_code`, `complexity.findings` or `duplication.clone_groups`. For a task under review, keep those in the files under review. The `diff_risk` entries (an ignore entry added, a test weakened) are warnings: report their count, and they don't count as findings.
- Function length alone is not a finding. Fallow lists long functions in `complexity.large_functions` and never fails on them.

### 4. Spawn both sub-agents in parallel

- **Standards follows the app.** When no file under review is in `src/` (scripts, tooling), skip the Standards sub-agent, report `Standards: skipped (no src/ change)`, and add brief (e) to the Spec sub-agent.
- **Standards** runs as the `code-reviewer` agent. Add to its prompt: "Review against standards only — do not judge whether the code matches the spec; that is a separate review." Pass the `.claude/rules/` file list too; the agent doesn't read them by default.
- **Spec** runs as a `general-purpose` agent with the pasted spec contents, on Opus 5.5: pass `model: "opus"` on the Agent call, or it inherits a Sonnet session's model.
- **Diff as a file.** `code-reviewer` has no shell, so write the step 1 diff to `.sim/review/<slug>-<task>.diff` first: `git diff HEAD -- <task files>`, plus `git diff --no-index /dev/null <file>` for each new untracked file (or `git diff <fixed-point>...HEAD`). Pass that path to both sub-agents.

**Standards sub-agent prompt** should include:

- The diff file path from step 4 (and the commit list, when reviewing since a fixed point).
- The list of standards-source files you found in step 3, **plus `SMELLS.md`** pasted in full (the sub-agent has no other access to it).
- The brief: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk; and (c) any standard the diff makes untrue, such as a path it moved or a pattern the code no longer follows: cite the standard and propose its new wording. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces."
- Step 3b's findings, pasted. Each is tool-backed, so step 5 needs no further proof, and the report names its fallow rule (`unused-export`, `complexity`, a clone group). When Standards is skipped, list them under `## Standards` yourself.
- Principles: minimize-reader-load (layers to trace and hidden state, which the smell list names but doesn't measure), test-behavior-not-implementation (tests in the diff). Pass their paths, `.claude/principles/<name>.md`, and add to the brief: "Name a principle beside a finding only when it changed that finding."

**Spec sub-agent prompt** should include:

- The diff file path from step 4 (and the commit list, when reviewing since a fixed point).
- The path or fetched contents of the spec.
- The brief: "Start the report with one row per acceptance criterion the task covers: `| criterion (quoted) | PASS / FAIL / NOT SHOWN | evidence (file:line, test name, or Verify result) |`. NOT SHOWN means the diff and Verify results give no evidence either way. Then report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong; (d) Verify claims the evidence doesn't support: compare the planned Verify line with the Verify results, and flag any criterion that's claimed but not shown, deferred without an Open check, or checked at a lower layer than the plan asked (Jest where it said simulator); (e) when Standards is skipped: wrong output — an input or state under which the code returns a wrong result or crashes, with that input. Report every divergence you find; don't downgrade one because the code looks reasonable. Quote the spec line for each finding."

Also add to the Spec brief, for a task logged in a `Feat_*_implementation.md`: "List every behaviour change in the diff that the task's log doesn't mention on a Change, Design choices or Deviation line; quote the hunk. Skip extra test cases and comment text." Deviation lines carry no label until the feature's review session adds them (the feature playbook's Step 4), so the brief doesn't check labels.

For a feature with a row in `CANVASES.md` "Waiting for code", also add to the Spec brief: "Run `product-design` 'Code against its board' on the row's picked boards."

If the spec is missing, skip the Spec sub-agent and note this in the final report.

### 5. Aggregate

Present the two reports under `## Standards` and `## Spec` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings, because the two axes are deliberately separate (see _Why two axes_). Before recording a finding, back it with something you ran or read: the tool for a claim a tool can check (Prettier, lint, `tsc`, a test), a repro for a bug, a quoted line or value for anything else. Drop a claim the tool disagrees with and say so (why: a reviewer once reported Prettier failures on files `prettier --check` passed). A finding with no backing is marked `unproven`.

End with a one-line summary: total findings per axis, the Spec axis's PASS / FAIL / NOT SHOWN counts, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes: that's the reranking the separation exists to prevent.

For a feature at its end, write the aggregate into `Feat_{slug}_review` from `.claude/templates/Feat_review_template.md`, not into the implementation note: the Spec axis's criteria table with its proof, and each finding from either axis numbered into the section its decision names (step 6). For a task or a `Fix_` review, report in the conversation as now.

Report only — don't fix anything. Each fix the user picks is proposed per harness.md "How changes land".

### 6. Decide each finding (a feature at its end)

Every finding from both axes gets one decision from this table, in companion mode and in a run. In an autopilot-all run (`AUTOPILOT_ALL_RUN` set), read `headless.md` in this folder too.

| Finding | Decision |
|---|---|
| A bug, or a hard rule break, in the feature's own files | Fix now |
| A fallow finding (step 3b) in the feature's own files | Fix now |
| A fallow finding outside the feature's files | Backlog, one line |
| A smell in the feature's own files, when the fix keeps behaviour the same, stays inside files the feature touched (or adds one file in its folder), and a test or flow covers the code | Fix in acceptance: the acceptance task applies it first, and its full re-check verifies it |
| A smell whose fix reaches outside the feature, needs a design choice, or touches code no test or flow covers; a bug outside this feature | Backlog, one line |
| The code and spec differ, and the code matches the plan or the better behaviour | Reword the spec |
| The fix needs a design token that doesn't exist | Add the token to `DESIGN.md` and the matching theme file, following its "Token rules", list it in the review note, then fix |
| Behaviour that matches the rest of the app | Accept, naming where the app does the same |
| The fix needs real tasks | A new phase before acceptance |
| A rule's wording is wrong or missing | Retro |
| A check only the user can run (a device, VoiceOver, haptics) | Needs you, with the steps |
| A frozen target or a descope | Needs you |

A "Needs you" item gets the room it needs: what happened, why it needs the user, the options and the recommended one. Every other finding is one line.

Principles: laziness-protocol (a fix that adds a layer, an abstraction or a file is weighed against its diff size before it becomes Fix now or Fix in acceptance). When it changes a decision, the review note names it beside that finding.

## Why two axes

A change can pass one axis and fail the other:

- Code that follows every standard but implements the wrong thing → **Standards pass, Spec fail.**
- Code that does exactly what the issue asked but breaks the project's conventions → **Spec pass, Standards fail.**

Reporting them separately stops one axis from masking the other.
