---
name: harness-audit
description: Measure the isotes harness (rules, memory, skills, scripts) by when it loads, check it against its size budget, and find dead paths, repeated sentences and prune candidates. Use at every retro, after a retro changes the harness, and when a new Claude model or a major Claude Code release arrives (then with the ablation eval).
---

# Harness audit

The harness is everything besides the code that steers the agent. What a line costs depends on when it loads:

| Tier | Files | Paid |
|---|---|---|
| Always | `AGENTS.md`, both `CLAUDE.md`, rules with no `paths:`, the first 200 lines of `MEMORY.md` | Every turn of every session |
| Scoped | Rules with `paths:` | When a matching file is read or edited |
| On demand | Skills, principles, agents, memory files | When used |
| Deterministic | Scripts, lint rules, hooks | Nothing, until they fail |

Move a lesson down this table when you can: prose to a script, always loaded to on demand (why: https://code.claude.com/docs/en/memory; pstack's eval playbook, https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/eval.md).

## 1. Measure

Run `node .claude/skills/harness-audit/audit.mjs` from the repo root. It prints each tier's words against `budget.json`, SKILL.md files over 120 lines, paths the harness names that don't exist, and sentences that appear in two files. Exit 1 means a tier is over budget or a path is dead. Only the user raises a budget.

## 2. Find prune candidates

- **Unused.** Take the last 4 weekly reports (`~/.claude/usage/<week>.json`) whose `fingerprints` list `.claude/principles/` or skill files. A principle or skill with no `typed` or `called` use in any of them is a candidate. With fewer than 4 such reports, say so and prune nothing.
- **Never cited.** A rule line that no Deviation line, review finding or retro has cited since it was written.
- **Repeated or contradicting.** Each `twice` line from step 1, two rules that contradict, and accepted ADRs whose "Revisit when" has come true.
- **Memory.** A memory file whose lesson has a home in a skill, rule or vault note moves there. Memory keeps who the user is and how they want to work.
- **Model change.** When the session runs on a newer model than the last row of the vault's `Ref_harness-audit.md`, list the rules that make up for model behaviour rather than a user preference. Each one is a candidate for the ablation eval.

Sort each candidate line into one of three:
- It restates the code or a type: delete it.
- It's mechanical: make it a lint rule or script, then delete the prose.
- It's a real judgement call: keep it, shortened.

## 3. Ablation eval

Only for a new Claude model, a major Claude Code release, or before deleting a rule that a past setback produced. Follow `ablation.md`.

## 4. Record

Add one row to the vault's `Ref_harness-audit.md`: the date, model, tier sizes, budgets, candidates, and what was removed. After a removal lands, run `audit.mjs --tighten`.
