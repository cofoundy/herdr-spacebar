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

// ---- live avatars ----
// Any program can give a space a face and a state by writing
// data/spacebar/live.json in the app home, keyed by space id or name:
//   { "api": { "icon": "/path/face.svg", "motion": "breathe", "badge": "?",
//              "alert": true, "tooltip": "Waiting for your answer", "label": "your turn", "tone": "attention",
//              "until": "2026-12-01T18:00:00Z", "shape": "silhouette",
//              "frames": ["/path/f0.svg", "/path/f1.svg"], "every": 100 } }
// The mod only draws it; what it means belongs to whoever writes the file.

// What each motion does to the avatar, natively (loop() on one property). All
// small and slow: only `alert` asks for attention, and it does it with a halo.
export const MOTIONS = {
  none: [],
  breathe: [{ property: "opacity", from: 1, to: 0.55, period: 5000 }],
  look: [{ property: "left", from: -1.5, to: 1.5, period: 3200 }],
  bounce: [{ property: "top", from: 0, to: -1.5, period: 1600 }],
  pulse: [{ property: "width", from: 18, to: 15.5, period: 2000 }, { property: "height", from: 18, to: 15.5, period: 2000 }],
};
// The halo of an alert: its whole row takes the theme's "blocked" color, softly,
// and that wash's opacity swings. Still (STILL) when the system asks for less motion.
export const HALO = { property: "opacity", from: 0.08, to: 0.22, period: 2200 };
export const STILL = 0.16;
// A badge is always one of these symbols, so its color never speaks alone.
export const BADGES = ["?", "!", "✓"];
const TOOLTIP_MAX = 240;
// A label is a short word drawn as a chip at the row's end, in place of the
// git tail; its tone picks the chip's color from the theme.
export const TONES = ["quiet", "info", "attention", "warning", "done"];
export const LABEL_MAX = 16;
// How the face sits in the row. "tile" (default): an 18 px square with the
// row's rounded corners, like every other icon. "silhouette": the face draws
// its own outline on a transparent background (a character, a mascot), so it
// is not clipped and gets 24 px; it overflows its 18 px slot by 3 px a side,
// so the names stay aligned with the other rows.
export const SHAPES = ["tile", "silhouette"];
export const SLOT = 18;
// A face can move by turning frames: `frames` is 1 to FRAMES_MAX images (svg or
// png) shown in order, `every` ms each (EVERY), round and round. They win over
// `motion`, and `icon` stays the still face: shown when the system asks for
// less motion, before the frames are ready, and by older versions of the mod.
export const FRAMES_MAX = 240;
export const EVERY = { min: 40, max: 2000, fallback: 100 };
const picture = (p) => typeof p === "string" && /\.(svg|png)$/i.test(p.trim());
export const SILHOUETTE = 24;
const cut = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

// One entry as the mod uses it, or null when it is expired or unreadable.
// Unknown keys are ignored; a known key with the wrong type drops the entry.
export function liveEntry(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const { icon = null, motion = "none", badge = null, alert = false, tooltip = null, label = null, tone = "quiet", until = null, shape = "tile", frames = null, every = EVERY.fallback } = raw;
  if (icon !== null && !picture(icon)) return null;
  if (frames !== null && (!Array.isArray(frames) || !frames.length || frames.length > FRAMES_MAX || !frames.every(picture))) return null;
  if (typeof every !== "number" || !Number.isFinite(every) || every < EVERY.min || every > EVERY.max) return null;
  if (typeof motion !== "string" || !Object.hasOwn(MOTIONS, motion)) return null;
  if (badge !== null && !BADGES.includes(badge)) return null;
  if (typeof alert !== "boolean") return null;
  if (tooltip !== null && typeof tooltip !== "string") return null;
  if (label !== null && typeof label !== "string") return null;
  if (typeof tone !== "string" || !TONES.includes(tone)) return null;
  if (typeof shape !== "string" || !SHAPES.includes(shape)) return null;
  if (until !== null) {
    const t = typeof until === "string" ? Date.parse(until) : NaN;
    if (Number.isNaN(t) || t <= now) return null;
  }
  const tip = tooltip?.trim() ? cut(tooltip.trim(), TOOLTIP_MAX) : null;
  const word = label?.trim() ? cut(label.trim().replace(/\s+/g, " "), LABEL_MAX) : null;
  return { icon: icon?.trim() || null, motion, badge, alert, tooltip: tip, label: word, tone, until: until === null ? null : Date.parse(until), shape,
    frames: frames?.map((f) => f.trim()) ?? null, every };
}

// The whole file: { key: entry } with only the entries that hold; {} for a
// missing or unreadable file. Never throws.
export function parseLive(text, now = Date.now()) {
  let data;
  try { data = JSON.parse(text ?? ""); } catch { return {}; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    const e = liveEntry(v, now);
    if (e) out[k] = e;
  }
  return out;
}

// A space's entry: by its id first, then by its name; null for none.
export const liveFor = (entries, space) => (space && (entries[space.id] ?? entries[space.name])) || null;

// The loops an entry runs: { avatar: [loops], halo: a loop or null }.
// Nothing moves without an entry. `reduced`: the system asks for less motion;
// then nothing loops, and an alert's row stays washed, still.
// A silhouette sits at -3,-3 and is 24 px: its loops move around that spot
// and a pulse shrinks from 24.
export function motionsFor(entry, reduced = false) {
  if (!entry || reduced) return { avatar: [], halo: null };
  const loops = entry.frames?.length > 1 ? [] : MOTIONS[entry.motion] ?? [];
  const avatar = entry.shape !== "silhouette" || !entry.icon ? loops : loops.map((m) => {
    if (m.property === "left" || m.property === "top") return { ...m, from: m.from - OVER, to: m.to - OVER };
    if (m.property === "width" || m.property === "height") return { ...m, from: m.from * SILHOUETTE / SLOT, to: m.to * SILHOUETTE / SLOT };
    return m;
  });
  return { avatar, halo: entry.alert ? HALO : null };
}
const OVER = (SILHOUETTE - SLOT) / 2;

// Which of an entry's frames shows at `now` (ms), or -1 for its still face: one
// frame or none, or the system asking for less motion. `key` (the space's id)
// starts each space at its own frame of the cycle, so faces don't move in step;
// a whole frame, so every face changes on the same beat and the list is drawn
// once per beat, not once per face.
export function frameAt(entry, now, key = "", reduced = false) {
  const n = entry?.frames?.length ?? 0;
  if (n < 2 || reduced) return -1;
  const cycle = n * entry.every;
  const start = (parseInt(hash(String(key)), 16) % n) * entry.every;
  return Math.floor(((now + start) % cycle) / entry.every);
}

// The soonest `until` among the entries, so the mod looks again then.
export const nextExpiry = (entries) => Math.min(Infinity, ...Object.values(entries).map((e) => e.until ?? Infinity));
