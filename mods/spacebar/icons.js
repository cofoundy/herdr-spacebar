// Space icons: what each space shows where Herdr draws its letter. In order
// (see resolveIcon in lib.js): what the person picked, a file in the project
// (`.herdr/icon.svg` first, then favicons, app icons and logos), the GitHub
// photo of the remote's owner, then the folder's icon or the letter. Every
// image is copied under the app home, where image() can draw it.
//
// Overrides, by space name, in mods/spacebar/icons.json:
//   { "my-shop": "web/themes/custom/shop/logo.svg", "dotfiles": false }
// A path is relative to the project (or absolute); false keeps the letter.
//
// Based on icons.js of sockiplastsmurfen/herdr-space-icons (Apache-2.0).
// Changed: the `.herdr/icon.*` convention, the owner's GitHub photo, results
// say where they came from, the folder lives under data/spacebar.

import { exec, appHome, readTextFile, shared } from "herdr";
import { score, squarish, hash, githubOwner } from "./lib.js";

const DIR = "data/spacebar";
const MAX_BYTES = 512 * 1024;
// Looked at again this often, so a new or changed favicon shows up.
export const RESCAN = 10 * 60 * 1000;
// The one network call: a remote owner's photo, fetched once, kept here.
const AVATARS = `${DIR}/avatars`;
const AVATAR_TIMEOUT = 5;
// An owner without a photo (or no network then) is asked again after this.
const AVATAR_RETRY = 7 * 24 * 60 * 60 * 1000;
// Off when the layout block says { "avatars": false } or the icon dialog turned it off.
export const AVATARS_KEY = "spacebar.avatars";
export const avatarsOn = () => shared(AVATARS_KEY) !== false;

// Prints the project's root on the first line, then "mtime size path" for each
// candidate in the usual web roots and custom themes. No deep search: bounded,
// and never run in the home folder itself. Icons a project generator ships
// (create-next-app, create-vite, create-react-app) are skipped by their
// "cksum size", so a repo that kept the default favicon falls through to its
// owner's photo instead of showing Next's or Vite's logo. cofoundy-toolkit's
// herdr-app/icono.py keeps the same list.
const SCAN = `
root=$(git -C "$1" rev-parse --show-toplevel 2>/dev/null) || root=$1
[ -n "$root" ] && [ "$root" != "$HOME" ] && [ "$root" != / ] || exit 0
cd "$root" 2>/dev/null || exit 0
printf '%s\\n' "$root"
for d in .herdr . web public public/assets wwwroot docroot html static assets assets/icons assets/images assets/img images img \\
  src/assets src/public app app/public src/app resources/public \\
  web/themes/custom/* wwwroot/themes/custom/* docroot/themes/custom/* \\
  web/themes/custom/*/favicon web/themes/custom/*/images wwwroot/themes/custom/*/favicon \\
  wp-content/themes/* wp-content/themes/*/assets/images wp-content/themes/*/images \\
  web/app/themes/* web/app/themes/*/assets/images public/wp-content/themes/* \\
  */public */app */src/app apps/*/public apps/*/app apps/*/src/app; do
  [ -d "$d" ] || continue
  for f in "$d"/*; do
    case "\${f##*/}" in
      favicon*.svg|favicon*.png|favicon.ico|icon.svg|icon.png|apple-touch-icon*.png|apple-icon*.png|android-chrome-*.png|logo.svg|logo.png|isologo*.svg|isologo*.png|logo-mark*.svg|logo-mark*.png)
        [ -f "$f" ] && [ -s "$f" ] || continue
        case "$(cksum < "$f" | awk '{print $1, $2}')" in
          # create-next-app favicon.ico (app router, Next 13-15 and 16), next.svg, vercel.svg
          "3817993590 25931"|"1032900213 15086"|"2532439100 1375"|"45426069 128") continue ;;
          # create-vite favicon.svg (vanilla, svelte), vite.svg
          "3809510055 9523"|"510673788 9522"|"1320106358 8709") continue ;;
          # create-react-app favicon.ico, logo.svg, logo192.png, logo512.png
          "4196782156 3870"|"1267188758 2632"|"2649890176 5347"|"2728344428 9664") continue ;;
        esac
        s=$(stat -L -c '%Y %s' "$f" 2>/dev/null || stat -L -f '%m %z' "$f" 2>/dev/null) || continue
        printf '%s %s\\n' "$s" "\${f#./}" ;;
    esac
  done
done
`;

