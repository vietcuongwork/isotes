#!/bin/bash
# driver.sh <run-dir>: run the stages in <run-dir>/run.json, one headless claude -p each.
# Never reads the vault. Handles continue reruns, one resume after a crash, usage-limit
# retries and hard stops. stop.sh ends it from outside.
set -u
RUN="$(cd "$1" && pwd)"
J="$RUN/run.json"
LOG="$RUN/log"

RETRY_SECS="${AUTOPILOT_ALL_RETRY_SECS:-1800}"
RETRY_MAX="${AUTOPILOT_ALL_RETRY_MAX:-21600}"
# The usage-limit text is matched on the last line of a stage's result. The first real limit
# hit confirms this pattern (spec, Not confirmed); until then it is a guess at the CLI's wording.
LIMIT_PATTERN='usage limit|limit reached|rate limit|hit your .*limit'

# Seconds until the reset a limit message names ("resets 6:10pm (Asia/Saigon)"), plus 2 minutes.
# A message with no clock time (the weekly limit names a date) falls back to RETRY_SECS.
secs_until_reset() {
  local t tz target now
  t=$(sed -nE 's/.*resets ([0-9]{1,2}(:[0-9]{2})?[ap]m).*/\1/p' <<< "$1")
  tz=$(sed -nE 's/.*resets [^(]*\(([^)]+)\).*/\1/p' <<< "$1")
  [ -z "$t" ] && { echo "$RETRY_SECS"; return; }
  [[ "$t" == *:* ]] || t="${t%??}:00${t: -2}"
  target=$(TZ="${tz:-UTC}" date -j -f "%I:%M%p" "$(tr a-z A-Z <<< "$t")" +%s 2> /dev/null) || { echo "$RETRY_SECS"; return; }
  now=$(date +%s)
  [ "$target" -le "$now" ] && target=$((target + 86400))
  echo $((target - now + 120))
}

# upd [jq args...] 'filter': rewrite run.json atomically
upd() {
  local t
  t=$(mktemp "$RUN/.run.XXXXXX") || return 1
  if jq "$@" "$J" > "$t"; then mv "$t" "$J"; else rm -f "$t"; return 1; fi
}
log() { printf '%s\n' "$*" >> "$LOG"; }

names() { # names <from> <to>: stage names from..to (1-based, inclusive), comma-joined
  jq -r --argjson a "$1" --argjson b "$2" \
    '[.stages | to_entries[] | select(.key + 1 >= $a and .key + 1 <= $b) | .value.name] | if length == 0 then "none" else join(", ") end' "$J"
}

# hard_stop <kind> <reason>: keep commits, say what is and isn't done, exit.
# kind: harness (counts against the harness), environment (crash, API or network error),
# or stage (the stage ended itself with stopped: <reason>; the reason says why)
hard_stop() {
  upd --arg k "$1" --arg r "$2" --arg t "$(date -u +%FT%TZ)" \
    '.state="stopped" | .kind=$k | .reason=$r | .ended=$t | .stage_pid=null'
  log "run end stopped ($1): $2"
  log "done: $(names 1 $((n - 1)))"
  log "not done: $(names "$n" "$total")"
  exit 1
}

# run_claude <outfile> <claude args...>: run one claude -p, record stage_pid, set CODE
run_claude() {
  local out="$1"; shift
  # exec inside the subshell, so $! is the claude pid itself
  ( cd "$cwd" && AUTOPILOT_ALL_RUN="$RUN" exec claude "$@" ) \
    < /dev/null > "$out" 2> "${out%.jsonl}.err" &
  local spid=$!
  upd --argjson p "$spid" '.stage_pid=$p'
  wait "$spid"
  CODE=$?
  upd '.stage_pid=null'
}

