// node --test tests/ : the pure parts of the mod, without Herdr.
import { test } from "node:test";
import assert from "node:assert/strict";
import { rule, reach, githubOwner, score, squarish, resolveIcon, lastPart } from "../mods/spacebar/lib.js";

test("githubOwner reads every GitHub remote form", () => {
  assert.equal(githubOwner("https://github.com/acme/web.git"), "acme");
  assert.equal(githubOwner("https://github.com/acme/web"), "acme");
  assert.equal(githubOwner("git@github.com:acme/web.git"), "acme");
  assert.equal(githubOwner("ssh://git@github.com/acme/web.git"), "acme");
  assert.equal(githubOwner("ssh://git@github.com:22/acme/web.git"), "acme");
  assert.equal(githubOwner("https://user@github.com/acme-labs/web/"), "acme-labs");
  assert.equal(githubOwner("github-work:acme/web.git"), "acme");
  assert.equal(githubOwner("git@github.com:acme/web.git\n"), "acme");
});

test("githubOwner refuses other hosts and odd owners", () => {
  assert.equal(githubOwner("https://gitlab.com/acme/web.git"), null);
  assert.equal(githubOwner("git@bitbucket.org:acme/web.git"), null);
  assert.equal(githubOwner("/srv/git/web.git"), null);
  assert.equal(githubOwner(""), null);
  assert.equal(githubOwner(null), null);
  assert.equal(githubOwner("https://github.com/-bad/web"), null);
  assert.equal(githubOwner("https://github.com/../web"), null);
});

test("the .herdr/icon convention beats every site icon", () => {
  assert.ok(score(".herdr/icon.svg") > score("favicon.svg"));
  assert.ok(score(".herdr/icon.png") > score("public/favicon.svg"));
  assert.ok(score(".herdr/icon.svg") > score(".herdr/icon.png"));
  assert.ok(score("favicon.svg") > score("logo.svg"));
  assert.equal(score("README.md"), -1);
  assert.ok(score("public/favicon.svg") > score("web/themes/custom/x/favicon.svg"));
});

test("icon order: found icon, then folder icon, then letter", () => {
  assert.deepEqual(resolveIcon({ rel: "a.svg", kind: "manual" }, "f.svg"), { rel: "a.svg", kind: "manual" });
  assert.deepEqual(resolveIcon({ rel: "o.png", kind: "avatar" }, "f.svg"), { rel: "o.png", kind: "avatar" });
  assert.deepEqual(resolveIcon(null, "f.svg"), { rel: "f.svg", kind: "folder" });
  assert.deepEqual(resolveIcon(null, null), { rel: null, kind: "letter" });
});

test("folder rules (from herdr-space-folders) still match", () => {
  assert.ok(rule("~/code").test("/Users/x/code/app"));
  assert.ok(rule("client-*").test("/home/x/work/client-acme/src"));
  assert.ok(!rule("~/code").test("/Users/x/codex"));
  const shallow = { match: "~/projects" }, deep = { match: "~/projects/client" };
  assert.ok(reach(deep, "/Users/x/projects/client/a") > reach(shallow, "/Users/x/projects/client/a"));
  assert.equal(rule("  "), null);
});

test("small helpers", () => {
  assert.ok(squarish(1) && squarish(null) && !squarish(3));
  assert.equal(lastPart("~/Projects/herdr/"), "herdr");
  assert.equal(lastPart("~"), "");
});

test("isologo beats a plain logo; the root's favicon beats one a folder down", () => {
  assert.ok(score("public/isologo.svg") > score("public/logo.svg"));
  assert.ok(score("public/favicon.svg") > score("apps/web/public/favicon.svg"));
});

test("a logo mark (the square one) beats the full logo", () => {
  assert.ok(score("public/assets/logo-mark.svg") > score("public/assets/logo.svg"));
});
