---
name: verify-isotes/helpers
description: Arguments and output of every verify-isotes script, and the hand steps for deleting single test rows. Read when a script's call isn't shown in SKILL.md.
---

# Verify isotes: helpers

"Above" and section names (Doctor, Drive, Cleanup) refer to `SKILL.md`.

- `scripts/doctor.sh` — Doctor, above.
- `scripts/sim-env.sh` — this checkout's `SIM`, `SIM_STATE`, `METRO_PORT`, `METRO_RUNNING`, `SUPERVISOR_STARTED` and `SIM_LOG_DIR`, from `stim status --json`. Stops with a message when Stim doesn't know the folder or the simulator isn't booted. Scripts source it. The Bash tool runs zsh, whose read-only `status` breaks sourcing, so read a value there with `sim-env.sh | sed -n 's/^SIM=//p'`.
- `scripts/flow.sh <flow.yaml> [options]` — Whole flow, above. Retries once, after `simctl launch`, when a failed run started with another app in front (the runner log's first `Detected running apps`). Deletes a passing run's `device-simulator.log` and run folders older than 7 days (not `home/`).
- `scripts/db.sh "<sql>"` — one read-only `sqlite3` query on `isotes.db`; looks the container up on every call (its folder changes per install). Newest golden-path trip's splits:

  ```bash
  .claude/skills/verify-isotes/scripts/db.sh "SELECT m.name, s.individual_amount FROM expense_splits s JOIN expenses e ON e.id = s.expense_id JOIN members m ON m.id = s.member_id WHERE e.trip_id = (SELECT id FROM trips WHERE name LIKE 'Flow golden-path %' ORDER BY created_at DESC LIMIT 1) ORDER BY m.name"
  ```

- `scripts/trip.sh "<name prefix>"` — the newest trip whose name starts with the prefix, as `id|name`; exits 1 when none matches. For a flow's `-e` variables (Drive).
- `scripts/rerun-checks.sh <slug> [--with-temp]` — re-runs `.sim/ctr/<slug>/`: `setup.yaml` first, then each check on the trip its `# Trip:` header names, under a 10-minute alarm per flow. A check with `# Needs: <name>.patch` is skipped without `--with-temp`; with it, the patch goes in for that check only, and the run stops if `src` differs after the patch is reversed. Prints one PASS/SKIP/FAIL line per flow and the summary file's path (`features/README.md`, Proof and skip reporting). Run it in the background; it can take as long as the folder's flows together.
- `scripts/traits.sh "<label regex>"` — `label | testID | traits` for each matching element, read with `idb ui describe-all`; drops idb's blanket `Scrollable`. Needs `brew install facebook/fb/idb`.
- `scripts/label-read.sh ["<placeholder regex>"]` — `text | frame | size | kern | lineHeight | lineBreakMode` for each text field placeholder label on screen, in one lldb attach to this simulator's app. A stored `kern -0.5` or `lineHeight 32/32` is the trip name's style left on a recycled view (why: [[Learn_react-native_textinput-recycled-style]]). Run it on a settled screen only.
- `scripts/cleanup.sh [--dry-run]` — deletes flow trips (Cleanup, above). It stops the app, backs up `isotes.db` to `.sim/backup/`, deletes in one transaction, prints before and after counts and a restore command, then runs `app.sh relaunch`. `--dry-run` prints per-flow counts only.
- Deleting single test rows (a name a check added to a flow trip): no script, since `db.sh` is read-only. Follow `cleanup.sh`'s steps by hand: check that no expense or split references the rows, `xcrun simctl terminate` the app, copy `isotes.db` and its `-wal`/`-shm` to `.sim/backup/`, run `sqlite3 "$db" "BEGIN; DELETE … WHERE id IN (…); SELECT changes(); COMMIT;"` by id, then `app.sh relaunch`. Quote the backup path in the vault log (why: rows were deleted by hand twice during one feature's checks, with no written steps).
- `scripts/fresh.sh [--shutdown]` — erases the spare simulator `isotes-fresh` (created on first use), installs the working simulator's build and prints its UDID; `--shutdown` stops it. One simulator, so the Claude app asks for device consent only once.
- `scripts/build.sh` — builds the dev build or restores it from Stim's cache, then installs and launches it (`stim ios`, log in `.sim/build/`), then writes its native fingerprint to `.sim/last-native-build`; `scripts/fingerprint.sh` prints the current one. Doctor fails when they differ. Stim's own fingerprint is a different hash.
- `scripts/pixels.sh columns|luma|rgb <file> <x> <y> <w> <h>` — region in points (`PIXELS_SCALE=2` on a 2x device). `columns` prints a screenshot's ink column runs (two amounts with the decimal point in the same run are tabular); `luma` prints a recording's mean luma at each change (a fade's start, end and values); `rgb` prints a screenshot's mean colour as `R G B` (a pulse's opacity, a fill against its token).
- `scripts/app.sh relaunch | mark | show` — relaunches the app and waits for its `[lifecycle] ready` line (refuses when another app is open, unless `FORCE=1`); `mark` records the newest Metro log line's time in `.sim/app-mark.txt`; `show` prints the WARN and ERROR lines since the mark, or `none`.
- `scripts/tree.sh "<text>"` — the screen's labels containing the text, one per line, from one `maestro hierarchy` (its Java home in `.sim/maestro/home/`); exits 1 when none matches.
- `node scripts/shotdiff.mjs <baseline-dir> <new-dir>` — compares same-named screenshots below the status bar; prints each file's differing pixels and box, a caret-sized box counts as clean; exit 1 if any file isn't clean. `SHOTDIFF_IGNORE=x0,y0,x1,y1` (px at 3x) skips one box.
- `flows/<flow>.yaml` — one per mapped feature; run with the Drive command.
