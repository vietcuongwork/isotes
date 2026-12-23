#!/usr/bin/env bash
# Re-runs a feature's check flows in .sim/ctr/<slug>/, in name order, one flow.sh call each.
# setup.yaml in the folder runs first and creates the folder's own trip and people.
# A check flow's header names its trip and any temporary code:
#   # Trip: <trip name prefix, no date stamp>     e.g. # Trip: Flow ctr-person-detail
#   # Needs: <name>.patch                          a patch in the same folder, applied for that flow only
# Flows with a Needs line are skipped unless --with-temp. why: an acceptance re-run once ran a
# delay-dependent flow without its delay; its pass proved nothing and deleted a fixture person
# ([[Feat_person-detail_implementation]] T24).
# Usage: rerun-checks.sh <slug> [--with-temp]
# Prints one line per flow and writes the same lines to .sim/maestro/checks-<slug>-<time>.txt.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 2
here=.claude/skills/verify-isotes/scripts

[ $# -ge 1 ] || { echo 'usage: rerun-checks.sh <slug> [--with-temp]' >&2; exit 2; }
dir=.sim/ctr/$1
with_temp=${2:-}
[ -d "$dir" ] || { echo "rerun-checks.sh: no folder $dir" >&2; exit 2; }
summary=.sim/maestro/checks-$1-$(date +%m%d-%H%M%S).txt
mkdir -p .sim/maestro

say() { echo "$1" | tee -a "$summary"; }
# macOS has no timeout(1); a hung flow once held a loop for 25 minutes
# The flow runs in its own process group, so a timeout also stops Maestro's java and its
# xcodebuild driver; killing only flow.sh once left a second driver fighting every later run
run_flow() {
  perl -e '
    my $secs = shift;
    my $pid = fork // die "fork: $!";
    if (!$pid) { setpgrp(0, 0); exec @ARGV or exit 127; }
    $SIG{ALRM} = sub { kill "TERM", -$pid; sleep 3; kill "KILL", -$pid; exit 142; };
    alarm $secs;
    waitpid($pid, 0);
    exit($? >> 8);
  ' 600 "$here/flow.sh" "$@" >/dev/null 2>&1
}

# Header values are read verbatim, so a note after one breaks the lookup
# (why: [[Feat_insights-share-image_review]] Retro proposal 1)
bad=0
for f in "$dir"/*.yaml; do
  needs=$(sed -n 's/^# Needs: //p' "$f" | head -1)
  [ -z "$needs" ] && continue
  if [[ ! "$needs" =~ ^[A-Za-z0-9._-]+\.patch$ ]] || [ ! -f "$dir/$needs" ]; then
    say "BAD HEADER $(basename "$f"): '# Needs: $needs' is not one .patch file in $dir. Why: rerun-checks.sh applies it with git apply. Fix: name the patch alone, and move notes to a plain '# ' line (a fixture goes on '# Fixture:')."
    bad=1
  fi
done
[ "$bad" = 0 ] || exit 2

if [ -f "$dir/setup.yaml" ]; then
  run_flow "$dir/setup.yaml" || { say "FAIL setup (stopping)"; exit 1; }
  say "PASS setup"
fi

patched=''
reverse() { [ -n "$patched" ] && git apply -R "$patched" && patched=''; }
trap reverse EXIT

for f in "$dir"/*.yaml; do
  name=$(basename "$f" .yaml)
  [ "$name" = setup ] && continue

  args=()
  prefix=$(sed -n 's/^# Trip: //p' "$f" | head -1)
  if [ -n "$prefix" ]; then
    IFS='|' read -r A_ID A < <("$here/trip.sh" "$prefix") || { say "FAIL $name: no trip '$prefix'. '# Trip:' takes a bare trip-name prefix; move any note to a plain '# ' line."; continue; }
    args=(-e A="$A" -e A_ID="$A_ID")
  fi

  patch=$(sed -n 's/^# Needs: //p' "$f" | head -1)
  if [ -n "$patch" ]; then
    [ "$with_temp" = --with-temp ] || { say "SKIP $name: needs $patch (--with-temp)"; continue; }
    before=$(git diff -- src | git hash-object --stdin)
    git apply "$dir/$patch" || { say "SKIP $name: $patch no longer applies"; continue; }
    patched=$dir/$patch
    sleep 3 # Metro picks up the edit before the flow's cold start
  fi

  if run_flow "$f" ${args[@]+"${args[@]}"}; then say "PASS $name"; else say "FAIL $name"; fi

  if [ -n "$patch" ]; then
    reverse
    [ "$(git diff -- src | git hash-object --stdin)" = "$before" ] ||
      { say "STOP: src differs after reversing $patch"; exit 3; }
  fi
done
echo "rerun-checks.sh: summary → $summary"
