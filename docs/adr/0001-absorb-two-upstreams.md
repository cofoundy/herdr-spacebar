# 0001 — One mod owns the spaces block, built from the two that did half each

Date: 2026-11-28 · Status: accepted

## Context

herdr-space-folders (folders) and herdr-space-icons (project icons) each replace Herdr's
spaces block, so a layout can show one or the other, never both.

## Decision

Absorb both into one mod instead of writing a third from scratch:
`main.js` is herdr-space-folders (with its folder-icon branch) verbatim as the base, and
the icon look-up and dialog of herdr-space-icons are grafted on (first commit of this repo
is both upstreams unchanged, so every later diff shows what we added). The folders file
stays the one herdr-space-folders writes, and the icon choices of herdr-space-icons are
still read: moving to this mod and back loses nothing.

New: the `.herdr/icon.*` convention first, the GitHub photo of the remote's owner as the
step before the letter (the only network call, fetched once, can be turned off), dark
icons chosen by the theme's color.

## Consequences

- One owner of the spaces block; the two upstream mods stop competing for it.
- Herdr's later changes to its spaces mod need porting by hand (RECIPE.md says how).
- Licenses: Apache-2.0 for the whole, the MIT and Apache notices kept in NOTICE.
