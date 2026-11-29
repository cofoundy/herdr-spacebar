# Contributing

- Run `herdr-app check mods/spacebar` and `npm test` before a pull request.
- Try the change in a cloned layout (`herdr-app do layout.clone '{"name":"main","as":"try"}'`),
  never by editing a shipped one.
- Pictures use demo data only: `scripts/demo.sh <empty folder>` builds the projects shown in the README.
- Keep the credits in NOTICE when moving code around.
