---
name: verify-isotes/lessons
description: Which file a lesson from a verify-isotes run goes to, and when a repeated command becomes a script. Read when retro, an implementing agent or maintain-verification-skill places a setback, a measured value or a workaround.
---

# Verify isotes: where a lesson goes

A lesson from a run (a setback, a measured value, a workaround) goes to the first row that fits. When no row fits, ask.

| The lesson is about | It goes to |
|---|---|
| Something a script can check or do | The script in `scripts/`, with a failure message that names the fix. Delete the prose line it replaces. |
| One screen or feature: a selector, a timing, a trap on that path | That feature's `features/<x>.md`, under Gotchas |
| A flow's steps | The flow in `flows/`, and its feature file in the same task |
| idb, coordinates, recordings, pixel measuring | `HEADLESS.md` |
| The Maestro MCP server | `MAESTRO-MCP.md` |
| A script's arguments or output | `HELPERS.md` |
| A new file or folder under `.sim/` | `SIM.md`, as a row with its lifetime |
| Every flow, whatever the screen: the driver, keyboard, writes, Metro | `SKILL.md`, Drive |
| A device, tool or permission rule | `SKILL.md`, Rules |
| A cause that took an investigation | A vault `Debug_` note. The rule it produced links it with `why:` |

The same gotcha in a second feature file moves up to Drive, worded for the class.

A command becomes a script in `scripts/` the second time it is typed by hand with more than one step, or the first time a prose rule about it is broken. The script prints one last line a reader can trust, and exits non-zero with the fix named. Its call goes in `HELPERS.md`, and in `SKILL.md` only when most runs need it.
