#!/bin/sh
# Builds the demo used for the README pictures in a folder you name: three
# projects that show each kind of icon, nothing of yours.
#   atlas-web  .herdr/icon.svg in the repo           -> the repo's file
#   hello      a GitHub remote (octocat/Hello-World) -> the owner's photo
#   notes      no repo                               -> the letter
# Then add a folder whose rules collect that folder and open the spaces:
#   herdr-app do space.new --name atlas-web --folder "$DIR/atlas-web"   (and so on)
set -eu
DIR=${1:?usage: scripts/demo.sh <empty folder>}
HERE=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$DIR/atlas-web/.herdr" "$DIR/hello" "$DIR/notes"
cp "$HERE/examples/repo-icon.svg" "$DIR/atlas-web/.herdr/icon.svg"
git -C "$DIR/atlas-web" init -q -b feat/search
git -C "$DIR/hello" init -q -b main
git -C "$DIR/hello" remote add origin https://github.com/octocat/Hello-World.git
printf '# notes\n' > "$DIR/notes/README.md"
echo "$DIR"
