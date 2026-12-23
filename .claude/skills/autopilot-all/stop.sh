#!/bin/bash
# stop.sh <slug|run-dir>: end the stage session and the driver, leave state "stopped (user)".
# The driver goes first so it can't react to the dead stage (resume, retry) or rewrite run.json.
set -u
ARG="${1:?usage: stop.sh <slug|run-dir>}"
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
BASE="${AUTOPILOT_ALL_DIR:-$ROOT/.sim/autopilot-all}"
if [ -d "$ARG" ]; then RUN="$(cd "$ARG" && pwd)"; else RUN="$BASE/$ARG"; fi
J="$RUN/run.json"
if [ ! -f "$J" ]; then
  echo "no run for $ARG"
  exit 1
fi

state=$(jq -r '.state' "$J")
case "$state" in
  done | stopped*) echo "run is already $state"; exit 0 ;;
esac

pid=$(jq -r '.pid // empty' "$J")
spid=$(jq -r '.stage_pid // empty' "$J")
[ -n "$pid" ] && kill -TERM "$pid" 2> /dev/null
[ -n "$spid" ] && kill -TERM "$spid" 2> /dev/null

# wait up to 5 s for both to go, then force
for _ in $(seq 1 50); do
  alive=0
  for p in $pid $spid; do kill -0 "$p" 2> /dev/null && alive=1; done
  [ "$alive" = 0 ] && break
  sleep 0.1
done
for p in $pid $spid; do kill -KILL "$p" 2> /dev/null; done

t=$(mktemp "$RUN/.run.XXXXXX")
jq --arg t "$(date -u +%FT%TZ)" '.state="stopped (user)" | .kind="user" | .reason="user" | .ended=$t | .stage_pid=null' "$J" > "$t" && mv "$t" "$J"
echo "run end stopped (user)" >> "$RUN/log"
echo "stopped (user)"
