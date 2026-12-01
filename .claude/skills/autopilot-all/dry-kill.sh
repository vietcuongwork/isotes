#!/bin/bash
# dry-kill.sh <run-dir> <stage> <times>: the dry-run harness for crash scenarios.
# Kills the running stage's claude 5 s after each new stage_pid appears, <times> times.
set -u
RUN="$1" STAGE="$2" TIMES="$3"
J="$RUN/run.json"
prev=""
for _ in $(seq 1 "$TIMES"); do
  for _ in $(seq 1 600); do
    spid=$(jq -r 'select(.state=="running" and .stage=='"$STAGE"') | .stage_pid // empty' "$J" 2> /dev/null)
    [ -n "$spid" ] && [ "$spid" != "$prev" ] && break
    sleep 0.5
  done
  [ -z "${spid:-}" ] && exit 1
  sleep 5
  kill -TERM "$spid" 2> /dev/null && echo "killed $spid" >> "$RUN/kill.log"
  prev="$spid"
done
