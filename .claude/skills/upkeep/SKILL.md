---
name: upkeep
description: Weigh the isotes harness (rules, memory, skills, scripts) and cut it back. Measures it against its word budget, finds prune candidates (unused files, retro rules whose setback came back, repeats), tests the risky ones with and without, and decides each one. Run as /upkeep, by hand, now and then and when a new Claude model or a major Claude Code release arrives.
disable-model-invocation: true
---

# Upkeep

Retro adds to the harness after each feature. Upkeep weighs the whole harness and cuts it back. Only the user starts it: a retro or a run never does.

The harness is everything besides the code that steers the agent. What a line costs depends on when it loads:

| Tier | Files | Paid |
|---|---|---|
| Always | Both `CLAUDE.md`, `.claude/harness.md`, rules with no `paths:`, the first 200 lines of `MEMORY.md` | Every turn of every session |
| Scoped | Rules with `paths:` | When a matching file is read or edited |
| On demand | Skills, principles, agents, memory files | When used |
| Deterministic | Scripts, lint rules, hooks | Nothing, until they fail |

Move a lesson down this table when you can: prose to a script, always loaded to on demand (why: https://code.claude.com/docs/en/memory; pstack's eval playbook, https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/eval.md).

## 1. Measure

Run `node .claude/skills/upkeep/audit.mjs` from the repo root. It prints each tier's words against `budget.json`, SKILL.md files over 120 lines or 1,500 words, rule files that don't match CLAUDE.md's "Rules folder" table, names in `isotes-core.md` that `src` no longer has, `src` folders that don't match `documentation/structure.md`, paths the harness names that don't exist, and sentences that appear in two files. Exit 1 means a tier is over budget, a path is dead, the table and the folder differ, the map and `src` differ, or a name is gone. Only the user raises a budget.

`appLines` counts the lines in shared files that name this app or its stack. `.claude/own.json` lists the files that belong to this repo, and every other file in `.claude/` is shared. Run with `--app-lines` to see the count per file.

Then run `node .claude/skills/upkeep/flow-check.mjs`. It exits 1 when a `Flow_` note names a file that no longer exists: fix the path in the note.

## 2. Find candidates

- **Unused.** Take the last 4 weekly reports (`~/.claude/usage/<week>.json`) whose `fingerprints` list `.claude/principles/` or skill files. A principle or skill with no `typed` or `called` use in any of them is a candidate. With fewer than 4 such reports, say so and prune nothing.
- **Retro rules.** Read the Retro proposals table in each `Feat_*_review.md` written since the last row of the vault's `Ref_upkeep.md`. A row whose Outcome is `applied` or `accepted` names its file under Landed in. The rule is a candidate when its setback came back: a later Deviation line in the same layer, of the same class. A retro rule that no Deviation line or review has cited is a candidate for step 3 only, since an uncited rule may be one that prevents its setback.
- **Repeated or contradicting.** Each `twice` line from step 1, two rules that contradict, and accepted ADRs whose "Revisit when" has come true.
- **Memory.** A memory file whose lesson has a home in a skill, rule or vault note moves there. Memory keeps who the user is and how they want to work.
- **Model change.** When the session runs on a newer model than the last row of `Ref_upkeep.md`, list the rules that make up for model behaviour rather than a user preference.

The step is done when every source above has been read and each candidate names its source.

## 3. Test the risky ones

A candidate goes through `ablation.md` before step 4 when a past setback produced it, when no one has cited it, or when it makes up for model behaviour. Every other candidate goes straight to step 4.

## 4. Decide

Give each candidate one outcome, with its reason:

- It restates the code or a type: delete it.
- It's mechanical: make it a lint rule or script, then delete the prose.
- Ablation's run without it passed as many checks: delete it.
- It's a real judgement call, or ablation's run without it failed more checks: keep it, shortened, with the numbers.

Each change is a proposal and waits for a yes (harness.md "How changes land").

## 5. Record

Add one row to the vault's `Ref_upkeep.md`: the date, model, tier sizes, budgets, candidates with their outcomes, and what was removed. After a removal lands, run `audit.mjs --tighten`.