// Width / height of a cached image (svg: its viewBox or size), or null if unknown.
async function aspect(rel) {
  const out = `${appHome()}/${rel}`;
  if (rel.endsWith(".svg")) {
    const text = (await readTextFile(out)) ?? "";
    const tag = /<svg\b[^>]*>/i.exec(text)?.[0] ?? "";
    const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(tag);
    const w = vb ? vb[1] : /\bwidth\s*=\s*["']([\d.]+)/i.exec(tag)?.[1];
    const h = vb ? vb[2] : /\bheight\s*=\s*["']([\d.]+)/i.exec(tag)?.[1];
    return w && h && Number(h) > 0 ? Number(w) / Number(h) : null;
  }
  const r = await exec("sips", ["-g", "pixelWidth", "-g", "pixelHeight", out]).catch(() => ({ stdout: "" }));
  const w = /pixelWidth: (\d+)/.exec(r.stdout)?.[1], h = /pixelHeight: (\d+)/.exec(r.stdout)?.[1];
  return w && h && Number(h) > 0 ? Number(w) / Number(h) : null;
}

let overrides = null;
let overridesAt = 0;
async function readOverrides() {
  if (overrides && Date.now() - overridesAt < 5000) return overrides;
  overridesAt = Date.now();
  overrides = {};
  // Ours, then herdr-space-icons' file for people coming from it: ours wins.
  for (const file of ["mods/spaces-icons/icons.json", "mods/spacebar/icons.json"]) {
    try {
      const text = await readTextFile(`${appHome()}/${file}`);
      if (text) overrides = { ...overrides, ...JSON.parse(text) };
    } catch {}
  }
  return overrides;
}

// A copy of `path` (on machine `on`) under the app home, as a path image() takes,
// or null if it couldn't be made. .ico becomes .png (sips, macOS only).
export async function materialize(on, path, stamp) {
  const ext = path.toLowerCase().split(".").pop();
  const outExt = ext === "ico" ? "png" : ext;
  const rel = `${DIR}/${hash(`${on ?? ""}|${path}|${stamp}`)}.${outExt}`;
  const out = `${appHome()}/${rel}`;
  if ((await exec("test", ["-s", out])).code === 0) return rel;
  await exec("mkdir", ["-p", `${appHome()}/${DIR}`]);
  const tmp = `${out}.tmp.${ext}`;
  let r;
  if (!on) {
    r = await exec("cp", [path, tmp]);
  } else {
    // Another machine: its bytes come back as base64 and are decoded here.
    const b = await exec("base64", [path], { on });
    if (b.code !== 0) return null;
    r = await exec("sh", ["-c", 'printf %s "$1" | base64 -d > "$2"', "sh", b.stdout.replace(/\s+/g, ""), tmp]);
  }
  if (r.code !== 0) return null;
  if (ext === "ico") {
    // sips is macOS's; elsewhere an .ico is skipped and the next candidate tried.
    r = await exec("sips", ["-s", "format", "png", tmp, "--out", out]).catch(() => ({ code: 1 }));
    await exec("rm", ["-f", tmp]);
  } else {
    r = await exec("mv", [tmp, out]);
  }
  return r.code === 0 ? rel : null;
}

// The project's root and its candidates, best first: { root, list: [{ path, rel, stamp }] }.
// Wide ones included: a person choosing may want them.
export async function listCandidates(folder, on) {
  if (!folder) return { root: null, list: [] };
  const r = await exec("sh", ["-c", SCAN, "sh", folder], { on, timeout: 15000 });
  if (r.code !== 0 || !r.stdout) return { root: null, list: [] };
  const [root, ...lines] = r.stdout.split("\n").filter(Boolean);
  const list = lines
    .map((l) => {
      const m = /^(\d+) (\d+) (.+)$/.exec(l);
      return m && { stamp: `${m[1]} ${m[2]}`, size: Number(m[2]), rel: m[3], path: `${root}/${m[3]}` };
    })
    .filter((c) => c && c.size <= MAX_BYTES && score(c.rel) >= 0)
    .sort((a, b) => score(b.rel) - score(a.rel));
  return { root, list };
}

async function stampOf(on, path) {
  const st = await exec("sh", ["-c", "stat -c '%Y %s' \"$1\" 2>/dev/null || stat -f '%m %z' \"$1\"", "sh", path], { on });
  return st.code === 0 ? st.stdout.trim() : null;
}

// A chosen file (an absolute path on machine `on`) as a path image() takes, or null.
export async function useFile(on, path) {
  const stamp = await stampOf(on, path);
  return stamp ? materialize(on, path, stamp) : null;
}

// ---- the owner's photo ----

// The GitHub owner of the project's remote (origin, else the first one), read
// on the space's machine; null when there is none or it isn't GitHub.
export async function remoteOwner(folder, on) {
  if (!folder) return null;
  const names = await exec("git", ["remote"], { cwd: folder, on }).catch(() => null);
  if (!names || names.code !== 0) return null;
  const list = names.stdout.split("\n").map((s) => s.trim()).filter(Boolean);
  const remote = list.includes("origin") ? "origin" : list[0];
  if (!remote) return null;
  // ls-remote --get-url applies url.<base>.insteadOf, as git itself would.
  const url = await exec("git", ["ls-remote", "--get-url", remote], { cwd: folder, on }).catch(() => null);
  return url && url.code === 0 ? githubOwner(url.stdout) : null;
}

// One download per owner at a time, shared by every space of that owner.
const fetching = new Map();

// The owner's photo under the app home (png or jpg, as GitHub sends it), or
// null. Fetched once with curl (5 s timeout) and kept: delete
// data/spacebar/avatars/ to fetch them again. A miss is remembered for a week.
export function ownerAvatar(owner) {
  if (!owner || !/^[a-z\d-]{1,39}$/i.test(owner) || !avatarsOn()) return Promise.resolve(null);
  if (!fetching.has(owner)) {
    fetching.set(owner, fetchAvatar(owner).finally(() => fetching.delete(owner)));
  }
  return fetching.get(owner);
}

const AVATAR = `
dir=$1; owner=$2; retry=$3; timeout=$4
for ext in png jpg; do [ -s "$dir/$owner.$ext" ] && { printf '%s' "$owner.$ext"; exit 0; }; done
miss="$dir/$owner.miss"
if [ -f "$miss" ]; then
  then_=$(cat "$miss" 2>/dev/null || echo 0)
  now=$(date +%s)
  [ $((now - then_)) -lt "$retry" ] && exit 0
fi
mkdir -p "$dir" || exit 0
tmp="$dir/.$owner.$$"
if curl -fsSL --max-time "$timeout" --max-filesize 1048576 -o "$tmp" "https://github.com/$owner.png?size=96"; then
  magic=$(head -c 4 "$tmp" | od -An -tx1 | tr -d ' \\n')
  case "$magic" in
    89504e47) ext=png ;;
    ffd8ff*) ext=jpg ;;
    *) ext= ;;
  esac
  if [ -n "$ext" ]; then mv "$tmp" "$dir/$owner.$ext" && rm -f "$miss" && printf '%s' "$owner.$ext"; exit 0; fi
fi
rm -f "$tmp"
date +%s > "$miss"
`;

async function fetchAvatar(owner) {
  const r = await exec("sh", ["-c", AVATAR, "sh", `${appHome()}/${AVATARS}`, owner, String(AVATAR_RETRY / 1000), String(AVATAR_TIMEOUT)],
    { timeout: (AVATAR_TIMEOUT + 5) * 1000 }).catch(() => null);
  const name = r?.code === 0 ? r.stdout.trim() : "";
  return name ? `${AVATARS}/${name}` : null;
}

// ---- what a space shows ----

// The icon for a space at `folder` on machine `on`: { rel, kind } with rel a
// path under the app home and kind "manual" | "repo" | "avatar", or null for
// what's next (the folder's icon or the letter). `choice`: what the person
// picked in the space's menu (false: the letter, "github:<owner>": that photo,
// a path: that file), else icons.json, else the best file found, else the photo.
export async function findIcon(name, folder, on, choice) {
  if (choice === false) return null;
  if (typeof choice === "string" && choice.startsWith("github:")) {
    const rel = await ownerAvatar(choice.slice(7));
    if (rel) return { rel, kind: "manual" };
  } else if (typeof choice === "string" && choice) {
    const rel = await useFile(on, choice);
    if (rel) return { rel, kind: "manual" };
  }
  if (!folder) return null;
  const o = (await readOverrides())[name];
  if (o === false) return null;
  const { root, list } = await listCandidates(folder, on);
  if (!root) return null;
  if (typeof o === "string" && o) {
    const rel = await useFile(on, o.startsWith("/") ? o : `${root}/${o}`);
    if (rel) return { rel, kind: "manual" };
  }
  for (const c of list.slice(0, 4)) {
    const rel = await materialize(on, c.path, c.stamp);
    // The convention file is the project's own say: drawn whatever its shape.
    if (rel && (c.rel.startsWith(".herdr/") || squarish(await aspect(rel)))) return { rel, kind: "repo" };
  }
  const rel = await ownerAvatar(await remoteOwner(root, on));
  return rel ? { rel, kind: "avatar" } : null;
}

// The system's file dialog for an image, on this Mac, starting in `folder`.
// Resolves with the chosen path, or null (cancelled, or not macOS).
const CHOOSE = `on run argv
  activate
  set f to choose file with prompt "Choose an icon for " & item 2 of argv of type {"public.image", "public.svg-image", "com.microsoft.ico"} default location (POSIX file (item 1 of argv))
  return POSIX path of f
end run`;
export async function chooseFile(folder, name) {
  const r = await exec("osascript", ["-e", CHOOSE, folder || "/", name], { timeout: 600000 }).catch(() => null);
  return r && r.code === 0 && r.stdout.trim() ? r.stdout.trim() : null;
}
