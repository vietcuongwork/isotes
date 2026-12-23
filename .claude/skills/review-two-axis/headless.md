# Review in a run

Read this when the environment variable `AUTOPILOT_ALL_RUN` is set. It means a `/autopilot-all` driver started this session as the review stage, and nobody is there to answer. The decision table in `SKILL.md` step 6 stands; what changes is who applies each decision and what happens to "Needs you".

## Apply every decision yourself

- Make every fix, spec rewording, token and backlog line the table names, with the 3 attempts and the workaround from `autopilot/headless.md` "A stuck task". Log each fix under the implementation note's "Review fixes".
- A fallow finding (`SKILL.md` step 3b) is Fix now in the feature's own files and Backlog outside them.
- A "Fix in acceptance" smell is only listed, not fixed: the acceptance stage applies it.
- A fix that needs real tasks becomes a new phase in the planning note, before acceptance. The stage word is then `added <phase>`.

## Needs you becomes pending

Mark a frozen target, a descope or a check only the user can run `pending your call`, and write it under "Needs you" in full. Never wait for an answer.

## Finishing the stage

- Leave the review note `in-progress`. The launching session opens the handoff diff in Plannotator.
- Leave the note's Run section as the template has it. The launching session fills it at the handoff, once every stage has run.
- End the reply with the stage word on its own last line: `done`, `added <phase>` or `stopped: <reason>`.
