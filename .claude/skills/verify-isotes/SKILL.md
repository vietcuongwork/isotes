---
name: verify-isotes
description: Drive isotes (the Expo iOS trip-expense app) on the working simulator with named Maestro flows, and prove results from isotes.db and the element tree instead of screenshots. Use for a [Live] Verify, to reach a screen before reproducing a bug, or to check a saved trip, expense or split.
---

# Verify isotes

isotes is a mobile app: one dev build (`com.anonymous.isotes`) on this checkout's Stim simulator (`stim-isotes` in the main checkout), loading its JS from the Metro Stim runs for that checkout. `scripts/sim-env.sh` prints the simulator's UDID and the Metro port, which can change after a `stim stop`. A user touches it only through the screen; its state lives in `isotes.db` (SQLite) inside the app's data container. Run every command from the repo root. Features and how to reach each: `features/README.md`. Reference files next to this one: `HEADLESS.md` (idb gestures and visual evidence), `MAESTRO-MCP.md` (the Maestro MCP server), `HELPERS.md` (every script's arguments), `SIM.md` (where a file goes in `.sim/`, and how long it stays) and `LESSONS.md` (which file a lesson from a run goes to).

## Rules

- **Which device.** Test on the working simulator only. A layout that clearly breaks on small screens gets one backlog line. Which checkout: harness.md "Main or worktree".
- **On your own**, during repro or verify: boot the simulator and start its Metro (`stim ios`, `stim revive`), start `caffeinate`, relaunch the app, restart idb's companion, toggle simulator settings. Stop `caffeinate` when the test session ends.
- **Ask first**, any other time: anything that restarts or resets the app (relaunch, Maestro `clearState`, reinstall), because it drops in-memory Zustand drafts. Before a check runs on a device or tool the user wouldn't expect (a temporary simulator, a fresh install, Accessibility Inspector), say in one line which check needs it, because an unexplained device looks like a mistake.
- **Which tool.** Flows first (Drive, Evidence). Gestures with tight timing, visual checks and a look at a failed check go through idb (Drive headless), which works with Device Hub closed, another app in front or the Mac locked; take screenshots only for those. Computer use only for a drag along a curved path, the hardware-keyboard state and Device Hub's own window.
- **Never** unlock the Mac: if computer use reports "display unavailable", stop and ask. Never tap a LogBox warning toast: it opens React Native DevTools and cuts logs off from Metro until a reload.

## Launch

1. Boot the simulator, start Metro and launch the app: `stim ios`. A cached build takes seconds; after a native change it compiles for several minutes, so run that case as a background task. When Stim stopped a lane for being idle, `stim revive` resumes it without building.
2. Keep the Mac awake for the session, as a background task: `caffeinate -di -t 14400` (`-d` keeps the display on, `-i` blocks idle sleep). It exits after 4 h, so a forgotten one can't leak; start another if the session runs longer. Closing the lid on battery still sleeps the Mac, and a sleep mid-run hung a flow and broke every check after it: keep the lid open or the Mac on power during a run.
3. Relaunch the app and mark the log: `scripts/app.sh relaunch` → `ready (~Ns)`. It refuses on a shared simulator and says what to do.

Teardown is under Cleanup.

## Doctor

Run before driving, and whenever anything looks off: `.claude/skills/verify-isotes/scripts/doctor.sh` → `doctor: ok`. It's read-only and safe in any session: it makes no Maestro device call (each one starts a driver). It exits 1 with a reason and a fix when Maestro isn't 2.11.0, Stim isn't 2.3.0, idb isn't installed, Stim has no workspace for this checkout, the simulator isn't booted, isotes isn't installed, another app is open on the simulator, Stim's Metro isn't running, started before the last `pnpm install` or doesn't answer `packager-status:running`, or the native fingerprint differs from the installed build's (`.sim/last-native-build`). It also lists, without failing, background shells a Claude session left running over 12 hours. Never stop what it names without asking the user.

## Smoke test

Before a phase that changes the app: Doctor → `doctor: ok`, `scripts/app.sh mark`, the golden-path flow (Drive) green, then `scripts/app.sh show` with no ERROR lines.

## Drive

