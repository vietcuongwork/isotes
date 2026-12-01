#!/bin/bash
# status.sh <slug|run-dir>: one line with stage, state, elapsed time and the last log line.
# A slug is looked up in $AUTOPILOT_ALL_DIR (default: .sim/autopilot-all/ of the main checkout).
set -u
ARG="${1:?usage: status.sh <slug|run-dir>}"
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
BASE="${AUTOPILOT_ALL_DIR:-$ROOT/.sim/autopilot-all}"
if [ -d "$ARG" ]; then RUN="$ARG"; else RUN="$BASE/$ARG"; fi
if [ ! -f "$RUN/run.json" ]; then
  echo "no run for $ARG"
  exit 1
fi

jq -r --arg last "$(tail -n 1 "$RUN/log" 2> /dev/null)" '
  (now - (.started | fromdateiso8601) | floor) as $s
  | (.stages | length) as $t
  | ((.stage - 1) | if . >= $t then $t - 1 else . end) as $i
  | "stage \(.stage)/\($t) \(.stages[$i].name) · \(.state) · \($s / 60 | floor)m\($s % 60)s · \($last)"
' "$RUN/run.json"
