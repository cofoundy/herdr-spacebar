// The live.json contract: what any program may write, and what the mod draws from it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLive, liveEntry, liveFor, motionsFor, nextExpiry, frameAt, MOTIONS, HALO, TONES, LABEL_MAX, FRAMES_MAX } from "../mods/spacebar/lib.js";

const NOW = Date.parse("2026-06-01T12:00:00Z");

test("a full entry is read as written", () => {
  const e = liveEntry({ icon: "/faces/bot.svg", motion: "breathe", badge: "?", alert: true, tooltip: "Waiting for you", label: "your turn", tone: "attention", until: "2026-06-01T13:00:00Z" }, NOW);
  assert.deepEqual(e, { icon: "/faces/bot.svg", motion: "breathe", badge: "?", alert: true, tooltip: "Waiting for you", label: "your turn", tone: "attention", until: Date.parse("2026-06-01T13:00:00Z"), shape: "tile", frames: null, every: 100 });
});

test("every field is optional: an empty entry is a still, quiet one", () => {
  assert.deepEqual(liveEntry({}, NOW), { icon: null, motion: "none", badge: null, alert: false, tooltip: null, label: null, tone: "quiet", until: null, shape: "tile", frames: null, every: 100 });
  assert.deepEqual(motionsFor(liveEntry({}, NOW)), { avatar: [], halo: null });
});

test("an expired entry is ignored, as if it wasn't there", () => {
  assert.equal(liveEntry({ motion: "look", until: "2026-06-01T11:59:59Z" }, NOW), null);
  const all = parseLive(JSON.stringify({ old: { alert: true, until: "2020-01-01T00:00:00Z" }, fresh: { badge: "!" } }), NOW);
  assert.deepEqual(Object.keys(all), ["fresh"]);
});

test("an unreadable entry or file falls back to the usual icon, never throws", () => {
  for (const bad of [
    { motion: "spin" }, { motion: "toString" }, { badge: "x" }, { badge: "" }, { alert: "yes" }, { tooltip: 3 },
    { label: 7 }, { label: ["x"] }, { tone: "red" }, { tone: "" }, { tone: null }, { label: "x", tone: "loud" },
    { icon: 42 }, { icon: "face.gif" }, { until: "tomorrow" }, { until: 1767225600000 }, null, "x", [1],
  ]) assert.equal(liveEntry(bad, NOW), null, JSON.stringify(bad));
  for (const text of [null, "", "{", "[]", "null", "42", '"x"']) assert.deepEqual(parseLive(text, NOW), {});
  assert.deepEqual(Object.keys(parseLive('{"a":{"badge":"?"},"b":{"badge":"no"}}', NOW)), ["a"]);
});

test("a space is found by id first, then by name", () => {
  const all = parseLive(JSON.stringify({ w2: { badge: "✓" }, api: { badge: "!" } }), NOW);
  assert.equal(liveFor(all, { id: "w2", name: "api" }).badge, "✓");
  assert.equal(liveFor(all, { id: "w9", name: "api" }).badge, "!");
  assert.equal(liveFor(all, { id: "w9", name: "web" }), null);
  assert.equal(liveFor(all, null), null);
});

test("only an alert asks for attention; nothing moves when the system asks for less motion", () => {
  const calm = liveEntry({ motion: "breathe" }, NOW), loud = liveEntry({ motion: "none", alert: true }, NOW);
  assert.equal(motionsFor(calm).halo, null);
  assert.deepEqual(motionsFor(loud), { avatar: [], halo: HALO });
  assert.deepEqual(motionsFor(liveEntry({ motion: "bounce", alert: true }, NOW), true), { avatar: [], halo: null });
  // Every motion is a small, slow loop on a property the kit animates.
  for (const loops of Object.values(MOTIONS)) for (const m of loops) {
    assert.ok(["opacity", "width", "height", "left", "top"].includes(m.property));
    assert.ok(m.period >= 1500, `${m.property} ${m.period}`);
  }
});

