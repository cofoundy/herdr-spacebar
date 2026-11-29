#!/bin/sh
# Privacy audit before any visibility change: text and images, HEAD or --history.
#   PRIVATE_TERMS="name1|name2" scripts/check-private.sh [--history]
# PRIVATE_TERMS comes from the environment, never from a file in the repo.
set -u
fail=0
pat='/Users/[A-Za-z]|/home/[a-z]|/private/tmp|scratchpad|@(gmail|uni\.pe|cofoundy\.dev)'
revs=HEAD
[ "${1:-}" = "--history" ] && revs=$(git rev-list --all)
for r in $revs; do
  if git grep -nIiE "$pat" "$r" -- . ':!scripts/check-private.sh' ':!tests/*' ':!NOTICE' ':!mods/spacebar/lib.js'; then fail=1; fi
  # Names as whole words, so a short name does not catch a longer word.
  if [ -n "${PRIVATE_TERMS:-}" ] && git grep -nIiwE "$PRIVATE_TERMS" "$r" -- . ':!scripts/check-private.sh'; then fail=1; fi
done
if command -v tesseract >/dev/null; then
  for r in $revs; do
    for f in $(git ls-tree -r "$r" --name-only | grep -iE '\.(png|jpe?g|gif)$'); do
      t=$(git show "$r:$f" | tesseract stdin - 2>/dev/null | sed -E "s#co[a-z]{5,6}[/ ]+[a-z]{4,6}-spacebar##gi")
      if printf '%s' "$t" | grep -qiwE "cofoundy${PRIVATE_TERMS:+|$PRIVATE_TERMS}"; then echo "image $r:$f matches"; fail=1; fi
    done
  done
else
  echo "tesseract missing: images not checked" >&2; fail=1
fi
[ $fail -eq 0 ] && echo "privacy audit: clean" || echo "privacy audit: FOUND something"
exit $fail
