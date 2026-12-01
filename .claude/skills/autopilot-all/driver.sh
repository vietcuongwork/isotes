#!/bin/bash
# driver.sh <run-dir>: run the stages in <run-dir>/run.json, one headless claude -p each.
# Never reads the vault. Phase 2 adds resume, retry, continue and stop handling.
set -u
RUN="$(cd "$1" && pwd)"
J="$RUN/run.json"
LOG="$RUN/log"

# upd [jq args...] 'filter': rewrite run.json atomically
upd() {
  local t
  t=$(mktemp "$RUN/.run.XXXXXX") || return 1
  if jq "$@" "$J" > "$t"; then mv "$t" "$J"; else rm -f "$t"; return 1; fi
}
log() { printf '%s\n' "$*" >> "$LOG"; }

stop_run() { # stop_run <reason>
  upd --arg r "$1" '.state="stopped" | .reason=$r | .stage_pid=null'
  log "run end stopped: $1"
  exit 1
}

upd --argjson p "$$" '.pid=$p'
total=$(jq '.stages | length' "$J")
cwd=$(jq -r '.cwd' "$J")
worktree=$(jq -r '.worktree // ""' "$J")

n=$(jq -r '.stage' "$J")
while [ "$n" -le "$total" ]; do
  i=$((n - 1))
  name=$(jq -r ".stages[$i].name" "$J")
  prompt=$(jq -r ".stages[$i].prompt" "$J")
  model=$(jq -r ".stages[$i].model" "$J")
  effort=$(jq -r ".stages[$i].effort" "$J")

  upd --argjson n "$n" '.state="running" | .stage=$n'
  log "stage $n $name start"

  args=(-p "$prompt" --model "$model" --effort "$effort" --permission-mode auto
        --output-format stream-json --verbose)
  [ -n "$worktree" ] && args+=(--add-dir "$worktree")

  # exec inside the subshell, so $! is the claude pid itself
  ( cd "$cwd" && AUTOPILOT_ALL_RUN="$RUN" exec claude "${args[@]}" ) \
    < /dev/null > "$RUN/stage-$n.jsonl" 2> "$RUN/stage-$n.err" &
  spid=$!
  upd --argjson p "$spid" '.stage_pid=$p'
  wait "$spid"
  code=$?
  upd '.stage_pid=null'

  res=$(jq -c 'select(.type=="result")' "$RUN/stage-$n.jsonl" 2> /dev/null | tail -1)
  if [ -z "$res" ]; then
    stop_run "stage $n $name: no result event (exit $code)"
  fi
  cost=$(jq -r '.total_cost_usd // 0' <<< "$res")
  secs=$(jq -r '((.duration_ms // 0) / 1000 | floor)' <<< "$res")
  word=$(jq -r '.result // ""' <<< "$res" | awk 'NF { l = $0 } END { print l }' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')

  upd --argjson n "$n" --arg name "$name" --arg w "$word" --argjson c "$cost" \
      --argjson s "$secs" --argjson x "$code" \
      '.history += [{stage:$n, name:$name, word:$w, cost:$c, secs:$s, exit:$x}]'
  log "stage $n $name end $word \$$cost ${secs}s"

  case "$word" in
    done) ;;
    continue\ *|added\ *|stopped:\ *) stop_run "stage $n $name returned '$word' (handled in Phase 2)" ;;
    *) stop_run "no stage word" ;;
  esac
  n=$((n + 1))
  upd --argjson n "$n" '.stage=$n'
done

upd '.state="done"'
log "run end done"
