---
name: retro
description: "Retrospective on a session or a whole feature: finds changes to the agent's environment (checks, rules, navigation, tooling) from its setbacks, filters them, and proposes them. Run as /retro <slug> at the end of a feature, or /retro weekly."
disable-model-invocation: true
---

The user has asked for a **retrospective**. You are suggesting improvements to the coding agent's **environment** to improve future runs.

With the argument `weekly`, or a prompt starting `[weekly-retro:scheduled]`, follow `weekly.md` in this folder instead of the steps below.

## Steps

1. Call the Skill tool with `writing-for-agents` for the writing style guide.

2. Read the primary sources for the session the user specifies. If the user doesn't specify a session, default to the current one. A feature slug names every session of that feature, because each workflow phase runs in its own session. Its sources are the four `Feat_{slug}_*` notes, the diaries that name it, and each transcript that names it: list them with `grep -l {slug} ~/.claude/projects/$(pwd | tr '/' '-')/*.jsonl`, then read only the assistant's text (`jq -r 'select(.type=="assistant") | .message.content[]? | select(.type=="text") | .text'`) and grep it for setbacks (failed, instead, retry, wrong). Roundtrips that never reached a note, such as a flow's own mistakes, appear only there.

3. Look for candidates for improvement in these categories.

- **Navigation**: how easy was it for the agent to find the right files? Are there hidden dependencies between files? Would a **navigation pointer** make it easier? _Use when_ the session took a long time to find a piece of information.
- **Code mistakes**: a setback that code could have prevented: app code written wrong (a wrong import, state kept in two places, a type that let a bad value through), a harness script that failed silently, or a mistake the reviewer missed. Fix it with `correct/SKILL.md`, sections "Fix each class at the highest level that works" and "Fix and prove": architecture, then a type, then a lint rule or check whose message says what's wrong, why and the fix, then a test, prose last. Read the repo's own checks first (`pnpm check`, `.git/hooks/pre-commit`), since a check that exists but sits unwired or silently broken is the finding. A genuine judgement call (cross-file consistency, matching the surrounding style) goes to the reviewer's criteria in `.claude/agents/code-reviewer.md` or an ADR, and a reviewer rule that misled the review is clarified or removed there. Prove each new check fails on the real past mistake, and add or update its row in `review-two-axis/RULES.md`. _Use when_ a check, a type or the reviewer should have caught the agent's mistake.
- **Global AGENTS.md**: are there any steering instructions that should be moved to coding standards (or automated checks) instead? _Use when_ the AGENTS.md file is particularly large - in the repo OR the user's global scope.
- **Tool economy**: did the agent make expensive tool calls that could be streamlined? Is there any custom tooling (CLI's, MCP's) that is particularly token-inefficient? _Use when_ the agent made an expensive tool call.
- **No-ops**: look for instructions in steering files that don't modify the agent's behavior. _Use when_ the steering files are large and unwieldy.
- **Information access**: look for opportunities to increase the agent's access to information. Teeing dev server logs, readonly access to third-party services. _Use when_ a crucial piece of information was not available to the agent.
- **Verification upkeep**: offer `/maintain-verification-skill` (the user runs it; never start it). _Use when_ the retro covers a feature whose acceptance touched a screen in `verify-isotes/features/`.
- **Entropy sweep**: report counts, compared with the last retro's where the diary has them: lint errors/warnings; `TODO|FIXME` in `src` not listed in a planning note's "Out of scope, flagged"; harness-rot hits; test files per `src/features/*` and `src/db` (0 = untested module); age and size of uncommitted work. For each count that improved, name the anchor that confirms it (device check, ticked acceptance criterion, review finding): a number that improved with no anchor is a Goodhart candidate. _Use when_ a feature's last task is logged.
- **Setback layers**: sort each setback on a Deviation line since the last retro into one layer, then tally: **spec** (the spec or plan was wrong or missed a case), **context** (a fact about the code or a library the agent didn't have), **env** (tooling, simulator, Metro or browser setup), **verify** (the check itself was wrong, flaky or too slow, or a check moved to a later task or Demo let it through: `caught late`), **state** (leftover app, database or simulator state), **observe** (the agent couldn't see what happened: no logs, no evidence). The most frequent layer is the first place to invest. _Use when_ the implementation note has setback Deviations.

   Principles: build-the-lever (a check, script or hook before a sentence of prose), explain-the-number (an entropy count that moved is explained before it is reported).

4. Filter the candidates that add prose (a rule line in a skill, a rule file or CLAUDE.md):
   - **Second occurrence.** Keep one only when the same class of setback happened in two features; cite both. A first occurrence stays a lesson in the review note's "Lessons and retro" ("What planning missed" in older notes), and the next retro counts it.
   - **Class, not instance.** Word the rule for the class ("open the installed source for every API a snippet calls"), with the instances as examples, and merge any existing rule it covers into it.
   - **Merge what it covers.** When the new rule covers an existing one, merge that rule into it and cite it. A rule no Deviation line or review has cited stays: `upkeep` lists it and tests it before removing it.
   - A deterministic check (lint rule, script, hook) passes without the filter, and it deletes the prose rule it replaces.

   The harness grew by about a line per feature while the same setback layers recurred (see the vault's `Feat_*_review` tallies), so a rule earns its context load only by covering a class.

   Principles: encode-lessons-in-structure (the lesson goes where it is enforced, not where it is remembered), laziness-protocol (merge before adding).

5. Present the candidates that pass to the user, in order of severity, each with its two occurrences and the rule it merges, if any. In the review note's "Lessons and retro", each one is a row of the Retro proposals table (columns in `.claude/templates/Feat_review_template.md`), By `you`, Outcome `your call`. In an autopilot-all run (`AUTOPILOT_ALL_RUN` set), follow `headless.md` in this folder instead: it applies the candidates rather than proposing them.

6. Outside a run, each suggestion the user accepts is applied per harness.md "How changes land"; retro proposes, it doesn't edit. When the user decides, set the row's Outcome to `accepted` or `rejected` and fill Landed in. A change the user makes from their own retro is a new row, By `you`.

## Reference

### Implementation vs Review

Remember that all work goes through two stages: implementation and review. The implementation agent has the most **context pressure**. They are responsible for exploration, writing code, and debugging failures.

The review agent has the least context pressure - it receives a diff, so no exploration needed. It often does not need to write code or debug.

This means that the review agent should be responsible for imposing coding standards, not the implementation agent.

### Files

You have access to several files in the repo:

- `CLAUDE.md`/`AGENTS.md`: these files are pushed to the context window of any agent working in this repo. They should be used incredibly sparingly, usually only for **navigation pointers** to other files.
- `.claude/rules/*.md`: code rules, loaded when a matching file is read or edited. Add to them only through `correct/SKILL.md`, level 4.
- `.claude/agents/code-reviewer.md` and the ADRs in `documentation/adr/`: read during review, not implementation — the home for review-only standards.
- The Obsidian vault: `Debug_` / `Learn_` notes are where resolved issues are recorded; a repeated `Debug_` cause is a candidate for an automated check.
- Docs: use docs as references files, pointed to by other files. Look for existing docs before writing new ones.
- Skills: use skills for docs (since their description goes into the agent's context window), or for user-invoked commands. Follow the advice in the `writing-for-agents` skill. A lesson for a skill with reference files goes where its "Where a lesson goes" table says (in SKILL.md, or a file SKILL.md names, such as `verify-isotes/LESSONS.md`); a skill without one gets the lesson in SKILL.md, and a second misplaced lesson in the same skill is the cue to give it a table.
