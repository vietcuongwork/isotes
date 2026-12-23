#!/bin/bash
# wait.sh <run-dir>: wait for a run to end, then say how it ended.
# Exit 0: every stage ended done and nothing was parked. 1: stopped, or the driver died.
# 2: done, but a park or workaround line needs the user.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
state() { jq -r '.state' "$1/run.json"; }
ended() { case "$(state "$1")" in done | stopped*) return 0 ;; esac; return 1; }

until ended "$1"; do
  line=$("$HERE/status.sh" "$1")
  # ended again: the driver may finish between status.sh's two reads
  if [[ $line == *"driver gone"* ]] && ! ended "$1"; then echo "$line"; exit 1; fi
  sleep 5
done
state "$1"
[ "$(state "$1")" = done ] || { jq -r '.reason' "$1/run.json"; exit 1; }
grep -E '^(park|workaround) ' "$1/log" && exit 2
exit 0