upd --argjson p "$$" '.pid=$p'
total=$(jq '.stages | length' "$J")
cwd=$(jq -r '.cwd' "$J")
worktree=$(jq -r '.worktree // ""' "$J")
# commits land in the worktree for a worktree run, else in the main checkout
repo="${worktree:-$cwd}"
# the commit the run started from; a stopped run started again keeps the first one
[ -n "$(jq -r '.base // empty' "$J")" ] ||
  upd --arg b "$(git -C "$repo" rev-parse --short HEAD 2> /dev/null)" '.base=$b'

n=$(jq -r '.stage' "$J")
while [ "$n" -le "$total" ]; do
  i=$((n - 1))
  name=$(jq -r ".stages[$i].name" "$J")
  # a stage can't see AUTOPILOT_ALL_RUN without running a command, so say it in the prompt
  prompt="$(jq -r ".stages[$i].prompt" "$J") This is a headless autopilot-all stage and nobody will answer: AUTOPILOT_ALL_RUN is set to $RUN. In an /autopilot phase, read .claude/skills/autopilot/headless.md before anything else and follow it. The last line of your reply must be the stage word alone: done, continue <task>, added <phase> or stopped: <reason>."
  model=$(jq -r ".stages[$i].model" "$J")
  effort=$(jq -r ".stages[$i].effort" "$J")

  # HEAD before the stage's first session, kept across continue reruns of the same stage
  if [ "${head_n:-}" != "$n" ]; then
    head0=$(git -C "$repo" log -1 --format=%h 2> /dev/null)
    head_n=$n
  fi

  upd --argjson n "$n" '.state="running" | .stage=$n'
  log "stage $n $name start"

  flags=(--model "$model" --effort "$effort" --permission-mode auto
         --output-format stream-json --verbose)
  [ -n "$worktree" ] && flags+=(--add-dir "$worktree")

  # one stage session, plus at most one resume and any usage-limit retries
  attempt=0 resumed=0 waited=0
  out="$RUN/stage-$n.jsonl"
  run_claude "$out" -p "$prompt" "${flags[@]}"
  while :; do
    res=$(jq -c 'select(.type=="result")' "$out" 2> /dev/null | tail -1)

    if [ -z "$res" ]; then
      # a killed session sends no result, so its cost is unknown: record the attempt with cost
      # null, and the run's total reads as a floor. It saved no totals, so a resume can't count it twice
      upd --argjson n "$n" --arg name "$name" --argjson x "$CODE" \
          '.history += [{stage:$n, name:$name, word:"killed", cost:null, secs:null, exit:$x}]'
      # killed or crashed: resume the same session once
      sid=$(jq -r 'select(.type=="system" and .subtype=="init") | .session_id' "$out" 2> /dev/null | head -1)
      if [ "$resumed" = 1 ] || [ -z "$sid" ]; then
        hard_stop environment "stage $n $name: no result after resume"
      fi
      resumed=1
      attempt=$((attempt + 1))
      log "stage $n $name resume (exit $CODE)"
      out="$RUN/stage-$n-a$attempt.jsonl"
      run_claude "$out" -p "Continue the stage from where you stopped." --resume "$sid" "${flags[@]}"
      continue
    fi

    cost=$(jq -r '.total_cost_usd // 0' <<< "$res")
    secs=$(jq -r '((.duration_ms // 0) / 1000 | floor)' <<< "$res")
    text=$(jq -r '.result // ""' <<< "$res")
    word=$(awk 'NF { l = $0 } END { print l }' <<< "$text" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
    upd --argjson n "$n" --arg name "$name" --arg w "$word" --argjson c "$cost" \
        --argjson s "$secs" --argjson x "$CODE" \
        '.history += [{stage:$n, name:$name, word:$w, cost:$c, secs:$s, exit:$x}]'
    log "stage $n $name end $word \$$cost ${secs}s"

    case "$word" in
      done | continue\ * | added\ * | stopped:\ *) break ;;
    esac

    # not a stage word: a usage limit is waited out, anything else stops the run
    if grep -qiE "$LIMIT_PATTERN" <<< "$word"; then
      wait_secs=$(secs_until_reset "$word")
      if [ $((waited + wait_secs)) -gt "$RETRY_MAX" ]; then
        upd --arg r "stage $n $name: rerun it" --arg t "$(date -u +%FT%TZ)" \
          '.state="stopped (usage limit)" | .kind="limit" | .reason=$r | .ended=$t | .stage_pid=null'
        log "run end stopped (usage limit): rerun stage $n $name"
        log "done: $(names 1 $((n - 1)))"
        log "not done: $(names "$n" "$total")"
        exit 1
      fi
      log "stage $n $name retry in ${wait_secs}s (usage limit)"
      sleep "$wait_secs"
      waited=$((waited + wait_secs))
      attempt=$((attempt + 1))
      resumed=0
      out="$RUN/stage-$n-a$attempt.jsonl"
      run_claude "$out" -p "$prompt" "${flags[@]}"
      continue
    fi
    if [ "$(jq -r '.is_error // false' <<< "$res")" = true ]; then
      hard_stop environment "stage $n $name: error result: $word"
    fi
    hard_stop harness "stage $n $name: no stage word"
  done

  case "$word" in
    done)
      # a code-phase stage ends on a committed Demo; this driver never pushes
      if [ "$(jq -r ".stages[$i].code // false" "$J")" = true ]; then
        head1=$(git -C "$repo" log -1 --format=%h 2> /dev/null)
        if [ -n "$head1" ] && [ "$head1" != "$head0" ]; then
          log "commit $head1 $name"
        elif [ -n "$(git -C "$repo" status --porcelain 2> /dev/null)" ]; then
          log "park no Demo commit for $name"
        else
          log "no change to commit $name"
        fi
      fi
      upd '.continues=0 | .last_task=null'
      n=$((n + 1))
      upd --argjson n "$n" '.stage=$n'
      ;;
    continue\ *)
      task="${word#continue }"
      upd --arg t "$task" 'if .last_task == $t then .continues += 1 else .continues = 1 | .last_task = $t end'
      c=$(jq -r '.continues' "$J")
      if [ "$c" -ge 3 ]; then hard_stop harness "continue x3 on $task"; fi
      log "stage $n $name continue $task ($c)"
      # the same stage again, in a fresh session
      ;;
    added\ *)
      # the review stage added a phase to the planning note: run it before acceptance, as a
      # code stage on the implement row of the model table (sonnet, medium)
      phase="${word#added }"
      at=$(jq -r '[.stages | to_entries[] | select(.value.name == "acceptance") | .key][0] // empty' "$J")
      if [ -z "$at" ]; then hard_stop harness "stage $n $name added $phase but the run has no acceptance stage"; fi
      # AUTOPILOT_ALL_ADDED_STUB (dry runs only): the inserted stage runs this prompt on haiku, not /autopilot
      if [ -n "${AUTOPILOT_ALL_ADDED_STUB:-}" ]; then
        new=$(jq -n --arg p "$phase" --arg s "$AUTOPILOT_ALL_ADDED_STUB" '{name:$p, prompt:$s, model:"haiku", effort:"low", code:true}')
      else
        new=$(jq -n --arg p "$phase" --arg s "$(jq -r '.slug' "$J")" \
          '{name:$p, prompt:("/autopilot " + $p + " " + $s + " (Feat_" + $s + "_planning)"), model:"sonnet", effort:"medium", code:true}')
      fi
      upd --argjson at "$at" --argjson new "$new" '.stages |= (.[:$at] + [$new] + .[$at:])'
      total=$(jq '.stages | length' "$J")
      log "stage $n $name added phase $phase before acceptance"
      upd '.continues=0 | .last_task=null'
      n=$((n + 1))
      upd --argjson n "$n" '.stage=$n'
      ;;
    stopped:\ *) hard_stop stage "${word#stopped: }" ;;
  esac
done

upd --arg t "$(date -u +%FT%TZ)" '.state="done" | .ended=$t'
log "run end done"
