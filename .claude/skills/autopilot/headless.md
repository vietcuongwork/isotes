# Autopilot in a run

Read this when the environment variable `AUTOPILOT_ALL_RUN` is set. It means a `/autopilot-all` driver started this session as a headless stage, and nobody is there to answer. Section 2 "Hand back early" changes as follows. Everything else in `autopilot` stands.

## A hand-back becomes a decision or a park

- **Decide.** A choice that is reversible and in scope gets the answer in the planning note's "Autopilot decisions" table, else the option you would recommend. Log it on the task's Q&A line as `Q (decided) … → A …`.
- **Park.** A spec rewording, a frozen target (a Verify line, criterion or test assertion that looks wrong), a backlog tick or a descope is not yours to change. Mark the criterion `pending your call`, leave the Verify line as written, and append a `park <what, task>` line to the run log (`$AUTOPILOT_ALL_RUN/log`). Then go on with the next task.

## A stuck task

- A failing Verify gets 3 fix attempts instead of 2, each reverted if it fails.
- After the third, take a workaround: a code change inside the files the phase names, or the criterion marked not shown with the reason. Log a `workaround` Deviation line on the task and append `workaround <task>: <one line>` to the run log.
- **Stop.** A file the plan doesn't name, a data risk, or a permission denial with no workaround ends the stage with the stage word `stopped: <reason>`. Make no further change.

## Finishing the phase

- Commit the green Demo with the `commit-message` format. Never push, and never open a pull request.
- Skip "fresh session" in Preflight and "the user commits" in Finish. Write no diary entry, because the launching session writes the one entry for the run.
- The run's own simulator may relaunch, reset and run `cleanup.sh` with no question.
- End the reply with the stage word on its own last line: `done`, `continue <task>` or `stopped: <reason>`.
