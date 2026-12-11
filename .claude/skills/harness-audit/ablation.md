# Ablation eval

Checks whether a piece of the harness still earns its place, by running the same tasks with it and without it. Method from pstack's eval playbook (https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/eval.md).

1. **Write the rules down first.** In the vault's `Ref_harness-audit.md`, before any run: the candidate (the lines removed), the tasks, the checks, and the decision rule. Default rule: delete the candidate when the without-arm passes at least as many checks as the with-arm, over 2 trials each. Don't change the rule after seeing results.
2. **Tasks.** Each task is a file in `tasks/<name>.md`, built from a past setback in a review note's "What planning missed": the prompt as a user would write it (the goal, never that it's a test), the commit to start from, and checks a script can run (`npx tsc --noEmit`, one Jest file, lint, `pnpm plan:check`, a grep). Code-only tasks, no simulator. Before the first eval, build 3 to 5 tasks.
3. **Arms.** With: the harness as it is. Without: the same, with the candidate removed. Each trial runs in a fresh worktree at the task's commit, as `claude -p "<prompt>" --output-format json`, on the model under test. Log the cost of each trial.
4. **Grade** from the checks and from the files the transcript shows were read, never from the agent's own report of what it did.
5. **Record** each arm's pass counts and cost in `Ref_harness-audit.md`, apply the rule from step 1, and delete the worktrees.
