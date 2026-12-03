# Raising the reproduction rate

Read from `LOOP.md` "Non-deterministic bugs", once a loop exists but goes red only some of the time. A 50% bug is debuggable; a 1% bug isn't. Count failures over N runs (37/100) and use that count as the loop's signal. Each technique below is one change to the system: tag it `[DEBUG-…]` so Phase 6 removes it, and check the perturbed failure is the one the user saw (`LOOP.md` "Confirm"), because a perturbation can create a different bug.

## Timing

- **Widen the window.** Put `await new Promise(r => setTimeout(r, 500))` between the two steps the hypothesis says race (a DB call resolving and the store updating). Its prediction says where.
- **Block the JS thread.** `const end = Date.now() + 300; while (Date.now() < end) {}` delays timers and queues native events (gesture end, layout) as a slow phone does.
- **Slow the animations.** Simulator Debug menu, Slow Animations: animation callbacks land after state they normally beat.
- **Squeeze the window.** Remove a delay or debounce, or resolve a mock at once, to force the opposite order.
- **Logging moves timing.** A `console.log` can hide a race. For timing bugs, push events to an array and print it once; the Phase 4 `t=` field sorts them.

## Order

- **Fake timers.** `jest.useFakeTimers()` with `jest.advanceTimersByTime()` steps through timer order exactly.
- **Test-file order.** A custom Jest `testSequencer` runs two files in each order; an order-dependent failure becomes 100% one way and 0% the other (the better-sqlite3 cross-file `instanceof` bug). Within a file: `--randomize --seed <n>`.

## Input and data

- **Rapid input.** Double and parallel taps through idb with no wait; a swipe mid-animation; Back during a save.
- **Big data.** About 1,000 expenses widen every query and render window by themselves.
- **Edge data.** Empty, one item, a 100+ character name, Unicode.

## Faults

- Make a dependency fail on purpose: a DB call that throws (kept as a `.patch` in `.sim/ctr/<slug>/`), stale or empty data, a promise that never resolves. It shows whether cleanup (guards reset, dialogs close) holds.

## Environment state

- Cold start against warm start; fresh install against an upgraded `isotes.db`; background and foreground; Simulator, Debug, Simulate Memory Warning; a Release build against dev (dev is slower, so some races only show in Release).

## A known-good version

When the bug is new, find a version without it: `git stash` for uncommitted work, `git worktree add <dir> <commit>` for a commit (leaves the tree alone; JS-only bugs). Many commits: `git bisect run <loop command>`. One big diff: apply half its hunks (`git stash push -p`) and halve again.
- The diff points at the trigger, not always the cause: a new test file exposed an `instanceof` check that was already wrong. Confirm the mechanism (Phase 0 step 3) before it goes on record.
- Run both versions on the same `isotes.db`, and check `pnpm-lock.yaml` and native changes too.
- Never stash in the main checkout during a `Branch: main` autopilot-all run.