test("long tooltips are cut; the soonest until is when to look again", () => {
  assert.equal(liveEntry({ tooltip: "a".repeat(600) }, NOW).tooltip.length, 240);
  assert.equal(liveEntry({ tooltip: "   " }, NOW).tooltip, null);
  const all = parseLive(JSON.stringify({ a: { until: "2026-06-01T15:00:00Z" }, b: { until: "2026-06-01T14:00:00Z" }, c: {} }), NOW);
  assert.equal(nextExpiry(all), Date.parse("2026-06-01T14:00:00Z"));
  assert.equal(nextExpiry({}), Infinity);
});

test("the README example is a valid file", async () => {
  const { readFileSync } = await import("node:fs");
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const block = /<!-- live-example -->\s*```json\n([\s\S]*?)```/.exec(readme)?.[1];
  assert.ok(block, "README has the live.json example");
  const raw = JSON.parse(block);
  const read = parseLive(block, NOW);
  assert.deepEqual(Object.keys(read), Object.keys(raw));
});

test("a label is one short line: trimmed, spaces folded, cut with an ellipsis", () => {
  assert.equal(liveEntry({ label: "  te   toca \n" }, NOW).label, "te toca");
  assert.equal(liveEntry({ label: "   " }, NOW).label, null);
  const long = liveEntry({ label: "x".repeat(40) }, NOW).label;
  assert.equal([...long].length, LABEL_MAX);
  assert.ok(long.endsWith("…"));
  for (const tone of TONES) assert.equal(liveEntry({ label: "a", tone }, NOW).tone, tone);
});

test("a silhouette is 24 px around its 18 px slot: its loops move around -3,-3", () => {
  assert.equal(liveEntry({ icon: "/f.svg", shape: "blob" }, NOW), null);
  assert.equal(liveEntry({ icon: "/f.svg", shape: 3 }, NOW), null);
  const s = (motion) => motionsFor(liveEntry({ icon: "/f.svg", motion, shape: "silhouette" }, NOW)).avatar;
  assert.deepEqual(s("look"), [{ property: "left", from: -4.5, to: -1.5, period: 3200 }]);
  assert.deepEqual(s("bounce"), [{ property: "top", from: -3, to: -4.5, period: 1600 }]);
  assert.deepEqual(s("pulse").map((m) => [m.property, m.from]), [["width", 24], ["height", 24]]);
  assert.deepEqual(s("breathe"), MOTIONS.breathe);
  // without a face of its own the usual icon stays a tile, with the usual loops
  assert.deepEqual(motionsFor(liveEntry({ motion: "look", shape: "silhouette" }, NOW)).avatar, MOTIONS.look);
});

test("frames turn in order, each space from its own point, and win over motion", () => {
  const e = liveEntry({ icon: "/f/still.svg", motion: "look", frames: ["/f/0.svg", "/f/1.svg", "/f/2.svg", "/f/3.svg"], every: 100 }, NOW);
  assert.deepEqual(e.frames, ["/f/0.svg", "/f/1.svg", "/f/2.svg", "/f/3.svg"]);
  assert.deepEqual(motionsFor(e).avatar, [], "frames replace the native loop");
  // One space: frame i at i * every, round and round.
  const at = (t, key = "a") => frameAt(e, t, key);
  const base = 1_000_000 - (1_000_000 % 400);
  const seq = [0, 100, 200, 300, 400].map((d) => at(base + d));
  assert.deepEqual(seq.slice(1, 5).map((v, k) => (v - seq[k] + 4) % 4), [1, 1, 1, 1]);
  // Two spaces at the same instant are (usually) on different frames.
  const keys = ["w1", "w2", "w3", "w4", "w5", "w6"];
  assert.ok(new Set(keys.map((k) => at(base, k))).size > 1, "every face in step");
  // Still with less motion, with one frame or none.
  assert.equal(frameAt(e, base, "a", true), -1);
  assert.equal(frameAt(liveEntry({ frames: ["/f/0.svg"] }, NOW), base, "a"), -1);
  assert.equal(frameAt(liveEntry({ icon: "/f/x.svg" }, NOW), base, "a"), -1);
});

test("unreadable frames or rhythm drop the entry", () => {
  for (const bad of [
    { frames: "x.svg" }, { frames: [] }, { frames: ["a.gif"] }, { frames: [3] },
    { frames: Array(FRAMES_MAX + 1).fill("a.svg") }, { every: 10 }, { every: 5000 }, { every: "100" },
  ]) assert.equal(liveEntry(bad, NOW), null, JSON.stringify(bad));
});
