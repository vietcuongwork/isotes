#!/usr/bin/env bash
# app.sh relaunch | mark | show: relaunch isotes and wait for its ready line; mark the Metro log; show WARN and ERROR lines since the mark.
# The mark lives in .sim/app-mark.txt.
. "$(dirname "$0")/sim-env.sh"
cd "$(git rev-parse --show-toplevel)" || exit 1
mkdir -p .sim
# A stopped Metro makes `show` print nothing: say so instead of a false "none"
metro_alive() { [ "$METRO_RUNNING" = true ] && return; echo "!! Stim's Metro for this checkout isn't running: no app logs will arrive"; return 1; }
# The sim may be in use for something else: relaunch refuses unless FORCE=1
shared_sim() {
  local other=$(xcrun simctl spawn $SIM launchctl list 2>/dev/null | grep -o 'UIKitApplication:[^[]*' | cut -d: -f2 | grep -v -e '^com\.apple\.' -e '^com\.anonymous\.isotes$' | head -3 | tr '\n' ' ')
  [ -n "$other" ] && echo "!! other apps running on the sim: $other. Why: relaunching isotes takes over the screen someone may be using. Fix: ask the user, then rerun with FORCE=1." && return 0
  return 1
}
# A mark is the newest Metro record's timestamp, or 0 when the log is empty.
set_mark() { ts=$(stim logs --source metro --tail 1 --json 2>/dev/null | jq -r .ts); echo "${ts:-0}" > .sim/app-mark.txt; }
new_lines() { stim logs --source metro --json 2>/dev/null | jq -r --argjson m "$(cat .sim/app-mark.txt)" 'select(.ts > $m) | .msg' | sed 's/\x1b\[[0-9;]*m//g'; }
case $1 in
  relaunch)
    [ -z "$FORCE" ] && shared_sim && exit 1
    metro_alive
    set_mark
    xcrun simctl terminate $SIM com.anonymous.isotes; xcrun simctl launch $SIM com.anonymous.isotes >/dev/null
    for i in {1..30}; do new_lines | grep -q "\[lifecycle\] ready" && break; sleep 0.5; done
    new_lines | grep -q "\[lifecycle\] ready" && echo "ready (~$((i / 2))s)" \
      || echo "!! no [lifecycle] ready in about 20s: boot or migration failure, or logs not reaching Metro"
    new_lines | grep -E "ERROR" | cut -c6-160
    set_mark;;
  mark) set_mark;;
  show) sleep 1; metro_alive && { out=$(new_lines | grep -E "LOG|WARN|ERROR" | grep -vE "root (start|end)Capture|caretHidden render|onblur run|\[lifecycle\] ready" | cut -c6-160); echo "${out:-none}"; }; set_mark;;
  *) echo "usage: app.sh relaunch | mark | show"; exit 1;;
esac
