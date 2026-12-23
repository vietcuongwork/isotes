---
name: maintain-verification-skill
description: Periodic pass that keeps verify-isotes and its feature map honest: read each feature file against src/, drive every flow once, and write proven corrections as proposals for the user. Use for /maintain-verification-skill, "audit the verify skill", or when retro offers it after a feature that touched a mapped screen.
disable-model-invocation: true
---

# Maintain verify-isotes

A feature map goes stale the moment the app changes. This is the upkeep pass for `verify-isotes`. The unit of rigor is the feature, not every sentence: read every feature file against source and drive every feature live, without proving every bullet.

## Outcomes

Pick one, and say which:

- **clean**: every feature got a source read and a live run; nothing to change. No proposals note.
- **changed**: a vault note `Ref_verify-maintenance-<YYYY-MM-DD>` lists proven corrections as proposals.
- **blocked**: coverage couldn't finish or a correction couldn't be proven. Say exactly what blocked it.

## Edit scope

Nothing is edited during the pass. Every correction is a proposal (a `file:line` anchor, **Now** and **Becomes**), and the user says yes per file afterwards. Proposals may touch only `.claude/skills/verify-isotes/` (SKILL.md, the reference files, `features/`, `flows/`, `scripts/`). Never product code: a behaviour the map describes that the app no longer has is doc drift (fix the map) or a product bug (report it; don't hide it in the docs).

## Pass

1. **Index hygiene.** Read `features/README.md` and list `features/` and `flows/`. Note missing, extra, duplicate or dead entries, a flow with no feature file, and a feature file with no flow. Compare `.sim/` with `SIM.md`: a path with no row, and a row whose path is gone, are drift.

2. **Source reads.** One feature file at a time, in the main session (no subagents). For each, answer "how does this feature work?" from `src/`: entry points, the labels and testIDs the file names, the timings it quotes. Write down, per feature: a three-line summary, the source paths, likely drift with a `file:line` citation, or "none", and one live recipe (usually its flow).

3. **Reconcile.** Every feature file has a summary. Merge recipes that reach the same screen. Spot-check cited drift; don't re-prove clean claims. Check `git log --since=<last maintenance note's date> -- src/` for user-facing screens missing from the map; call one missing only with a concrete source path.

4. **Live pass.** Required even when the source reads look clean. Follow `verify-isotes`: Launch, Doctor, then each recipe with `flow.sh`, one flow per call, quoting each last line. Hold three rules the whole pass:
   - Never drive a simulator that hasn't passed Doctor since it last did something surprising: Doctor before the first flow and again after any failed flow. Where Doctor can't see the failure (a stuck screen on a healthy app), relaunch with `app.sh relaunch` instead of hoping.
   - Evidence survives every cleanup: quote it in the proposals note as you go, not at the end.
   - Nothing a flow started outlives the pass: delete the pass's run folders and `~/.maestro/tests/` folders after the last flow, and stop `caffeinate`.

   A Doctor failure caused by skill drift is drift: write the proposal, apply nothing, and call that feature blocked. A feature that can't be reached is `unreachable` only with the concrete precondition (a state, a device setting) and the route tried; if the map omits that precondition, that's drift too.

5. **Triage.** A wrong or missing description is doc drift: propose the fix. Working behaviour the scripts or flows can't drive is a harness gap: propose the script or flow change, following `LESSONS.md` (a new script needs its call in `HELPERS.md`). App behaviour that's actually broken is a product bug: list it for the user, outside the proposals, as a candidate `Debug_` note.

6. **Report.** For changed: write the proposals note (`.claude/templates/Ref_template.md`), re-read it for stale claims, and give its link with the coverage. For clean or blocked: report the outcome and coverage in chat. Either way, list each feature as covered, unreachable (with its precondition) or blocked.

Keep run notes (features covered, unreachable preconditions, drift found) in `.sim/scratch/verify-maintenance/`; they're deleted when the note is written.
