// Runs the mod's own SCAN shell script (read out of icons.js) on a temp project.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const src = readFileSync(new URL("../mods/spacebar/icons.js", import.meta.url), "utf8");
const SCAN = /const SCAN = `([\s\S]*?)`;/.exec(src)[1].replace(/\\\\/g, "\\").replace(/\\\$/g, "$");
const scan = (dir) => execFileSync("sh", ["-c", SCAN, "sh", dir], { encoding: "utf8" })
  .trim().split("\n").slice(1).map((l) => l.split(" ").slice(2).join(" ")).sort();

test("finds icons one folder down, follows symlinks, skips dangling ones", () => {
  const d = mkdtempSync(join(tmpdir(), "spacebar-scan-"));
  mkdirSync(join(d, "apps/web/public"), { recursive: true });
  mkdirSync(join(d, "frontend/src/app"), { recursive: true });
  mkdirSync(join(d, ".herdr"));
  mkdirSync(join(d, "brand"));
  writeFileSync(join(d, "apps/web/public/favicon.svg"), "<svg/>");
  writeFileSync(join(d, "frontend/src/app/icon.svg"), "<svg/>");
  writeFileSync(join(d, "brand/mark.svg"), "<svg/>");
  symlinkSync("../brand/mark.svg", join(d, ".herdr/icon.svg"));
  symlinkSync("../nowhere/logo.png", join(d, ".herdr/icon.png"));
  mkdirSync(join(d, "public/assets"), { recursive: true });
  writeFileSync(join(d, "public/assets/logo-mark.svg"), "<svg/>");
  assert.deepEqual(scan(d), [".herdr/icon.svg", "apps/web/public/favicon.svg", "frontend/src/app/icon.svg",
    "public/assets/logo-mark.svg"]);
});
