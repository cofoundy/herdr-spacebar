#!/bin/sh
# The demo shown in the README and the video: three folders, ten projects,
# nothing of yours. Every icon below is found by the mod, none is picked by hand.
#
#   Acme Inc   (a company; its mark is the folder icon, shown on its spaces)
#     acme-web       public/favicon.svg             -> the repo's favicon
#     acme-api       nothing                        -> the company's mark
#     acme-infra     nothing                        -> the company's mark
#   Freelance  (one repo per client)
#     bakery-shop    public/favicon.svg             -> the client's favicon
#     dental-clinic  .herdr/icon.svg                -> the repo's icon
#     yoga-studio    static/favicon.svg             -> the client's favicon
#   Personal
#     blog           public/favicon.svg             -> its favicon
#     garden         .herdr/icon.svg                -> the repo's icon
#     hello-world    remote octocat/Hello-World     -> the owner's GitHub photo
#     dotfiles       nothing                        -> the letter
#
#   scripts/demo.sh up <empty folder>     build the projects, add the three
#                                         folders, open the ten spaces
#   scripts/demo.sh loose <same folder>   take the folders out and show letters
#                                         (the "before" take); "up" again undoes it
#   scripts/demo.sh down <same folder>    close the spaces, take the folders out
#
# Herdr keeps one folders file per machine, so "up" adds folders to yours
# (after a backup next to the demo) and "down" removes only those.
# For a machine with no folders of yours, run it in a VM.
set -eu
cmd=${1:?usage: scripts/demo.sh up|loose|down <folder>}
DIR=${2:?usage: scripts/demo.sh up|loose|down <folder>}
HERE=$(cd "$(dirname "$0")/.." && pwd)
FILE="$HOME/.config/herdr-space-folders.json"
MOD="${HERDR_APP_HOME:-$HOME/.config/herdr-app}/mods/spacebar"
U="$HERE/examples/uses"
NAMES="acme-web acme-api acme-infra bakery-shop dental-clinic yoga-studio blog garden hello-world dotfiles"

folders() { # add|remove the demo folders, keeping everything else
  python3 - "$1" "$FILE" "$DIR" <<'PY'
import json, os, sys, time
op, path, demo = sys.argv[1:4]
d = json.load(open(path)) if os.path.exists(path) else {"list": [], "of": {}}
ours = {"fdemo-acme", "fdemo-free", "fdemo-life", "fexample"}
d["list"] = [f for f in d.get("list", []) if f.get("id") not in ours]
def folder(id, name, match, **kw):
    return {"id": id, "name": name, "folded": False, "path": demo, "match": match, "icon": None, "iconDark": None,
            "iconSpaces": False, "color": None, **kw}
if op == "add":
    d["list"][0:0] = [
        folder("fdemo-acme", "Acme Inc", f"{demo}/acme-*", icon="mods/spacebar/icons/acme.svg",
               iconDark="mods/spacebar/icons/acme-dark.svg", iconSpaces=True),
        folder("fdemo-free", "Freelance", ",".join(f"{demo}/{n}" for n in ("bakery-shop", "dental-clinic", "yoga-studio")), color="ansi3"),
        folder("fdemo-life", "Personal", ",".join(f"{demo}/{n}" for n in ("blog", "garden", "hello-world", "dotfiles")), color="ansi6"),
    ]
d["of"] = {k: v for k, v in d.get("of", {}).items() if v not in ours}
d["at"] = int(time.time() * 1000)
tmp = path + ".tmp"; open(tmp, "w").write(json.dumps(d) + "\n"); os.replace(tmp, path)
PY
}

letters() { # on|off: the "before" take shows Herdr's letters
  if [ "$1" = on ]; then
    python3 -c 'import json,sys; print(json.dumps({n: False for n in sys.argv[1:]}))' $NAMES > "$MOD/icons.json"
  else rm -f "$MOD/icons.json"; fi
}

project() { # name, icon file in examples/uses or "", where it goes in the repo
  mkdir -p "$DIR/$1"
  [ -d "$DIR/$1/.git" ] || git -C "$DIR/$1" init -q -b "${4:-main}"
  [ -n "$2" ] && { mkdir -p "$DIR/$1/$(dirname "$3")"; cp "$U/$2" "$DIR/$1/$3"; }
  printf '# %s\n' "$1" > "$DIR/$1/README.md"
}

case $cmd in
up)
  mkdir -p "$MOD/icons"
  cp "$U/acme.svg" "$U/acme-dark.svg" "$MOD/icons/"
  project acme-web acme-web.svg public/favicon.svg feat/checkout
  project acme-api "" ""
  project acme-infra "" ""
  project bakery-shop bakery.svg public/favicon.svg
  project dental-clinic dental.svg .herdr/icon.svg
  project yoga-studio yoga.svg static/favicon.svg
  project blog blog.svg public/favicon.svg
  project garden garden.svg .herdr/icon.svg
  project hello-world "" ""
  git -C "$DIR/hello-world" remote get-url origin >/dev/null 2>&1 || git -C "$DIR/hello-world" remote add origin https://github.com/octocat/Hello-World.git
  project dotfiles "" ""
  [ -f "$DIR/folders.backup.json" ] || { [ -f "$FILE" ] && cp "$FILE" "$DIR/folders.backup.json"; }
  letters off
  folders add
  open=$(herdr-app ls 2>/dev/null || true)
  for n in $NAMES; do
    case $open in *"\"$DIR/$n\""*) ;; *) herdr-app do space.new --name "$n" --folder "$DIR/$n" >/dev/null ;; esac
  done
  echo "demo up in $DIR (backup: $DIR/folders.backup.json)"
  ;;
loose)
  folders remove
  letters on
  echo "demo loose: no folders, letters only"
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
  folders remove
  letters off
  echo "demo down"
  ;;
*) echo "usage: scripts/demo.sh up|loose|down <folder>" >&2; exit 2 ;;
esac
