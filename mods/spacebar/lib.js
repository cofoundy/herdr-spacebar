// Pure helpers, no Herdr imports: the tests in tests/ run them under plain Node.

// A rule of "Collect spaces from" takes a folder and everything in it. "~" is
// any home, "*" any one folder name, and a rule starting with neither "/" nor
// "~" is a folder name at any depth ("wbso-ai"). (From herdr-space-folders.)
export function rule(pattern) {
  const p = pattern.trim().replace(/\/+$/, "");
  if (!p) return null;
  const body = p.replace(/^~/, "\u0000").split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*")
    .replace("\u0000", "(?:/home/[^/]+|/Users/[^/]+|/root)");
  return new RegExp(`${/^[/~]/.test(p) ? "^" : "(?:^|/)"}${body}(?:/|$)`);
}

export const collects = (f, path) => Boolean(path) && (f.match ?? "").split(",").some((p) => rule(p)?.test(path));

// How deep into the path a folder's rules reach: 0 when none match. A rule
// that takes ~/code/client wins over one that takes ~/code.
export const reach = (f, path) => !path ? 0 : Math.max(0, ...(f.match ?? "").split(",").map((p) => {
  const m = rule(p)?.exec(path);
  return m ? 1 + m.index + m[0].replace(/\/$/, "").length : 0;
}));

// The owner (user or org) of a GitHub remote, or null for any other host.
// Takes https, ssh and scp-like URLs, with or without ".git", and ssh host
// aliases that still name GitHub ("github-work:owner/repo").
export function githubOwner(url) {
  const u = String(url ?? "").trim();
  if (!u) return null;
  const m = /^(?:[a-z+]+:\/\/)?(?:[^@/]+@)?([^/:]+)[:/](?:\d+\/)?([^/]+)\/[^/]+?(?:\.git)?\/?$/i.exec(u);
  if (!m || !/github/i.test(m[1])) return null;
  const owner = m[2];
  // GitHub logins: letters, digits and single hyphens, at most 39 characters.
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(owner) ? owner : null;
}

// How good a file in the project is as its icon; -1 for not an icon. The
// convention file `.herdr/icon.svg` (or .png) beats everything a site ships;
// then square icons made for small sizes; a theme's logo last (often wide).
export function score(path) {
  if (/^\.herdr\/icon\.svg$/i.test(path)) return 200;
  if (/^\.herdr\/icon\.png$/i.test(path)) return 195;
  const name = path.split("/").pop().toLowerCase();
  let s;
  if (name === "favicon.svg" || name === "icon.svg") s = 100;
  else if (name.startsWith("apple-touch-icon") || name.startsWith("apple-icon")) s = 90;
  else if (name.startsWith("android-chrome-")) s = 88;
  else if (/^favicon.*\.svg$/.test(name)) s = 86;
  else if (/^favicon-(96|128|192|256)/.test(name)) s = 85;
  else if (name === "icon.png") s = 82;
  else if (/^favicon-32/.test(name)) s = 80;
  else if (name === "favicon.png") s = 78;
  else if (name === "favicon.ico") s = 70;
  else if (/^favicon/.test(name)) s = 60;
  else if (/^isologo.*\.svg$/.test(name)) s = 45;
  else if (/^isologo.*\.png$/.test(name)) s = 42;
  else if (/^logo-mark.*\.svg$/.test(name)) s = 44;
  else if (/^logo-mark.*\.png$/.test(name)) s = 41;
  else if (name === "logo.svg") s = 40;
  else if (name === "logo.png") s = 35;
  else return -1;
  // The site's own web root beats a theme's copy; deeper is less likely the site's.
  if (/\/themes\//.test(path)) s -= 5;
  return s - path.split("/").length * 0.1;
}

// A wide logo is unreadable at 18 px: the letter says more.
export const squarish = (ratio) => ratio === null || (ratio >= 0.67 && ratio <= 1.5);

export function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

// A path's last folder name: "~/Projects/herdr/" gives "herdr"; "~" or "/" give "".
export const lastPart = (p) => {
  const part = p.trim().replace(/[\\/]+$/, "").split(/[\\/]/).pop() ?? "";
  return part === "~" ? "" : part;
};

// What a space shows where Herdr draws its letter, in this order:
//   1. manual: picked in "Change icon…" or named in icons.json
//   2. repo:   a file in the project (.herdr/icon.svg first, then favicons)
//   3. avatar: the GitHub photo of the remote's owner (org or user)
//   4. folder: its folder's icon, when the folder asks to show it on its spaces
//   5. letter: Herdr's colored letter
// `found` is what icons.js found ({ rel, kind } with kind manual|repo|avatar, or
// null); `folderIcon` the folder's icon path or null.
export function resolveIcon(found, folderIcon) {
  if (found?.rel) return found;
  if (folderIcon) return { rel: folderIcon, kind: "folder" };
  return { rel: null, kind: "letter" };
}