Maestro **2.11.0** (`maestro --version`); an upgrade is its own task. `MAESTRO_CLI_NO_ANALYTICS=1` stays set (`~/.zshenv`); never pass `--analyze`.

**One driver per session.** A session drives with the MCP server *or* the CLI, never both. The CLI and the MCP server each install their own XCTest driver and only one survives: a CLI run kills the MCP server's driver until a new session (the desktop app can't reconnect MCP). Need both → MCP steps first, then CLI.

**Whole flow (CLI):** output goes to a fresh `.sim/maestro/<flow>-<time>/` (git-ignored), nothing to `~/.maestro/tests/`; a flow's screenshots land in its `shots/` folder. Maestro options such as `-e` go after the flow file. `flow.sh` exits 2 and names the variable when the flow uses `${NAME}` without `-e NAME=<value>`. Its last line is always `flow.sh: PASS <flow> → <run folder>` or `flow.sh: FAIL (<code>) <flow> → <run folder>`, so read that line rather than Maestro's own tail.

```bash
.claude/skills/verify-isotes/scripts/flow.sh .claude/skills/verify-isotes/flows/golden-path.yaml
```

**Tree read (CLI):** `scripts/tree.sh "<text>"` prints the screen's labels that contain the text, one per line, never the raw tree (~150 KB). Run it after a flow: the session's first CLI call starts Maestro's driver, which brings the iOS home screen forward, so a tree read first reads the home screen.

**Step by step (MCP server `maestro`):** read `MAESTRO-MCP.md` before the first call.

**Each flow reaches its own screen:** every CLI run starts a new driver, which can bring the iOS home screen forward, so a flow that acts on a screen an earlier run opened fails on the home screen. Put the steps that reach the screen and the steps that act on it in one flow, opening it with `stopApp` and `openLink` or `launchApp` (`features/README.md`, Driving conventions).

**Flows that open an existing trip** take its name and id as `-e` variables (`${A}`, `${A_ID}`), looked up at run time with `trip.sh`, because `cleanup.sh` keeps only the newest trip per flow. The baseline-trip rule is in `features/README.md`.

```bash
IFS='|' read -r A_ID A < <(.claude/skills/verify-isotes/scripts/trip.sh "Flow paid-by-split")
.claude/skills/verify-isotes/scripts/flow.sh <flow>.yaml -e A="$A" -e A_ID="$A_ID"
```

**Selectors:** accessibility label, `testID` (`id:`) or visible text, never `point:`. Stable handles and per-feature selectors: `features/`.

**Keyboard:** close it with `pressKey: Enter` (Return, or Search on a search field). `hideKeyboard` taps or swipes outside the keyboard, so it can land on a field, fail with nothing to swipe, or blur a search field, which hides its `Clear text` button.

