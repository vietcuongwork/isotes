#!/bin/bash
# start.sh <run-dir>: start driver.sh detached, then hold caffeinate for as long as it runs.
set -eu
RUN="$(cd "$1" && pwd)"
HERE="$(cd "$(dirname "$0")" && pwd)"

touch "$RUN/log"
# setsid first, so closing the launching session's process group can't reach the driver
nohup perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV' "$HERE/driver.sh" "$RUN" \
  > "$RUN/driver.out" 2>&1 &
pid=$!
# caffeinate exits when the driver does, so it can't be left running
nohup perl -MPOSIX -e 'POSIX::setsid(); exec @ARGV' caffeinate -dims -w "$pid" \
  > /dev/null 2>&1 &

# the driver writes its own pid into run.json; wait for it
for _ in $(seq 1 50); do
  [ "$(jq -r '.pid // empty' "$RUN/run.json")" = "$pid" ] && break
  sleep 0.1
done
echo "driver pid $pid"
