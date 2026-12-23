# The acceptance task

The last phase of every plan is acceptance, run after the feature's review session (`Feat_{slug}_review`, which the planning note doesn't list). Its one `[Live]` task does these steps, in order:

1. **Apply the review's smells.** The review note's "Fix in acceptance" smells first.
2. **The check command**: the feature's one full run of it.
3. **Re-check every criterion** on the final build. A pass logged by an earlier task doesn't count. Tick only what passes in full. A partly checked criterion stays unticked with a note on what's missing; a dropped one is marked `descoped: {reason} (user, YYYY-MM-DD)` only with the user's OK.
4. **Golden path.** For a feature that changes the app code, run the vault's `Test_golden-path.md` on that build, so a regression outside the feature's own criteria still shows.
5. **Checks not shown.** Run every check the review note lists under "Checks not shown". Each one ends closed, or moved to the review note's "Needs you" (a device-only check, or a failure whose fix is the user's call), and none stays open.
6. **Moved checks.** Run `implementing-tasks/scripts/deferred.sh {slug} --final`, which exits 0 only when every moved check has its line and no Open check is unticked.
7. **Backlog.** Grep `Tasks_backlog.md` for open items that link to this feature (`[[Feat_{slug}_…]]`) or carry one of its `screen/` or `area/` tags (`Ref_tag-pool`), and list them beside the criteria they might satisfy. The user names which ones the feature fixed, and the task ticks those in the vault note: `- [x]` moved under `## Done` with `· done {today}`. With no matching items, write "backlog: none linked or tagged".
8. **Close the notes.** Set `status: done` on the feature's spec, planning, implementation and review notes.
9. **Cleanup**, after every check above has re-run and the evidence is quoted: the verify skill's Cleanup, dry run first, with the counts in the log, then delete the feature's `.sim/` files as that section says. No earlier phase runs it, so fixtures and files live until here.

**In an autopilot-all run** (`AUTOPILOT_ALL_RUN` set), the user isn't there to name backlog items: step 7 ticks only the items whose matching criterion passed in full, lists the rest beside the criteria, and descopes none. Step 8 leaves all four notes `in-progress`.

The review session has already updated the `Flow_{area}` note.
