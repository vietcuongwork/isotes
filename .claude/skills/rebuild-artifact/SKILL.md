---
name: rebuild-artifact
description: Rebuild a harness artifact from its generator and republish it to the same link.
disable-model-invocation: true
---

# Rebuild a harness artifact

`/rebuild-artifact <name>`, where name is a folder in `.claude/artifacts/`. The generators read skills and scripts at build time, so a rebuild is how a page catches up with an edit.

| Name | Link |
|---|---|
| autopilot-map | https://claude.ai/artifact/UamDVzGwsgLkaz11CUQA3F |
| harness-health | https://claude.ai/artifact/21aMVcaFuqvXEr76zhtCXr |
| verify-isotes-map | https://claude.ai/artifact/VEBiv9jhNtMe9piJVt9ZvJ |

A folder with no row is a new artifact: follow `.claude/artifacts/HOW-TO.md`, then add its row.

## Steps

1. **Build.** Run `rebuild.sh <name> <scratchpad>/<name>`. Done when it prints `ok`. For `autopilot-map` it also prints each step's principles and the skill section they came from; check each against that section's Principles line. On a failure, stop and report the script's message.
2. **Publish.** `get_artifact` on the link for its version and read mode, then `list_files`, then `publish_files` with the slug, `base_version`, `shared_live` when the read mode isn't `owner`, and `index.html` plus every file in `fonts/`, at the paths `list_files` showed.
3. **Open.** Run `open <link>` and give the link in the reply. Chrome (claude-in-chrome) is the only way for Claude to see the page; without it, say the page is unchecked.
