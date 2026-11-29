#!/bin/sh
# The demo shown in the README and the video: three projects, one folder,
# nothing of yours.
#   atlas-web  .herdr/icon.svg in the repo           -> the repo's file
#   hello      a GitHub remote (octocat/Hello-World) -> the owner's photo
#   notes      no repo                               -> the letter
#
#   scripts/demo.sh up <empty folder>     build the projects, add the "Example"
#                                         folder, open the three spaces
#   scripts/demo.sh down <same folder>    close the spaces, take the folder out
#
# Herdr keeps one folders file per machine, so "up" adds a folder to yours
# (after a backup next to the demo) and "down" removes only that folder.
# For a machine with no folders of yours, run it in a VM.
set -eu
cmd=${1:?usage: scripts/demo.sh up|down <folder>}
DIR=${2:?usage: scripts/demo.sh up|down <folder>}
HERE=$(cd "$(dirname "$0")/.." && pwd)
FILE="$HOME/.config/herdr-space-folders.json"
ICONS="${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/spacebar/icons"
NAMES="atlas-web hello notes"

folder() { # add|remove the Example folder, keeping everything else
  python3 - "$1" "$FILE" "$DIR" <<'EOF'
import json, os, sys, time
op, path, demo = sys.argv[1:4]
d = json.load(open(path)) if os.path.exists(path) else {"list": [], "of": {}}
d["list"] = [f for f in d.get("list", []) if f.get("id") != "fexample"]
if op == "add":
    d["list"].insert(0, {"id": "fexample", "name": "Example", "folded": False, "path": demo, "match": demo,
                         "icon": "mods/spacebar/icons/folder-icon.svg", "iconDark": "mods/spacebar/icons/folder-icon-dark.svg",
                         "iconSpaces": False, "color": None})
d["of"] = {k: v for k, v in d.get("of", {}).items() if v != "fexample"}
d["at"] = int(time.time() * 1000)
tmp = path + ".tmp"; open(tmp, "w").write(json.dumps(d) + "\n"); os.replace(tmp, path)
EOF
}

case $cmd in
up)
  mkdir -p "$DIR/atlas-web/.herdr" "$DIR/hello" "$DIR/notes" "$ICONS"
  cp "$HERE/examples/repo-icon.svg" "$DIR/atlas-web/.herdr/icon.svg"
  cp "$HERE/examples/folder-icon.svg" "$HERE/examples/folder-icon-dark.svg" "$ICONS/"
  [ -d "$DIR/atlas-web/.git" ] || git -C "$DIR/atlas-web" init -q -b feat/search
  [ -d "$DIR/hello/.git" ] || { git -C "$DIR/hello" init -q -b main; git -C "$DIR/hello" remote add origin https://github.com/octocat/Hello-World.git; }
  printf '# notes\n' > "$DIR/notes/README.md"
  [ -f "$FILE" ] && cp "$FILE" "$DIR/folders.backup.json"
  folder add
  for n in $NAMES; do herdr-app do space.new --name "$n" --folder "$DIR/$n" >/dev/null; done
  echo "demo up in $DIR (backup: $DIR/folders.backup.json)"
  ;;
down)
  herdr-app ls 2>/dev/null | python3 -c '
import json, sys
dir = sys.argv[1]
def walk(x):
    if isinstance(x, dict):
        if str(x.get("folder", "")).startswith(dir) and str(x.get("id", "")).startswith("sp"): print(x["id"])
        for v in x.values(): walk(v)
    elif isinstance(x, list):
        for v in x: walk(v)
walk(json.load(sys.stdin))' "$DIR" | sort -u | while read -r id; do
    herdr-app do space.close --id "$id" --confirmed true >/dev/null
  done
  folder remove
  echo "demo down"
  ;;
*) echo "usage: scripts/demo.sh up|down <folder>" >&2; exit 2 ;;
esac