**Clearing a field:** `eraseText` presses backspace from the cursor (up to 50 by default), and a tap puts the cursor where it lands, so text after that point survives. A tap in the middle of a long name once left "Ana-Featherstonehaugh" saved. Clear it by selecting all first: `longPressOn` the field, `tapOn: "Select All"`, then `eraseText: 1` ([Maestro docs](https://docs.maestro.dev/api-reference/commands/erasetext)).

**After a `console.warn`:** the dev warning toast once swallowed the next tap on a button under it, in four runs, with no log line to explain it (cause unconfirmed). Assert the screen changed after that tap, and tap again only if it didn't. Never tap the toast itself (Rules).

**Writes:** a flow that saves anything creates its own trip, `Flow <flow> <MM-DD HH:mm>`, and never edits or deletes other trips. The flows in `flows/` never delete. A trip seeded by hand follows the same pattern (`Flow <purpose> <MM-DD HH:mm>`); without the stamp, `cleanup.sh` leaves it behind. Saved checks in `.sim/ctr/<slug>/` and their patches follow `features/README.md`, Proof and skip reporting.

**Don't save files while a flow runs:** Metro's fast refresh reloads the app mid-flow (a blue "Refreshing…" banner), and the next step fails on a screen that isn't there.

**Holding a short-lived state:** a flow that asserts a state lasting only while a temporary delay runs (placeholders, a spinner) sets the delay from its steps: count the steps up to the last assert on that state, multiply by about 1.7 s, and double it when an animation runs on screen. A guessed 3000 ms failed three flows in a row. A tap on a screen with a running spinner waits about 4 s to settle, and `waitToSettleTimeoutMs` doesn't shorten that wait, so a race widened by a delay patch needs a delay of 10 s or more. Measured values per screen are in `features/`.

## Drive headless

Gestures with tight timing, visual checks and a look at a failed check go through idb. Read `HEADLESS.md` before the first idb or `ios-simulator` MCP call: it has the `idb connect` step, the coordinate scale, and why taps go one call at a time.

## Evidence

Prove the real user path: the action and the state it leaves, not just the last screen.

- **Database** (side effects): `scripts/db.sh` (`HELPERS.md`). Two runs in one minute share a trip name, so pick the newest by `created_at`.
- **Screen:** one value from `tree.sh`, or the flow's own `assertVisible` lines in its run output. Assert a value only the item under test has, such as its trip name; a total that two trips share doesn't prove which one opened.
- **Roles and traits** (button, header, selected): Maestro's iOS tree has labels and bounds only, so read them with `scripts/traits.sh "<label regex>"` (idb), after a flow has reached the screen. Quote its line, e.g. `Expenses, tab, 1 of 3 | - | Selected`. An empty trait list prints `(none)`. Two elements with one label (the drawer's X and scrim) differ by testID. Accessibility Inspector is only for a trait idb doesn't report.
- **Focus:** Maestro's `focused` attribute is always `false` on iOS, even mid-typing. Read focus from `traits.sh`: a focused field lists `IsEditing` (`Search trips | - | TextEntry, IsEditing, TextOperationsAvailable`).
- **Logs:** `scripts/app.sh mark` before, `scripts/app.sh show` after → list new WARN/ERROR lines, or "none". Mark after the last `src/` edit, not before it: Metro rebuilds on each save, so a file changed in several edits can log errors from a half-written version (a name declared twice) and fail the next flow once. If `tsc` is clean, mark and re-run that flow before treating it as a failure.
- **Timing and pixels** (a flash while loading, glyph widths, a fade, a flow's own `takeScreenshot`, a look-unchanged comparison): `HEADLESS.md` "Visual evidence".
- **Text attributes** (a placeholder drawn low, clipped or narrow): `scripts/label-read.sh "<placeholder regex>"` (`HELPERS.md`).
- **Screenshots** only for a visual check (layout, color, spacing) or a failed check. A failed flow leaves exactly one in its run folder (`find .sim/maestro/<run> -name '*.png'`); read that one, nothing else.

Quote the values (rows, tree lines, log result) in the task's log in the vault's implementation note. That note is where evidence lives; run folders are scratch. Anything a check writes outside its run folder (a recording, a screenshot set, a comparison) goes in `.sim/scratch/<slug>/` (`SIM.md`).

## Cleanup

- `flow.sh` deletes a passing run's `device-simulator.log` (about 10 MB of each run's 11), cuts a failed run's to its `isotes` lines, and deletes run folders and summary files older than 7 days, keeping `.sim/maestro/home/`. Once findings are quoted in the vault, delete that run's folder sooner: `rm -rf .sim/maestro/<flow>-<time>`.
- Flow runs and tree reads write nothing to `~/.maestro/tests/`, but each MCP driver start (an `xctest_runner_*.log`) and each `maestro list-devices` does: delete the `~/.maestro/tests/<time>/` folders this session created (`ls -lt ~/.maestro/tests | head`).
- Stop only what this session started, by its background task or PID, such as `caffeinate`. Stim's Metro and simulator stay up between sessions; run `stim stop` only when the user asks, because it shuts the simulator down and frees the Metro port. Never kill by process name; never stop another project's Metro.
- Run `scripts/cleanup.sh` once, at the end of the work that needs the trips, once the evidence is quoted in the vault: the feature's acceptance task (autopilot and companion mode alike), or the last task of a `Fix_` note or a Small bug's fix. It deletes flow trips, keeping the newest per flow and the baseline trip, and the user's own trips never match the flow-name pattern. A phase Demo or a mid-feature session doesn't run it, because later phases re-use those trips. Right after it, delete the work's files the same way: `rm -rf .sim/scratch/<slug> .sim/frames/*`, then `rm -f .sim/review/<slug>-*`. The run needs no extra go from the user.
