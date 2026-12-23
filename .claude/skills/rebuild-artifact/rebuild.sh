#!/bin/bash
# Build one harness artifact into a publishable folder and check it.
# Usage: rebuild.sh <name> <out-dir>   name: a folder under .claude/artifacts/
set -euo pipefail
name=$1 out=$2
here=$(cd "$(dirname "$0")/../../artifacts" && pwd)
repo=$(cd "$here/../.." && pwd)
case $name in
  verify-isotes-map) build=build3.py ;;
  *) build=build.py ;;
esac
[ -f "$here/$name/$build" ] || { echo "no $name/$build under $here" >&2; exit 2; }
mkdir -p "$out/fonts"
python3 "$here/$name/$build" "$out/index.html"
cp "$repo"/assets/fonts/{Fraunces_72pt-Regular,Fraunces_72pt-Medium,Outfit-Regular,Outfit-Medium,Outfit-SemiBold}.ttf "$out/fonts/"
# node --check misses runtime errors: after a JS change, read the draw function by eye (HOW-TO.md)
python3 -c 'import re,sys; print("\n".join(re.findall(r"<script>(.*?)</script>", open(sys.argv[1]).read(), re.S)))' "$out/index.html" > "$out/page.js"
node --check "$out/page.js"
opens=$(grep -o '<div' "$out/index.html" | wc -l); closes=$(grep -o '</div>' "$out/index.html" | wc -l)
[ "$opens" -eq "$closes" ] || { echo "div mismatch: $opens open, $closes close" >&2; exit 1; }
rm "$out/page.js"
echo "ok $out/index.html ($((opens)) divs)"
