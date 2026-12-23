# Retro in a run

Read this when the environment variable `AUTOPILOT_ALL_RUN` is set. It means a `/autopilot-all` driver started this session as the retro stage, and nobody is there to answer. Steps 1 to 4 of `SKILL.md` stand; step 5 changes as follows.

## Apply instead of proposing

Apply the candidates that passed step 4, one at a time, most severe first.

- **Guardrails stay proposals.** A candidate that touches either `CLAUDE.md`, `.claude/harness.md`, `.claude/model-routing.md`, `.claude/rules/`, `.claude/settings*.json`, `.claude/hooks/`, or the `retro`, `upkeep`, `autopilot` and `autopilot-all` skills is written up, not applied. A run must not loosen the rules that limit it.
- **App code stays a proposal.** A Code mistakes candidate that changes `src/`, `eslint.config.js` or a test is written up with the level it picked and its evidence, Outcome `your call`. A run's retro changes harness files only, so a check on a harness script is applied like any other change.
- **A patch per change.** Copy the file first, make the change, then save `diff -u <copy> <file>` as `.sim/retro/<slug>/<n>-<name>.patch`. Patches, not commits, because git tracks only `.claude/skills/` and the rest of the harness is private.

## Write it up

Fill the Retro proposals table in the review note's "Lessons and retro", one row each, By `run`: each applied change with Outcome `applied` and its patch file under Landed in, then each guardrail proposal with Outcome `your call`.
