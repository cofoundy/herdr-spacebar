// Live avatars: data/spacebar/live.json in the app home, written by any
// program, gives a space a face (an svg or png), a motion, a badge, an alert
// halo and a tooltip, until a time. This file reads it; lib.js checks each
// entry (parseLive) and main.js draws it. A missing, unreadable or expired
// entry leaves the space as it was, with no error shown.

import { appHome, readTextFile, exec, home } from "herdr";
import { parseLive, nextExpiry, liveFor } from "./lib.js";
import { useFile } from "./icons.js";

export const LIVE_FILE = "data/spacebar/live.json";
// The file is read this often; a face is copied again this often, so a
// program that rewrites its svg in place is seen without touching the json.
export const LIVE_EVERY = 1000;
const FACES_EVERY = 15000;
const MOTION_EVERY = 60000;

// The system's "reduce motion": macOS's accessibility setting, or GNOME's
// animations switch. The kit doesn't say, so it's asked here, once a minute.
const REDUCED = `
v=$(defaults read com.apple.universalaccess reduceMotion 2>/dev/null) && { [ "$v" = 1 ] && echo yes; exit 0; }
v=$(gsettings get org.gnome.desktop.interface enable-animations 2>/dev/null) && [ "$v" = false ] && echo yes
exit 0`;

// A frame already under the app home is drawn from where it is: frames are many
// and a program names each by its content, so copying them (as a face is) would
// only cost. One outside is copied like a face.
const inHome = (p) => (p.startsWith(`${appHome()}/`) ? p.slice(appHome().length + 1) : null);
const where = (icon) => icon.startsWith("/") ? icon : icon.startsWith("~/") ? home() + icon.slice(1) : `${appHome()}/${icon}`;

export class Live {
  constructor() {
    this.text = null; // the file as last read
    this.entries = {}; // key -> entry (lib.js liveEntry)
    this.faces = {}; // icon path as written -> its copy under the app home, or null
    this.facesAt = 0;
    this.reduced = false;
    this.reducedAt = 0;
    this.expires = Infinity;
    this.busy = false;
  }

  // Reads the file again; resolves true when what shows changed.
  async refresh(now = Date.now()) {
    if (this.busy) return false;
    this.busy = true;
    try {
      let changed = false;
      let text = null;
      try { text = (await readTextFile(`${appHome()}/${LIVE_FILE}`)) ?? null; } catch { text = null; }
      if (text !== this.text || now >= this.expires) {
        const entries = parseLive(text, now);
        changed = JSON.stringify(entries) !== JSON.stringify(this.entries);
        this.text = text;
        this.entries = entries;
        this.expires = nextExpiry(entries);
        if (changed) this.facesAt = 0;
      }
      if (now - this.facesAt > FACES_EVERY) {
        this.facesAt = now;
        const faces = {};
        for (const icon of new Set(Object.values(this.entries).map((e) => e.icon).filter(Boolean))) {
          faces[icon] = await useFile(null, where(icon)).catch(() => null);
        }
        for (const f of new Set(Object.values(this.entries).flatMap((e) => e.frames ?? []))) {
          if (f in faces) continue;
          faces[f] = inHome(where(f)) ?? await useFile(null, where(f)).catch(() => null);
        }
        if (JSON.stringify(faces) !== JSON.stringify(this.faces)) { this.faces = faces; changed = true; }
      }
      if (now - this.reducedAt > MOTION_EVERY) {
        this.reducedAt = now;
        const r = await exec("sh", ["-c", REDUCED]).catch(() => null);
        const reduced = r?.stdout?.trim() === "yes";
        if (reduced !== this.reduced) { this.reduced = reduced; changed = true; }
      }
      return changed;
    } finally {
      this.busy = false;
    }
  }

  // A space's entry with its face resolved: { ...entry, face, frames } (face
  // null: the usual icon; frames null until every one of them is ready), or
  // null when the file says nothing about it.
  of(space) {
    const e = liveFor(this.entries, space);
    if (!e || (e.until !== null && Date.now() >= e.until)) return null;
    const frames = e.frames?.map((f) => this.faces[f] ?? null);
    return { ...e, face: e.icon ? this.faces[e.icon] ?? null : null, frames: frames?.every(Boolean) ? frames : null };
  }
}
